import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {initialChain} from '../plugins/branchfold/snapshot.mjs';
import {imported,registry} from '../plugins/branchfold/sources.mjs';
import {chatGPTInput} from '../plugins/branchfold/chatgpt.mjs';

const turn=id=>({id,items:[
  {type:'userMessage',content:[{type:'text',text:'Repeat'},{type:'image',url:'not included'}]},
  {type:'toolCall',text:'not included'},
  {type:'agentMessage',phase:'commentary',text:'not included'},
  {type:'agentMessage',text:'Reply '+id}
]});
const page=(ids,hasMore=false)=>({thread:{kind:'chatgpt',id:'one',title:'Test'},page:{order:'newest_first',hasMore},turns:ids.map(turn)});
test('MCP renders the selected ChatGPT turns with distinct nodes and an initial chain',t=>{
  const dir=mkdtempSync(join(tmpdir(),'bf-mcp-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const server=fileURLToPath(new URL('../plugins/branchfold/server.mjs',import.meta.url));
  const args=chatGPTInput(page(['c','b','a']));
  const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'show_branchfold',arguments:args}})+'\n';
  const {result}=JSON.parse(execFileSync(process.execPath,[server],{input,encoding:'utf8',env:{...process.env,BRANCHFOLD_DATA:dir}}));
  const {data,layout,snapshot}=result.structuredContent;
  assert.ok(snapshot);
  assert.equal(new Set(data.order).size,3);
  assert.equal(data.nodes[data.order[0]].answer,'Reply a');
  assert.deepEqual(layout.edges,[[data.order[0],data.order[1]],[data.order[1],data.order[2]]]);
});
test('desktop pages retain repeated questions and stable turn IDs in chronological order',()=>{
  const args=chatGPTInput([page(['c','b'],true),page(['b','a'])]);
  assert.deepEqual(args.turns.map(t=>t.id),['a','b','c']);
  assert.equal(args.turns[1].answer,'Reply b');
  assert.ok(!JSON.stringify(args).includes('not included'));
  assert.match(chatGPTInput(page(['b'],true)).title,/partial/);
  assert.throws(()=>chatGPTInput([page(['c']),{...page(['d']),thread:{kind:'chatgpt',id:'two'}}]));
});
test('snapshot handler isolates one chat and notices refreshed snapshots',t=>{
  const dir=mkdtempSync(join(tmpdir(),'bf-chat-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'selected.json');
  writeFileSync(file,JSON.stringify(page(['a'])));
  const show=input=>({structuredContent:{chat:'one',data:{order:input.turns.map(t=>t.id)}}});
  const sessions=registry([imported('chatgpt',file,show)]);
  const [{id}]=sessions.list();
  assert.throws(()=>sessions.read('other'));
  const {revision}=sessions.read(id);
  assert.equal(sessions.read(id,revision).unchanged,true);
  writeFileSync(file,JSON.stringify(page(['b','a'])));
  const value=sessions.read(id,revision);
  assert.deepEqual(initialChain(value.data.order).edges,[['a','b']]);
});
