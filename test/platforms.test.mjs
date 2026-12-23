import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,writeFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {snapshotInput} from '../plugins/branchfold/adapters.mjs';
import {antigravitySource,registry,imported} from '../plugins/branchfold/sources.mjs';
import {conversationId} from '../plugins/branchfold/snapshot.mjs';

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'bf-sources-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  return root;
}
const server=fileURLToPath(new URL('../plugins/branchfold/server.mjs',import.meta.url));
function run(root,options,calls) {
  const input=calls.map(([name,args],id)=>JSON.stringify({id,method:'tools/call',params:{name:name+'_branchfold_'+(name==='list'?'sessions':name==='save'?'layout':'session'),arguments:args}})).join('\n')+'\n';
  const output=execFileSync(process.execPath,[server,...options],{encoding:'utf8',input,
    env:{...process.env,CODEX_HOME:root,BRANCHFOLD_DATA:root}});
  return output.trim().split('\n').map(line=>JSON.parse(line).result);
}
test('MCP routes identical keys separately, saves only opened layouts and restores after restart',t=>{
  const root=fixture(t), file=join(root,'turns.json');
  writeFileSync(file,JSON.stringify({conversationKey:'same',messages:[
    {role:'user',content:'Repeat'},{role:'assistant',content:'Yes',reasoning_content:'private'},
    {role:'tool',content:'private'},{role:'user',content:'Repeat'}]}));
  const options=['--codex','--import','deepseek',file,'--import','gemini',file,'--import','gemini-cli',join(root,'missing')];
  const [{structuredContent:{sessions,unavailable}}]=run(root,options,[['list']]);
  assert.deepEqual(unavailable,['Gemini CLI']);
  assert.equal(sessions.length,2);
  const [a,b]=sessions.map(s=>s.id);
  assert.notEqual(a,b);
  const [first,second]=run(root,options,[['read',{id:a}],['read',{id:b}]]);
  assert.ok(!JSON.stringify(first).includes('private'));
  const {layout,data}=first.structuredContent;
  assert.equal(data.order.length,2);
  assert.equal(second.structuredContent.chat,b);
  layout.spots[data.order[0]].position=[13,17];
  const save=['save',{chat:a,layout}];
  const [,denied,,saved]=run(root,options,[['list'],save,['read',{id:a}],save]);
  assert.ok(denied.isError);
  assert.ok(saved.structuredContent.saved);
  const [restored,other]=run(root,options,[['read',{id:a}],['read',{id:b}]]);
  assert.deepEqual(restored.structuredContent.layout.spots[data.order[0]].position,[13,17]);
  assert.deepEqual(other.structuredContent.layout.spots[data.order[0]].position,[0,0]);
});
test('Gemini CLI JSON keeps text and excludes thoughts and tool events',()=>{
  const input=snapshotInput('gemini-cli',{sessionId:'session',messages:[
    {id:'a',type:'user',content:[{text:'hello'}]},
    {type:'info',content:'ignored'},
    {type:'gemini',content:[{thought:true,text:'ignored'},{text:'reply'}]}]});
  assert.deepEqual(input.turns,[{id:'a',question:'hello',answer:'reply'}]);
  assert.equal(input.conversationKey,'gemini-cli:session');
});
const show=args=>({structuredContent:{chat:conversationId(args.conversationKey),turns:args.turns}});
test('Antigravity lazy discovery, partial last line and appended reply',t=>{
  const root=fixture(t);
  const logs=join(root,'antigravity','brain','abc','.system_generated','logs');
  mkdirSync(logs,{recursive:true});
  const path=join(logs,'transcript.jsonl');
  writeFileSync(path,'{"type":"USER_INPUT","content":"<USER_REQUEST>Hi</USER_REQUEST>extra"}\n{"type":"GENERIC","content":"secret"}\n{"type":"PLANNER');
  const sessions=registry([antigravitySource(show,root)]);
  const [{id}]=sessions.list();
  const first=sessions.read(id);
  assert.equal(first.turns[0].question,'Hi');
  assert.equal(sessions.read(id,first.revision).unchanged,true);
  appendFileSync(path,'_RESPONSE","content":"Hello"}\n');
  const next=sessions.read(id,first.revision);
  assert.equal(next.turns[0].answer,'Hello');
  assert.equal(next.snapshot,false);
  assert.throws(()=>sessions.read('../other'));
});
test('duplicate source keys and replaced snapshots cannot redirect existing sessions',t=>{
  const file=join(fixture(t),'input.json');
  const put=conversationKey=>writeFileSync(file,JSON.stringify({conversationKey,turns:[{question:'Hi'}]}));
  put('one');
  const src=imported('deepseek',file,show);
  const [{id}]=src.list();
  assert.throws(()=>registry([src,src]).list(),/Duplicate/);
  put('another');
  assert.throws(()=>src.read(id),/changed/);
});
test('tools/list preserves Codex/ChatGPT metadata and declares Antigravity aux_pane entrypoint',()=>{
  const output=execFileSync(process.execPath,[server],{encoding:'utf8',input:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})+'\n'});
  const {result:{tools}}=JSON.parse(output.trim());
  const showTool=tools.find(t=>t.name==='show_branchfold');
  assert.equal(showTool._meta.ui.resourceUri,'ui://widget/branchfold-tree-v25.html');
  assert.equal(showTool._meta['openai/outputTemplate'],'ui://widget/branchfold-tree-v25.html');
  assert.deepEqual(showTool._meta['com.google.antigravity/ui'].entrypoints,[{type:'aux_pane',title:'Branchfold',hideFloatingComposer:true}]);
});
test('show_branchfold gracefully windows >2000 turns to latest 2000 and truncates oversized text',t=>{
  const root=fixture(t);
  const turns=Array.from({length:2005},(_,i)=>({
    id:`t${i+1}`,
    question:i===2004?'Q'.repeat(45000):`Question ${i+1}`,
    answer:i===2004?'A'.repeat(105000):`Answer ${i+1}`
  }));
  const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'show_branchfold',arguments:{conversationKey:'antigravity:mega',title:'Mega Chat',turns}}})+'\n';
  const out=JSON.parse(execFileSync(process.execPath,[server],{encoding:'utf8',input,maxBuffer:16*1024*1024,env:{...process.env,BRANCHFOLD_DATA:root}}).trim()).result;
  assert.ok(!out.isError);
  const sc=out.structuredContent;
  assert.equal(sc.data.order.length,2000);
  assert.match(sc.label,/Latest 2,000 of 2005 Q&A/);
  const last=sc.data.nodes[sc.data.order.at(-1)];
  assert.equal(last.question.length,40000);
  assert.ok(last.question.endsWith('[truncated]'));
  assert.equal(last.answer.length,100000);
  assert.ok(last.answer.endsWith('[truncated]'));
});
