import { test } from 'node:test';
import assert from 'node:assert/strict';
import { understandingChecks, understandingScores } from '../src/understanding.js';

test('every check has one valid correct answer and an unsure option', () => {
  assert.equal(understandingChecks.flat().length, 5);
  for (const check of understandingChecks.flat()) {
    assert.equal(check.choices.filter(choice => choice.id === check.correct).length, 1);
    assert.ok(check.choices.some(choice => choice.id === 'unsure'));
  }
});
test('scores correct and unsure answers while ignoring legacy free text', () => {
  const values = understandingScores({
    understanding_0_0_choice: 'greeting', understanding_0_1_choice: 'unsure',
    understanding_0_2_choice: 'both', understanding_1_0_choice: 'raw',
    observation2_0: 'Older free-text answer',
  });
  assert.equal(values.understanding_total_correct, 3);
  assert.equal(values.understanding_total_answered, 4);
  assert.equal(values.understanding_0_1_correct, 0);
  assert.equal(values.understanding_2_0_correct, undefined);
});
