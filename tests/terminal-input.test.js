import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../public/terminal-input.js';
const { classify, canSubmitPrompt } = globalThis.PageGuideTerminalInput;

test('typing either agent name only launches it, in shell and in an existing agent session', () => {
  for (const current of [null, 'claude', 'codex']) {
    for (const agent of ['claude', 'codex']) {
      assert.deepEqual(classify(agent, current), { type: 'launch', agent });
      assert.deepEqual(classify(`  ${agent.toUpperCase()}\n`, current), { type: 'launch', agent });
    }
  }
});
test('guided prompts reject off-task text until required prompts are complete', () => {
  const suggested = '$pg where is "Hello, Sam!" created?';
  assert.equal(canSubmitPrompt('build a different app', suggested, true), false);
  assert.equal(canSubmitPrompt('claude', suggested, true), false);
  assert.equal(canSubmitPrompt(suggested, suggested, true), true);
  assert.equal(canSubmitPrompt('  ' + suggested + '\n', suggested, true), true);
  assert.equal(canSubmitPrompt('explain something else', suggested, false), true);
  assert.equal(canSubmitPrompt('', suggested, false), false);
});
test('an empty composer never submits, while an intentional prompt still does', () => {
  for (const current of [null, 'claude', 'codex']) {
    assert.deepEqual(classify('', current), { type: 'empty' });
    assert.deepEqual(classify('  \n ', current), { type: 'empty' });
  }
  assert.deepEqual(classify('$pg explain greeting', 'claude'), { type: 'prompt', value: '$pg explain greeting' });
  assert.deepEqual(classify('explain what claude changed', 'codex'), { type: 'prompt', value: 'explain what claude changed' });
  assert.deepEqual(classify('ls', null), { type: 'command', value: 'ls' });
});
