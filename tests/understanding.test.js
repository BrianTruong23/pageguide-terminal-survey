import { test } from 'node:test';
import assert from 'node:assert/strict';
import { understandingChecks, understandingScores } from '../src/understanding.js';

test('each of the three scenarios has one check with a valid correct answer and unsure option', () => {
  assert.equal(understandingChecks.length, 3);
  for (const check of understandingChecks) {
    assert.equal(check.choices.filter(choice => choice.id === check.correct).length, 1);
    assert.ok(check.choices.some(choice => choice.id === 'unsure'));
  }
  assert.equal(understandingChecks[0].question, 'What did the agent change?');
  assert.equal(understandingChecks[0].correct, 'fallback');
  assert.equal(understandingChecks[0].choices.find(choice => choice.id === 'fallback').reference, 'greeting() · app.py lines 6–9');
  for (const check of understandingChecks) {
    for (const choice of check.choices.filter(option => option.id !== 'unsure')) {
      assert.match(choice.reference, /(?:app\.py|checkout\.py|order\.py|guide\.html) lines \d+–\d+/);
    }
  }
});
test('exports exact question, selected answer and result for all three scenarios',()=>{
  const values=understandingScores({understanding_0_2_choice:'fallback',understanding_1_0_choice:'raw',understanding_2_0_choice:'unsure',understanding_scenario_1_question:'Question wording shown at answer time'});
  assert.equal(values.understanding_scenario_1_question,'Question wording shown at answer time');
  assert.match(values.understanding_scenario_1_answer,/Added a check.*app.py lines 6–9/);
  assert.equal(values.understanding_scenario_1_result,'Correct');
  assert.equal(values.understanding_scenario_2_result,'Correct');
  assert.equal(values.understanding_scenario_3_result,'Unsure');
  assert.equal(understandingScores({}).understanding_scenario_1_result,'Not answered');
});
test('scores one answer per scenario and ignores removed step-level checks', () => {
  const values = understandingScores({
    understanding_0_0_choice: 'greeting', understanding_0_1_choice: 'fallback',
    understanding_0_2_choice: 'fallback', understanding_1_0_choice: 'raw',
    understanding_2_0_choice: 'unsure',
  });
  assert.equal(values.understanding_total_correct, 2);
  assert.equal(values.understanding_total_answered, 3);
  assert.equal(values.understanding_2_0_correct, 0);
  assert.equal(values.understanding_0_0_correct, undefined);
  assert.equal(values.understanding_0_1_correct, undefined);
});
