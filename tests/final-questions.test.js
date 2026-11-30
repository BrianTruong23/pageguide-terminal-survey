import {test} from 'node:test';
import assert from 'node:assert/strict';
import {finalQuestions, finalQuestionsComplete, missingFinalQuestions} from '../src/final-questions.js';

test('final reflection contains exactly the two replacement questions',()=>{
  assert.deepEqual(finalQuestions.map(q=>q.key),['preferredEnvironment','mostUsefulTask']);
  assert.deepEqual(finalQuestions[0].options.map(o=>o.value),['IDE / coding tool','Web interface','Standalone terminal','No preference']);
  assert.ok(finalQuestions[1].options.some(o=>o.value==='None of these'));
  assert.ok(finalQuestions[1].options.some(o=>o.value==='Other'));
});
test('both current questions are required, not the old free-text questions',()=>{
  assert.equal(finalQuestionsComplete({trust:7,fit:'Old answer',improve:'Old answer'}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface'}),false);
  assert.deepEqual(missingFinalQuestions({preferredEnvironment:'Web interface'}).map(q=>q.key),['mostUsefulTask']);
  assert.equal(missingFinalQuestions({preferredEnvironment:'Web interface',mostUsefulTask:'Finding a logic bug'}).length,0);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface',mostUsefulTask:'Finding a logic bug'}),true);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'No preference',mostUsefulTask:'None of these'}),true);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface',mostUsefulTask:'Other'}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface',mostUsefulTask:'Other',mostUsefulTaskOther:'  '}),false);
  assert.equal(finalQuestionsComplete({preferredEnvironment:'Web interface',mostUsefulTask:'Other',mostUsefulTaskOther:'Review security-sensitive code'}),true);
});
