import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../public/syntax-highlight.js';
const {highlight} = globalThis.PageGuideSyntax;

test('colors Python keywords, functions, strings, numbers and inline comments',()=>{
  assert.match(highlight('def greeting(name):'),/tok-keyword">def<\/span>.*tok-function">greeting/);
  assert.match(highlight('    fee = shipping_fee(55) # verify fee'),/tok-function">shipping_fee/);
  assert.match(highlight('    fee = shipping_fee(55) # verify fee'),/tok-number">55/);
  assert.match(highlight('    fee = shipping_fee(55) # verify fee'),/tok-comment"># verify fee/);
  assert.match(highlight('    return f"Hello, {name}!"'),/tok-interpolation">\{name\}/);
  assert.match(highlight('    body = greeting(name or "friend")'),/tok-keyword">or<\/span>/);
});
test('escapes source and distinguishes a hash in a string from a comment',()=>{
  const output=highlight('    value = "<script>#not a comment</script>" # comment');
  assert.ok(!output.includes('<script>'));
  assert.match(output,/&lt;script&gt;/);
  assert.equal((output.match(/tok-comment/g)||[]).length,1);
  assert.equal(highlight(''),'&nbsp;');
});
