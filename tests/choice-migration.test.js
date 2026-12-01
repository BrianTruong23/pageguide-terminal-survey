import {test} from 'node:test';
import assert from 'node:assert/strict';
import {migrateOtherChoices} from '../src/choice-migration.js';

test('saved Other answers become the same custom selections as new answers',()=>{
  const original={agents:['Codex','Other'],otherAgent:'Aider',tasks:['Debugging','Other'],taskOther:'Code search',reflection1:['Other'],reflectionOther1:'Compared logs'};
  const migrated=migrateOtherChoices(original);
  assert.deepEqual(migrated.agents,['Codex','Aider']);
  assert.deepEqual(migrated.tasks,['Debugging','Code search']);
  assert.deepEqual(migrated.reflection1,['Compared logs']);
  assert.deepEqual(original.agents,['Codex','Other']);
  assert.deepEqual(migrateOtherChoices(migrated).agents,migrated.agents);
});

test('empty legacy Other entries do not appear as invisible selections',()=>{
  assert.deepEqual(migrateOtherChoices({agents:['Other'],tasks:'Other',mostUsefulTask:'Other',mostUsefulTaskOther:'Review code'}),{agents:[],tasks:[],mostUsefulTask:[],mostUsefulTaskOther:'Review code'});
});

test('removed custom check answer requires choosing a visible preset',()=>{
  assert.deepEqual(migrateOtherChoices({check:'f',checkCustomOptions:['f']}).check,'');
  assert.deepEqual(migrateOtherChoices({check:'I usually accept it and move on'}).check,'I usually accept it and move on');
});
