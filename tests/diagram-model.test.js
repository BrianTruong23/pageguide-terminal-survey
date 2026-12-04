import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const context=vm.createContext({});
vm.runInContext(readFileSync(new URL('../public/diagram-model.js',import.meta.url),'utf8'),context);
const model=(task,edited=false)=>JSON.parse(JSON.stringify(context.PageGuideDiagrams.model(task,edited)));
const html=readFileSync(new URL('../public/pg-playground.html',import.meta.url),'utf8');
// Read the exact source snippets used by the simulator, without starting its DOM code.
const sources=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  var F={'),html.indexOf('\n\n  var TASKS=')),sources);
const files={c1:{'order.py':sources.F.c1_order,'README.md':sources.F.c1_readme},c2:{'checkout.py':sources.F.c2_checkout,'README.md':sources.F.c2_readme},c3:{'app.py':sources.F.c3_app,'guide.html':sources.F.c3_guide,'README.md':sources.F.c3_readme}};
for(const [task,counts] of [['c3',[4,6,6]],['c2',[3,4,3]],['c1',[3,5,4]]])test(`${task} has numbered stages, valid source-linked cards, and labeled relationships`,()=>{
  const diagram=model(task),cards=diagram.stages.flatMap(stage=>stage.cards),ids=new Set(cards.map(card=>card.id));
  assert.equal(diagram.stages.length,counts[0]);assert.equal(cards.length,counts[1]);assert.equal(diagram.edges.length,counts[2]);assert.equal(ids.size,cards.length);
  diagram.stages.forEach((stage,index)=>assert.equal(stage.id,String(index+1).padStart(2,'0')));
  for(const card of cards){assert.ok(files[task][card.file],card.file);assert.ok(card.line>=1&&card.line<=files[task][card.file].length);const [,start,end]=card.path.match(/ L(\d+)(?:–(\d+))?$/);assert.ok(card.line>=Number(start)&&card.line<=Number(end||start));assert.match(card.color,/^#[0-9a-f]{6}$/i);assert.ok(card.name&&card.icon&&card.tone)}
  for(const edge of diagram.edges){assert.ok(ids.has(edge.f));assert.ok(ids.has(edge.t));assert.ok(edge.label.trim());assert.match(edge.color,/^#[0-9a-f]{6}$/i)}
});
test('all cases use one renderer and connector implementation, not the old small diagram UI',()=>{
  assert.match(html,/<script src="diagram-model.js"><\/script>/);
  assert.equal((html.match(/function diagramHTML\(/g)||[]).length,1);
  assert.match(html,/model\.stages\.map\(architectureStage\)/);
  assert.match(html,/model\.edges\.forEach\(function\(edge\)/);
  assert.doesNotMatch(html,/function dbox\(|var SMAPCONNS=/);
});
test('the greeting model preserves its source-line offsets after the edit',()=>{
  const before=model('c3'),after=model('c3',true);
  for(const card of after.stages.flatMap(stage=>stage.cards)){const old=before.stages.flatMap(stage=>stage.cards).find(other=>other.id===card.id);assert.equal(card.line,old.line+(card.file==='app.py'?2:0))}
  assert.equal(after.stages[1].cards[0].path,'app.py L6–9');
});
test('shipping shows the actual raw-subtotal bug, not an invented discounted-value call',()=>{
  const diagram=model('c2');assert.ok(diagram.edges.some(edge=>edge.f===1&&edge.t===3&&edge.label==='BUG: passes raw subtotal'));
  assert.ok(!diagram.edges.some(edge=>edge.f===2&&edge.t===3));assert.match(diagram.note,/Expected shipping: \$5; actual shipping: \$0/);
});
test('return paths link to both real returns without changing the reviewed code',()=>{
  const diagram=model('c1'),cards=diagram.stages.at(-1).cards;assert.deepEqual(cards.map(card=>card.line),[13,15]);assert.match(diagram.note,/code is unchanged/);
  assert.equal(diagram.edges.filter(edge=>edge.f===1&&[4,5].includes(edge.t)).length,2);
});
test('diagram models are independent across renders and reject unknown scenarios',()=>{
  const first=context.PageGuideDiagrams.model('c1');first.stages[0].cards[0].name='changed';assert.equal(model('c1').stages[0].cards[0].name,'order_total');assert.throws(()=>context.PageGuideDiagrams.model('missing'),/Unknown diagram/);
});
