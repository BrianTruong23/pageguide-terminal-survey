import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../google-apps-script/Code.gs', import.meta.url), 'utf8');
const payload = { participantId: 'a5a50dba-c589-4fb8-a023-29235dc9c9d0', submissionId: 'dba20dba-c589-4fb8-a023-29235dc9c9d0', submittedAt: '2026-01-01T00:00:00.000Z', answers: { agents: ['Codex'], trust: 6, fit: '=IMPORTXML("bad")' } };
function harness({mailFails=false}={}) {
  const rows=[['Headers']];const emails=[];let released=false;
  const sheet={getLastRow:()=>rows.length,appendRow:r=>rows.push(r),getRange:(row,col)=>({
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
  return {rows,emails,context,released:()=>released,submit:(body=payload)=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(body)}}))};
}
test('Google script saves responses, protects formulas, sends fixed-subject email and deduplicates',()=>{
  const h=harness();assert.deepEqual(h.submit(),{success:true,saved:true,emailSent:true});
  assert.equal(h.rows.length,2);assert.equal(h.rows[1][1],payload.participantId);
  assert.ok(h.rows[1].includes("'"+payload.answers.fit));
  assert.equal(h.emails[0].to,'ronaldotruong2003@gmail.com');
  assert.equal(h.emails[0].subject,'PageGuide Terminal Study Responses');
  h.submit();assert.equal(h.rows.length,2);assert.equal(h.emails.length,1);assert.ok(h.released());
});
test('Google script preserves saved answers if mail quota is exhausted',()=>{
  const h=harness({mailFails:true});assert.deepEqual(h.submit(),{success:true,saved:true,emailSent:false});
  assert.equal(h.rows.length,2);assert.match(h.rows[1][3],/Not sent/);
});
test('Google script rejects malformed submissions',()=>{
  const h=harness();assert.equal(h.submit({...payload,participantId:'invalid'}).success,false);
  assert.equal(h.submit({...payload,answers:{fit:'x'.repeat(41000)}}).success,false);
  assert.equal(h.rows.length,1);assert.equal(h.emails.length,0);
});
