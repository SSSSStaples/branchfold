import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
const expected=JSON.parse(read('package.json')).version;
const plugin=JSON.parse(read('plugins/branchfold/.codex-plugin/plugin.json')).version;
const server=read('plugins/branchfold/server.mjs').match(/serverInfo:\{name:'branchfold',version:'([^']+)'/)?.[1];
const widget=read('plugins/branchfold/widget.html').match(/appInfo:\{name:'Branchfold',version:'([^']+)'/)?.[1];
const native=read('plugins/branchfold/native-host.js').match(/appInfo:\{name:'Branchfold',version:'([^']+)'/)?.[1];

assert.deepEqual({plugin,server,widget,native},{plugin:expected,server:expected,widget:expected,native:expected});
console.log(`Branchfold version ${expected} is consistent.`);
