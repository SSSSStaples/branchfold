import test from 'node:test';
import assert from 'node:assert/strict';
import {startLocal} from '../plugins/branchfold/local.mjs';

test('standalone picker accepts only authenticated local app calls',async t=>{
  const {server,url}=await startLocal(()=>({structuredContent:{sessions:[]}}));
  t.after(()=>server.close());
  const {origin,hash}=new URL(url);
  const html=await (await fetch(url)).text();
  assert.ok(!html.includes(hash.slice(1)));
  const call=(name,token,source=origin)=>fetch(origin+'/call',{method:'POST',headers:{Origin:source,Authorization:'Bearer '+token},body:JSON.stringify({name})});
  const token=hash.slice(1);
  assert.equal((await call('list_branchfold_sessions','wrong')).status,403);
  assert.equal((await call('list_branchfold_sessions',token,'https://example.com')).status,403);
  assert.equal((await call('show_branchfold',token)).status,403);
  assert.equal((await call('list_branchfold_sessions',token)).status,200);
});
