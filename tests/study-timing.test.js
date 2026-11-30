import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTiming, transitionTiming, timingAnswers, formatElapsed } from '../src/study-timing.js';

test('records total, sections and scenario times, including feedback screens', () => {
  let t = startTiming(0, 1000);
  t = transitionTiming(t, 1, 11000);
  t = transitionTiming(t, 2, 21000);
  t = transitionTiming(t, 3, 31000);
  t = transitionTiming(t, 4, 41000);
  t = transitionTiming(t, 5, 51000);
  t = transitionTiming(t, 6, 61000);
  t = transitionTiming(t, 7, 71000);
  t = transitionTiming(t, 8, 81000);
  assert.deepEqual(timingAnswers(t, 999999), {
    timing_total_seconds: 80, timing_A_seconds: 10, timing_B_seconds: 60,
    timing_C_seconds: 10, timing_scenario_1_seconds: 20,
    timing_scenario_2_seconds: 20, timing_scenario_3_seconds: 20,
  });
  assert.deepEqual(transitionTiming(t, 0, 999999), t);
});
test('counts return visits and elapsed time across a serialized refresh', () => {
  let t = startTiming(0, 0);
  t = transitionTiming(t, 1, 10000);
  t = JSON.parse(JSON.stringify(t));
  t = transitionTiming(t, 0, 20000);
  t = transitionTiming(t, 1, 25000);
  const values = timingAnswers(t, 30000);
  assert.equal(values.timing_A_seconds, 15);
  assert.equal(values.timing_B_seconds, 15);
  assert.equal(values.timing_total_seconds, 30);
});
test('handles clock rollback and formats a small timer', () => {
  const t = startTiming(0, 10000);
  assert.equal(timingAnswers(t, 9000).timing_total_seconds, 0);
  assert.equal(formatElapsed(61), '01:01');
  assert.equal(formatElapsed(3601), '01:00:01');
});
