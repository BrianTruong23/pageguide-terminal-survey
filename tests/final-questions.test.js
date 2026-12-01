import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {finalQuestions, finalQuestionsComplete, missingFinalQuestions, selectedFinalOptions, customFinalTasks, toggleFinalOption} from '../src/final-questions.js';

test('final reflection contains exactly the two replacement questions',()=>{
  assert.deepEqual(finalQuestions.map(q=>q.key),['preferredEnvironment','mostUsefulTask']);
  assert.deepEqual(finalQuestions[0].options.map(o=>o.value),['IDE / coding tool','Web interface','Standalone terminal','No preference']);
  assert.ok(finalQuestions[1].options.some(o=>o.value==='None of these'));
  assert.ok(finalQuestions[1].exclusive.includes('None of these'));
  assert.deepEqual(finalQuestions[1].options.filter(o=>o.image).map(o=>o.value),['PDF & papers','Git diff','Track agents','Big arrow on screen']);
  assert.ok(finalQuestions[1].options.filter(o=>o.image).every(o=>o.imageAlt&&o.detail));
  for(const option of finalQuestions[1].options.filter(o=>o.image)){
    assert.ok(statSync(new URL(`../public/examples/${option.image}`,import.meta.url)).size>1000);
  }
});
test('both multi-select questions require at least one valid selection or custom task',()=>{
  assert.equal(finalQuestionsComplete({trust:7,fit:'Old answer',improve:'Old answer'}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:['Web interface']}),false);
  assert.deepEqual(missingFinalQuestions({preferredEnvironment:['Web interface']}).map(q=>q.key),['mostUsefulTask']);
  assert.equal(finalQuestionsComplete({preferredEnvironment:['Web interface','IDE / coding tool'],mostUsefulTask:['Finding a logic bug','Spotting unnecessary code']}),true);
  assert.equal(finalQuestionsComplete({preferredEnvironment:['Web interface'],mostUsefulTask:['PDF & papers','Git diff','Track agents','Big arrow on screen']}),true);
  assert.equal(finalQuestionsComplete({preferredEnvironment:['No preference'],mostUsefulTask:['None of these']}),true);
  assert.equal(finalQuestionsComplete({preferredEnvironment:['No preference','Web interface'],mostUsefulTask:['Finding a logic bug']}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:['Web interface'],mostUsefulTask:['None of these'],mostUsefulTaskOther:['Another task']}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:['Web interface'],mostUsefulTask:[],mostUsefulTaskOther:['Debugging deployment','Reviewing a diff']}),true);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface',mostUsefulTask:'Other'}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface',mostUsefulTask:'Other',mostUsefulTaskOther:'  '}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface',mostUsefulTask:'Other',mostUsefulTaskOther:'Review security-sensitive code'}),true);
});
test('exclusive choices clear other selections; legacy answers remain readable',()=>{
  const environment=finalQuestions[0],tasks=finalQuestions[1];
  assert.deepEqual(toggleFinalOption({preferredEnvironment:['Web interface']},environment,'IDE / coding tool'),['Web interface','IDE / coding tool']);
  assert.deepEqual(toggleFinalOption({preferredEnvironment:['Web interface']},environment,'No preference'),['No preference']);
  assert.deepEqual(toggleFinalOption({preferredEnvironment:['No preference']},environment,'Standalone terminal'),['Standalone terminal']);
  assert.deepEqual(toggleFinalOption({mostUsefulTask:['Finding a logic bug']},tasks,'I’m not sure'),['I’m not sure']);
  assert.deepEqual(selectedFinalOptions({mostUsefulTask:'Other'},tasks),['Other']);
  assert.deepEqual(customFinalTasks({mostUsefulTaskOther:'Review security-sensitive code'},tasks),['Review security-sensitive code']);
});
