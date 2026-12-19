import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../plugins/branchfold/'+file,import.meta.url),'utf8').replaceAll('\r','');
const script=read('widget.html').split('<script>')[1].split('</script>')[0];
test('gray chains remain selectable without pulling in active neighbors',()=>{
  const layout={edges:[['a','b'],['b','c'],['c','d'],['d','e']],spots:{a:{},b:{hidden:true},c:{hidden:true},d:{hidden:true},e:{}}};
  const code=script.slice(script.indexOf('function descendants'),script.indexOf('function clearSubtreeSelection'));
  assert.equal(runInNewContext(code+"\n[...descendants('b')].join()",{layout}),'b,c,d');
  assert.equal(runInNewContext(code+"\n[...descendants('a')].join()",{layout}),'a');
});
test('new turns skip a deprecated selection and anchor',()=>{
  const code=script.slice(script.indexOf('function appendTurns'),script.indexOf('return next;',script.indexOf('function appendTurns'))+12)+'}';
  const layout={nextIndex:2,spots:{a:{position:[0,0]},b:{position:[0,2],hidden:true}},branchAnchor:'b',edges:[]};
  const result=runInNewContext(code+"\nappendTurns(layout,['a','b','c'],['c'],{a:{answer:'ok'}})",{layout,selected:'b',edgeKey:JSON.stringify.bind(JSON)});
  assert.equal(result.edges[0].join(),'a,c');
});
test('widget parses and embeds the current host adapter',()=>{
  new Script(script);
  assert.ok(script.trim().startsWith(read('native-host.js').trim()));
});

function group(gap,unread=[],selected=null,grouping=true) {
  const ids=['a','b','c','d','e'];
  const screen=new Map(ids.map((id,i)=>[id,{x:0,y:Array.isArray(gap)?gap[i]:i*gap}]));
  const layout={grouping,spots:{},edges:[['e','d'],['d','c'],['c','b'],['b','a']]};
  const code=script.slice(script.indexOf('function semanticClusters'),script.indexOf('function draw()'));
  return runInNewContext(code+'\nsemanticClusters(ids,unread,500,500)',{
    ids,screen,layout,gesture:null,unread:new Set(unread),selected,linking:null,subtreeSelection:new Set()
  });
}
test('grouping follows screen spacing and local density in graph order',()=>{
  assert.equal(group(26).groups.get('c').ids.join(),'d,c,b');
  assert.equal(group(27).groups.size,0);
  assert.equal(group([0,10,42,52,62]).groups.size,1);
  assert.equal(group([0,10,45,55,65]).groups.size,0);
});
test('unread counts survive grouping and active nodes stay visible',()=>{
  assert.equal(group(20,['b','c','e']).groups.get('c').unread,2);
  assert.equal(group(20,[],'c').groups.size,0);
  assert.equal(group(20,[],null,false).representatives.size,5);
});
