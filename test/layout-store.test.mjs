import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LAYOUT_SCHEMA_VERSION, layoutPath, loadLayout, migrateLayout, saveLayout} from '../plugins/branchfold/layout-store.mjs';

const layout = (x=0) => ({
  spots:{a:{position:[x,0],temp:false,hidden:false,manual:false,color:'#e85d2a'}},
  edges:[],edgeStyles:{},nextIndex:1,theme:'light',seenIds:['a']
});

function temporaryDirectory() {
  const directory=mkdtempSync(join(tmpdir(),'atlas-layout-test-'));
  return {directory,cleanup:()=>rmSync(directory,{recursive:true,force:true})};
}

test('grouping preference survives a layout round trip',()=>{
  const {directory,cleanup}=temporaryDirectory();
  try {
    const chat='b'.repeat(32);
    saveLayout(directory,chat,{...layout(),grouping:false});
    assert.equal(loadLayout(directory,chat).layout.grouping,false);
  } finally {cleanup();}
});

test('migrates an unversioned layout to the current schema',()=>{
  const migrated=migrateLayout(layout());
  assert.equal(migrated.schemaVersion,LAYOUT_SCHEMA_VERSION);
  assert.deepEqual(migrated.spots.a.position,[0,0]);
});

test('saves atomically and keeps the previous valid layout as a backup',()=>{
  const {directory,cleanup}=temporaryDirectory();
  try {
    saveLayout(directory,'chat',layout(1));
    saveLayout(directory,'chat',layout(2));
    const primary=JSON.parse(readFileSync(layoutPath(directory,'chat'),'utf8'));
    const backup=JSON.parse(readFileSync(`${layoutPath(directory,'chat')}.bak`,'utf8'));
    assert.deepEqual(primary.spots.a.position,[2,0]);
    assert.deepEqual(backup.spots.a.position,[1,0]);
  } finally {cleanup();}
});

test('recovers from backup when the primary file is damaged',()=>{
  const {directory,cleanup}=temporaryDirectory();
  try {
    saveLayout(directory,'chat',layout(1));
    saveLayout(directory,'chat',layout(2));
    writeFileSync(layoutPath(directory,'chat'),'{damaged','utf8');
    const result=loadLayout(directory,'chat');
    assert.equal(result.recovered,true);
    assert.deepEqual(result.layout.spots.a.position,[1,0]);
    const repaired=JSON.parse(readFileSync(layoutPath(directory,'chat'),'utf8'));
    assert.deepEqual(repaired.spots.a.position,[1,0]);
  } finally {cleanup();}
});

test('rejects unsupported future schema versions',()=>{
  assert.throws(()=>migrateLayout({...layout(),schemaVersion:LAYOUT_SCHEMA_VERSION+1}),/newer than this build supports/);
});

test('rejects edges that reference missing nodes',()=>{
  assert.throws(()=>migrateLayout({...layout(),edges:[['a','missing']]}),/Invalid connection/);
});

test('preserves core star level 2 only on starred nodes',()=>{
  const value=layout();
  value.spots.a.temp=true;
  value.spots.a.starLevel=2;
  value.spots.b={position:[0,2],temp:false,starLevel:2,hidden:false,manual:false};
  const clean=migrateLayout(value);
  assert.equal(clean.spots.a.starLevel,2);
  assert.equal(clean.spots.b.starLevel,undefined);
});
