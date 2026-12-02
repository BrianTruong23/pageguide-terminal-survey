import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {understandingChecks,understandingScores} from '../src/understanding.js';
const source=readFileSync(new URL('../google-apps-script/Code.gs',import.meta.url),'utf8');
const adminKey='test-private-admin-key';
function harness({mailFails=false,busy=false}={}){
  const sheets=new Map(),emails=[],properties={STUDY_SPREADSHEET_ID:'sheet-id',STUDY_ADMIN_KEY:adminKey,STUDY_MODE:'full'};let released=0;
  function makeSheet(name){const rows=[];const sheet={rows,getLastRow:()=>rows.length,getLastColumn:()=>rows[0]?.length||0,appendRow:row=>rows.push(Array.from(row)),setFrozenRows:()=>{},getRange(row,col,count=1,width=1){return {
    getValues:()=>Array.from({length:count},(_,i)=>Array.from({length:width},(_,j)=>rows[row-1+i]?.[col-1+j]??'')),
    setValues:values=>values.forEach((r,i)=>r.forEach((value,j)=>{rows[row-1+i]??=[];rows[row-1+i][col-1+j]=value})),
    getValue:()=>rows[row-1]?.[col-1]??'',setValue:value=>{rows[row-1][col-1]=value},setFontWeight(){return this},setBackground(){return this},
    createTextFinder:value=>({matchEntireCell:()=>({findNext:()=>{const index=rows.findIndex((r,i)=>i>=row-1&&i<row-1+count&&r[col-1]===value);return index<0?null:{getRow:()=>index+1}}})})
  }}};sheets.set(name,sheet);return sheet}
  const book={getId:()=> 'sheet-id',getSheetByName:name=>sheets.get(name)||null,insertSheet:makeSheet};
  const context=vm.createContext({console,ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({setMimeType:()=>text})},
    PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties[key]||null,setProperty:(key,value)=>{properties[key]=value}})},
    SpreadsheetApp:{openById:()=>book,getActiveSpreadsheet:()=>book,flush:()=>{}},
    LockService:{getScriptLock:()=>({tryLock:()=>!busy,releaseLock:()=>{released++}})},
    MailApp:{getRemainingDailyQuota:()=>100,sendEmail:email=>{if(mailFails)throw Error('quota');emails.push(email)}},
    Utilities:{getUuid:randomUUID,newBlob:(content,type,name)=>({content,type,name})}
  });vm.runInContext(source,context);
  const responses=makeSheet('Responses');responses.appendRow(context.responseHeaders_());
  const post=body=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(body)}}));
  const configure=mode=>post({action:'admin_set_mode',adminKey,mode});
  const assign=(participantId=randomUUID())=>({participantId,...post({action:'assign_scenario',participantId})});
  function seed(mode,label,time){const record={'survey_mode':mode,'assigned_use_case':label,'Received at (UTC)':time};responses.appendRow(responses.rows[0].map(key=>record[key]??''))}
  return {context,properties,sheets,responses,emails,post,configure,assign,seed,released:()=>released,get:()=>JSON.parse(context.doGet())};
}
function submission(assigned,{choice,ratings=true}={}){
  const index=assigned.study.assignedScenario,check=understandingChecks[index];
  const answers={[check.answerKey]:choice||check.correct};
  const keys=index===0?['understand-code','understand-diagram','accept-code','accept-live']:['highlight','explanation'];
  if(ratings)for(const key of keys)answers[`rating${index}-${key}`]=6;
  Object.assign(answers,understandingScores(answers,[index]));
  return {participantId:assigned.participantId,submissionId:randomUUID(),submittedAt:new Date().toISOString(),studyMode:'round-robin',assignedScenario:index,assignmentId:assigned.study.assignmentId,answers};
}
function field(h,key,row=1){return h.responses.rows[row][h.responses.rows[0].indexOf(key)]}

test('admin mode is server-side, requires the private key, and never exposes it via configuration',()=>{
  const h=harness();assert.equal(h.get().mode,'full');assert.equal(h.get().nextScenario,0);
  assert.equal(h.post({action:'admin_set_mode',mode:'round-robin',adminKey:'wrong'}).success,false);assert.equal(h.get().mode,'full');
  assert.equal(h.post({action:'admin_set_mode',mode:'invalid',adminKey}).success,false);
  assert.equal(h.configure('round-robin').mode,'round-robin');assert.equal(h.properties.STUDY_MODE,'round-robin');
  assert.ok(!JSON.stringify(h.get()).includes(adminKey));assert.equal(h.emails.length,0);assert.equal(h.responses.rows.length,1);
  assert.equal(h.configure('full').mode,'full');assert.ok(h.released()>=2);
});
test('setup does not reset the chosen mode or an existing admin key',()=>{
  const h=harness();h.configure('round-robin');h.context.setupStudy();assert.equal(h.properties.STUDY_MODE,'round-robin');assert.equal(h.properties.STUDY_ADMIN_KEY,adminKey);assert.ok(h.sheets.has('Study assignments'));
  delete h.properties.STUDY_ADMIN_KEY;h.context.setupModeProperties_();assert.ok(h.properties.STUDY_ADMIN_KEY.length>=64);
});
test('Full assignments do not reserve a case or write responses',()=>{
  const h=harness();assert.equal(h.assign().study.mode,'full');assert.equal(h.sheets.has('Study assignments'),false);assert.equal(h.responses.rows.length,1);assert.equal(h.emails.length,0);
});
test('rotation follows completed short responses A → B → C → A, ignoring Full and historical rows',()=>{
  const h=harness();h.seed('Full','C','2030-01-01T00:00:00Z');h.seed('','B','2030-01-02T00:00:00Z');h.configure('round-robin');
  for(const expected of [0,1,2,0]){const assigned=h.assign();assert.equal(assigned.study.assignedScenario,expected);assert.equal(h.post(submission(assigned)).saved,true)}
  assert.equal(h.emails.length,4);assert.equal(h.get().nextScenario,1);
});
test('latest means received timestamp even when the sheet has been sorted',()=>{
  const h=harness();h.seed('Round Robin','A','2030-01-03T00:00:00Z');h.seed('Round Robin','C','2030-01-01T00:00:00Z');h.configure('round-robin');assert.equal(h.assign().study.assignedScenario,1);
});
test('refreshes, retries and mode changes keep a participant’s original assignment',()=>{
  const h=harness();h.configure('round-robin');const first=h.assign();const pending=h.assign();assert.equal(first.study.assignedScenario,0);assert.equal(pending.study.assignedScenario,0); // Drafts do not advance completion-based rotation.
  h.post(submission(first));const next=h.assign();assert.equal(next.study.assignedScenario,1);
  assert.deepEqual(h.assign(first.participantId).study,first.study);assert.equal(h.sheets.get('Study assignments').rows.length,4);
  h.configure('full');assert.deepEqual(h.assign(next.participantId).study,next.study);assert.equal(h.assign().study.mode,'full');assert.equal(h.post(submission(next)).saved,true);
});
test('short submissions require the server-assigned case, not a different completed case',()=>{
  const h=harness();h.seed('Round Robin','A','2020-01-01T00:00:00Z');h.configure('round-robin');const assigned=h.assign();assert.equal(assigned.study.assignedScenario,1);
  const body=submission(assigned);const initial=h.responses.rows.length;
  assert.equal(h.post({...body,assignedScenario:2}).success,false);assert.equal(h.post({...body,assignmentId:randomUUID()}).success,false);
  assert.equal(h.post({...body,participantId:randomUUID()}).success,false);
  assert.equal(h.post({...body,answers:{...body.answers,'rating1-highlight':undefined}}).success,false);
  assert.equal(h.post({...body,answers:{...body.answers,understanding_1_0_choice:'invalid'}}).success,false);
  assert.equal(h.post({...body,studyMode:'full',assignmentId:null,assignedScenario:null}).success,false);
  assert.equal(h.responses.rows.length,initial);assert.equal(h.emails.length,0);assert.equal(h.get().nextScenario,1);
  assert.equal(h.post(body).saved,true);
});
test('short exports contain mode, assignment, one completed case, and a score out of one',()=>{
  const h=harness();h.configure('round-robin');const assigned=h.assign();const body=submission(assigned);body.answers.survey_mode='Full';body.answers.assigned_use_case='C';
  assert.deepEqual(h.post(body),{success:true,saved:true,emailSent:true});
  assert.equal(field(h,'Survey mode'),'Round Robin');assert.equal(field(h,'Assigned use case'),'A');assert.equal(field(h,'Completed use cases'),'A');assert.equal(field(h,'Required use cases'),1);assert.equal(field(h,'Round Robin assignment ID'),assigned.study.assignmentId);
  assert.equal(field(h,'Understanding — Score'),1);assert.equal(field(h,'Understanding — Maximum score'),1);assert.equal(field(h,'Understanding — Score out of 3'),'');assert.equal(field(h,'Scenario 2 — Result'),'Not assigned');
  const stored=JSON.parse(field(h,'Full response JSON'));assert.equal(stored.answers.survey_mode,'Round Robin');assert.deepEqual(stored.answers.completed_use_cases,['A']);assert.equal(stored.answers.understanding_total_possible,1);
  h.post(body);assert.equal(h.responses.rows.length,2);assert.equal(h.emails.length,1);assert.equal(h.get().nextScenario,1);
});
test('unsure / Didn’t see this are valid and a saved response advances rotation even if email fails',()=>{
  const h=harness({mailFails:true});h.configure('round-robin');const assigned=h.assign();const body=submission(assigned,{choice:'unsure'});
  for(const key of Object.keys(body.answers))if(key.startsWith('rating'))body.answers[key]='not-seen';
  assert.deepEqual(h.post(body),{success:true,saved:true,emailSent:false});assert.equal(h.get().nextScenario,1);assert.equal(field(h,'Understanding — Score'),0);
});
test('mode columns migrate additively without changing historical records',()=>{
  const h=harness();h.responses.rows[0]=h.responses.rows[0].filter(key=>!/(survey_mode|assigned_use_case|completed_use_cases|required_use_cases|round_robin_assignment_id|Survey mode|Assigned use case|Completed use cases|Required use cases|Round Robin assignment ID|Maximum score|Understanding — Score$)/.test(key));
  const oldHeader=[...h.responses.rows[0]],oldRow=oldHeader.map(key=>key==='Submission ID'?'old-id':'old-value');h.responses.rows.push([...oldRow]);h.configure('round-robin');h.post(submission(h.assign()));
  assert.deepEqual(h.responses.rows[1],oldRow);assert.equal(h.responses.rows[0].indexOf('Full response JSON'),oldHeader.indexOf('Full response JSON'));assert.equal(field(h,'Survey mode',2),'Round Robin');
});
test('malformed assignment requests and lock contention do not allocate cases',()=>{
  const h=harness();h.configure('round-robin');assert.equal(h.post({action:'assign_scenario',participantId:'bad'}).success,false);assert.equal(h.post({action:'unknown'}).success,false);assert.equal(h.sheets.has('Study assignments'),false);
  const busy=harness({busy:true});assert.equal(busy.assign().success,false);assert.equal(busy.configure('round-robin').success,false);assert.equal(busy.properties.STUDY_MODE,'full');
});
