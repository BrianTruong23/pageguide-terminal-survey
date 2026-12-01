import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { understandingScores } from '../src/understanding.js';

const source = readFileSync(new URL('../google-apps-script/Code.gs', import.meta.url), 'utf8');
const payload = { participantId: 'a5a50dba-c589-4fb8-a023-29235dc9c9d0', submissionId: 'dba20dba-c589-4fb8-a023-29235dc9c9d0', submittedAt: '2026-01-01T00:00:00.000Z', answers: { agents: ['Codex'], trust: 6, fit: '=IMPORTXML("bad")' } };
function harness({mailFails=false}={}) {
  const rows=[];const emails=[];let released=false;
  const sheet={getLastRow:()=>rows.length,getLastColumn:()=>rows[0]?.length||0,appendRow:r=>rows.push(r),getRange:(row,col,count=1,width=1)=>({
    getValues:()=>rows.slice(row-1,row-1+count).map(r=>r.slice(col-1,col-1+width)),
    setValues:values=>{values.forEach((r,i)=>r.forEach((v,j)=>{rows[row-1+i][col-1+j]=v}))},
    getValue:()=>rows[row-1][col-1],setValue:v=>{rows[row-1][col-1]=v},
    createTextFinder:id=>({matchEntireCell:()=>({findNext:()=>{
      const idx=rows.findIndex(r=>r[2]===id);return idx<0?null:{getRow:()=>idx+1};
    }})})
  })};
  const context=vm.createContext({console,ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({setMimeType:()=>text})},
    PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'sheet-id'})},
    SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet}),flush:()=>{}},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{released=true}})},
    MailApp:{sendEmail:email=>{if(mailFails)throw Error('quota');emails.push(email)}},
    Utilities:{newBlob:(content,type,name)=>({content,type,name})}
  });vm.runInContext(source,context);
  rows.push(Array.from(context.responseHeaders_()));
  return {rows,emails,context,released:()=>released,submit:(body=payload)=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(body)}}))};
}
test('Google script saves responses, protects formulas, sends fixed-subject email and deduplicates',()=>{
  const h=harness();assert.deepEqual(h.submit(),{success:true,saved:true,emailSent:true});
  assert.equal(h.rows.length,2);assert.equal(h.rows[1][1],payload.participantId);
  assert.ok(h.rows[1].includes("'"+payload.answers.fit));
  assert.equal(h.emails[0].to,'ronaldotruong223@gmail.com');
  assert.equal(h.emails[0].subject,'PageGuide Terminal Study Responses');
  h.submit();assert.equal(h.rows.length,2);assert.equal(h.emails.length,1);assert.ok(h.released());
});
test('Google script preserves saved answers if mail quota is exhausted',()=>{
  const h=harness({mailFails:true});assert.deepEqual(h.submit(),{success:true,saved:true,emailSent:false});
  assert.equal(h.rows.length,2);assert.match(h.rows[1][3],/Not sent/);
});
test('Google script stores multiple final selections and custom tasks',()=>{
  const h=harness();const answers={...payload.answers,preferredEnvironment:['IDE / coding tool','Web interface'],mostUsefulTask:['Finding a logic bug','Spotting unnecessary code'],mostUsefulTaskOther:['Review changes','Trace requests']};
  assert.equal(h.submit({...payload,answers}).success,true);
  for(const key of ['preferredEnvironment','mostUsefulTask','mostUsefulTaskOther']){
    assert.equal(h.rows[1][h.rows[0].indexOf(key)],answers[key].join(', '));
    assert.deepEqual(JSON.parse(h.rows[1][h.rows[0].indexOf('Full response JSON')]).answers[key],answers[key]);
  }
});
test('Google script adds timing and understanding columns without moving old data',()=>{
  const h=harness();
  const newColumns=h.rows[0].filter(key=>/^(timing_|understanding_)/.test(key)||['preferredEnvironment','mostUsefulTask'].includes(key)||/^(Scenario [123] —|Understanding —)/.test(key));
  h.rows[0]=h.rows[0].filter(key=>!newColumns.includes(key));
  const oldHeader=[...h.rows[0]];
  const oldJsonColumn=oldHeader.indexOf('Full response JSON');
  const oldRow=oldHeader.map(key=>key==='Submission ID'?'older-submission':key==='Full response JSON'?'old JSON':'old value');
  h.rows.push([...oldRow]);
  const enriched={...payload,answers:{...payload.answers,timing_total_seconds:125,timing_A_seconds:25,timing_B_seconds:90,timing_C_seconds:10,understanding_total_correct:4,understanding_0_0_choice:'greeting',preferredEnvironment:'Web interface',mostUsefulTask:'Finding a logic bug'}};
  assert.equal(h.submit(enriched).success,true);
  assert.deepEqual(h.rows[1],oldRow);
  assert.equal(h.rows[0].indexOf('Full response JSON'),oldJsonColumn);
  assert.equal(h.rows[2][h.rows[0].indexOf('timing_total_seconds')],125);
  assert.equal(h.rows[2][h.rows[0].indexOf('understanding_total_correct')],4);
  assert.equal(h.rows[2][h.rows[0].indexOf('understanding_0_0_choice')],'greeting');
  assert.equal(h.rows[2][h.rows[0].indexOf('preferredEnvironment')],'Web interface');
  assert.equal(h.rows[2][h.rows[0].indexOf('mostUsefulTask')],'Finding a logic bug');
  assert.equal(JSON.parse(h.rows[2][oldJsonColumn]).answers.timing_total_seconds,125);
});
test('Google sheet stores all three understanding checks in clearly named columns',()=>{
  const h=harness();
  h.rows[0]=h.rows[0].filter(header=>!/^(Scenario [123] —|Understanding —)/.test(header));
  const answers={...payload.answers,...understandingScores({understanding_0_2_choice:'fallback',understanding_1_0_choice:'threshold',understanding_2_0_choice:'unsure'})};
  assert.equal(h.submit({...payload,answers}).success,true);
  for(let scenario=1;scenario<=3;scenario++){
    for(const [suffix,key] of [['Understanding question','question'],['Selected answer','answer'],['Result','result']]){
      const column=h.rows[0].indexOf(`Scenario ${scenario} — ${suffix}`);
      assert.ok(column>=0);
      assert.equal(h.rows[1][column],answers[`understanding_scenario_${scenario}_${key}`]);
    }
  }
  assert.equal(h.rows[1][h.rows[0].indexOf('Scenario 1 — Result')],'Correct');
  assert.equal(h.rows[1][h.rows[0].indexOf('Scenario 2 — Result')],'Incorrect');
  assert.equal(h.rows[1][h.rows[0].indexOf('Scenario 3 — Result')],'Unsure');
  assert.equal(h.rows[1][h.rows[0].indexOf('Understanding — Score out of 3')],1);
  assert.match(h.rows[1][h.rows[0].indexOf('Scenario 1 — Selected answer')],/app.py lines 6–9/);
});
test('Google script rejects malformed submissions',()=>{
  const h=harness();assert.equal(h.submit({...payload,participantId:'invalid'}).success,false);
  assert.equal(h.submit({...payload,answers:{fit:'x'.repeat(41000)}}).success,false);
  assert.equal(h.rows.length,1);assert.equal(h.emails.length,0);
});
