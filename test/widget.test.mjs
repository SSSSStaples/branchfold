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

function group(gap,unread=[],selected=null,grouping=true,matched=[]) {
  const ids=['a','b','c','d','e'];
  const screen=new Map(ids.map((id,i)=>[id,{x:0,y:Array.isArray(gap)?gap[i]:i*gap}]));
  const layout={grouping,spots:{},edges:[['e','d'],['d','c'],['c','b'],['b','a']]};
  const code=script.slice(script.indexOf('function semanticClusters'),script.indexOf('function draw()'));
  return runInNewContext(code+'\nsemanticClusters(ids,unread,500,500)',{
    ids,screen,layout,gesture:null,unread:new Set(unread),selected,linking:null,subtreeSelection:new Set(),
    search:{matchSet:new Set(matched)}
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
test('search matches question and answer newest-first with active nodes ahead of deprecated ones',()=>{
  const code=script.slice(script.indexOf('function findSearchMatches'),script.indexOf('function closeGroup'));
  const order=['t1','t2','t3','t4'];
  const nodes={
    t1:{question:'什么是强化学习？',answer:'Agent interacts with environment.'},
    t2:{question:'What is PPO?',answer:'Proximal Policy Optimization.'},
    t3:{question:'Compare algorithms',answer:'PPO vs DQN sample efficiency.'},
    t4:{question:'Old PPO draft',answer:'Deprecated note.'}
  };
  const spots={t1:{},t2:{},t3:{},t4:{hidden:true}};
  const find=q=>runInNewContext(code+'\nfindSearchMatches(order,nodes,spots,q).join()',{order,nodes,spots,q});
  assert.equal(find('ppo'),'t3,t2,t4');
  assert.equal(find('强化 agent'),'t1');
  assert.equal(find('   '),'');
});
test('search-matched nodes break out of dense clusters so hits stay visible',()=>{
  assert.equal(group(20,[],null,true,['c']).groups.size,0);
  assert.ok(group(20,[],null,true,['c']).representatives.has('c'));
});
test('context curation pre-selects starred nodes, excludes deprecated detours, and formats selected chains',()=>{
  const code=script.slice(script.indexOf('function buildContextBranches'),script.indexOf('let contextPicked'));
  const order=['t1','t2','t3','t4','t5'];
  const nodes={
    t1:{question:'Main topic',answer:'Initial plan.'},
    t2:{question:'Wrong detour',answer:'Discarded idea.'},
    t3:{question:'Refined architecture',answer:'Zero-dependency MCP.'},
    t4:{question:'Side branch',answer:'Extra note.'},
    t5:{question:'Final decision',answer:'Ship 0.9.0.'}
  };
  const spots={t1:{},t2:{hidden:true,temp:true},t3:{temp:true},t4:{},t5:{temp:true,starLevel:2}};
  const edges=[['t1','t3'],['t3','t5'],['t1','t2']];
  const out=runInNewContext(code+`
    const branches=buildContextBranches(order,nodes,spots,edges);
    const defaults=defaultContextSelection(order,spots,[],'t4');
    const md=formatContextMarkdown('Design Review',branches,order,nodes,spots,[...defaults,'t4']);
    ({branchIds:branches.map(b=>b.ids.join('+')).join('|'),defaults:defaults.join(','),md})
  `,{order,nodes,spots,edges});
  assert.equal(out.branchIds,'t1+t3+t5|t4');
  assert.equal(out.defaults,'t3,t5');
  assert.match(out.md,/## Branch 1 \(2 Q&A\)/);
  assert.match(out.md,/### Q3 ✦: Refined architecture/);
  assert.match(out.md,/### Q5 ★ \[Core\]: Final decision/);
  assert.match(out.md,/## Branch 2 \(1 Q&A\)/);
  assert.ok(!out.md.includes('Wrong detour'));
});
test('popped-out nodes and new branches claim separate horizontal lanes to prevent overlapping vertical lines',()=>{
  const popCode=script.slice(script.indexOf('function extractFromStack'),script.indexOf('function syncDetailStar'));
  const layout={
    spots:{a:{position:[0,0]},b:{position:[0,0]},c:{position:[0,0]},d:{position:[0,0]}},
    edges:[['a','b'],['b','c'],['c','d']],
    autoEdges:[],edgeStyles:{}
  };
  runInNewContext(popCode+'\nextractFromStack("b"); extractFromStack("c");',{layout,edgeKey:JSON.stringify.bind(JSON)});
  assert.ok(Math.abs(layout.spots.b.position[0]-layout.spots.c.position[0])>=1.5);
  assert.ok(Math.abs(layout.spots.b.position[0]-layout.spots.a.position[0])>=1.5);
  assert.equal(layout.spots.b.position[1],0);
  assert.equal(layout.spots.c.position[1],0);
  const appendCode=script.slice(script.indexOf('function appendTurns'),script.indexOf('return next;',script.indexOf('function appendTurns'))+12)+'}';
  const branched=runInNewContext(appendCode+"\nappendTurns(layout,['a','b','c','d'],['d'],{a:{answer:'ok'}})",{
    layout:{nextIndex:3,spots:{a:{position:[0,0]},b:{position:[0,2.2]},c:{position:[1.8,0]}},branchAnchor:'a',edges:[['a','b']]},
    selected:null,edgeKey:JSON.stringify.bind(JSON)
  });
  assert.ok(Math.abs(branched.spots.d.position[0]-1.8)>=1.15);
});
