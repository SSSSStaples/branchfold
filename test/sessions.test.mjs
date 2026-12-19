import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

test('cross-project picker filters Guardian by source and survives a new process',t=>{
  const home=mkdtempSync(join(tmpdir(),'branchfold-test-'));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  const dir=join(home,'sessions','2026','12','13');
  mkdirSync(dir,{recursive:true});
  const server=fileURLToPath(new URL('../plugins/branchfold/server.mjs',import.meta.url));
  function call(name,args={}) {
    const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})+'\n';
    return JSON.parse(execFileSync(process.execPath,[server],{
      cwd:home,input,encoding:'utf8',env:{...process.env,CODEX_HOME:home,BRANCHFOLD_DATA:home}
    })).result.structuredContent;
  }
  function add(id,source,question) {
    const records=[{type:'session_meta',payload:{id,source,cwd:'/work/other',padding:id==='real'?'x'.repeat(50000):''}}];
    if(question) records.push({type:'event_msg',payload:{type:'user_message',message:question}});
    writeFileSync(join(dir,'rollout-'+id+'.jsonl'),records.map(x=>JSON.stringify(x)).join('\n'));
  }
  add('real','vscode','hello');
  writeFileSync(join(home,'session_index.jsonl'),JSON.stringify({id:'real',thread_name:'Guardian review'}));
  add('empty','vscode');
  for(let i=0;i<105;i++) add('internal'+i,{subagent:{other:'guardian'}},'review');
  const {sessions}=call('list_branchfold_sessions');
  assert.equal(sessions.length,1);
  assert.equal(sessions[0].project,'other');
  assert.equal(sessions[0].first,'Guardian review');
  assert.equal(call('read_branchfold_session',{id:sessions[0].id}).data.order.length,1);
});
