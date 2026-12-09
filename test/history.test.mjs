import test from 'node:test';
import assert from 'node:assert/strict';
import {turnsFrom} from '../plugins/branchfold/history.mjs';

const jsonl = records => records.map(record=>JSON.stringify(record)).join('\n');

test('keeps an interrupted user turn as an unanswered recovery placeholder',()=>{
  const rows=turnsFrom(jsonl([
    {type:'event_msg',payload:{type:'turn_started',turn_id:'turn-1'}},
    {type:'event_msg',payload:{type:'user_message',message:'Please continue the release work.'}}
  ]));
  assert.equal(rows.length,1);
  assert.equal(rows[0].question,'Please continue the release work.');
  assert.equal(rows[0].answer,'');
});

test('fills the same turn when its final answer arrives later',()=>{
  const rows=turnsFrom(jsonl([
    {type:'event_msg',payload:{type:'turn_started',turn_id:'turn-1'}},
    {type:'event_msg',payload:{type:'user_message',message:'Please continue the release work.'}},
    {type:'event_msg',payload:{type:'agent_message',message:'Release work continued.',phase:'final_answer'}},
    {type:'event_msg',payload:{type:'turn_complete',last_agent_message:'Release work completed.'}}
  ]));
  assert.equal(rows.length,1);
  assert.equal(rows[0].answer,'Release work completed.');
});

test('ignores synthetic environment instructions as conversation questions',()=>{
  const rows=turnsFrom(jsonl([
    {type:'response_item',payload:{type:'message',role:'user',content:[{type:'input_text',text:'<environment_context>private runtime data</environment_context>'}]}}
  ]));
  assert.deepEqual(rows,[]);
});
