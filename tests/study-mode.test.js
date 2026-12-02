import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fullStudy, validStudy, requiredScenarios, firstScenarioStage, canVisitStage, nextStudyStage, previousStudyStage, requiredCasesComplete, studyMetadata} from '../src/study-mode.js';
import {understandingScores, understandingChecks} from '../src/understanding.js';

test('Full retains all three cases and the original forward/backward path',()=>{
  assert.ok(validStudy(fullStudy));assert.deepEqual(requiredScenarios(fullStudy),[0,1,2]);
  for(let stage=0;stage<8;stage++)assert.equal(nextStudyStage(stage,fullStudy),stage+1);
  for(let stage=1;stage<=8;stage++)assert.equal(previousStudyStage(stage,fullStudy),stage-1);
  assert.equal(requiredCasesComplete([true,false,true],fullStudy),false);
  assert.equal(requiredCasesComplete([true,true,true],fullStudy),true);
});
for(let index=0;index<3;index++)test(`Round Robin case ${index+1} skips unassigned cases in both directions`,()=>{
  const study={mode:'round-robin',assignedScenario:index,assignmentId:'server-assignment'};
  const task=index*2+1,rating=task+1;assert.ok(validStudy(study));
  assert.deepEqual(requiredScenarios(study),[index]);assert.equal(firstScenarioStage(study),task);
  assert.equal(nextStudyStage(0,study),task);assert.equal(nextStudyStage(task,study),rating);assert.equal(nextStudyStage(rating,study),7);
  assert.equal(previousStudyStage(7,study),rating);assert.equal(previousStudyStage(rating,study),task);assert.equal(previousStudyStage(task,study),0);
  for(let stage=0;stage<=8;stage++)assert.equal(canVisitStage(stage,study),[0,task,rating,7,8].includes(stage));
  const completed=[false,false,false];assert.equal(requiredCasesComplete(completed,study),false);completed[index]=true;assert.equal(requiredCasesComplete(completed,study),true);
  assert.deepEqual(studyMetadata(study,completed),{survey_mode:'Round Robin',assigned_use_case:['A','B','C'][index],completed_use_cases:[['A','B','C'][index]],required_use_cases:1,round_robin_assignment_id:'server-assignment'});
});
test('invalid short-survey assignments are not accepted',()=>{
  for(const assignedScenario of [-1,3,null,'1'])assert.equal(validStudy({mode:'round-robin',assignedScenario,assignmentId:'id'}),false);
  assert.equal(validStudy({mode:'round-robin',assignedScenario:1}),false);assert.equal(validStudy({mode:'unknown'}),false);
});
test('short-survey scores have a maximum of one and omitted questions are not failures',()=>{
  const answers=Object.fromEntries(understandingChecks.map(check=>[check.answerKey,check.correct]));
  const scores=understandingScores(answers,[1]);
  assert.equal(scores.understanding_total_correct,1);assert.equal(scores.understanding_total_answered,1);assert.equal(scores.understanding_total_possible,1);
  assert.equal(scores.understanding_scenario_1_result,'Not assigned');assert.equal(scores.understanding_scenario_3_result,'Not assigned');assert.equal(scores.understanding_scenario_2_result,'Correct');
  assert.equal(scores.understanding_0_2_correct,undefined);
  assert.equal(understandingScores({...answers,understanding_1_0_choice:'unsure'},[1]).understanding_total_correct,0);
});
