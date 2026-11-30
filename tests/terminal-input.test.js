import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../public/terminal-input.js';
const { classify } = globalThis.PageGuideTerminalInput;

test('typing either agent name only launches it, in shell and in an existing agent session', () => {
  for (const current of [null, 'claude', 'codex']) {
    for (const agent of ['claude', 'codex']) {
      assert.deepEqual(classify(agent, current), { type: 'launch', agent });
      assert.deepEqual(classify(`  ${agent.toUpperCase()}\n`, current), { type: 'launch', agent });
    }
  }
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
