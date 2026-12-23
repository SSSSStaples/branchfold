import {readFileSync, writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {configuredSources} from './sources.mjs';
import {platforms} from './adapters.mjs';
import {loadLayout, saveLayout} from './layout-store.mjs';
import {initialChain,conversationId as hash} from './snapshot.mjs';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

const uri = 'ui://widget/branchfold-tree-v25.html';
const mimeType = 'text/html;profile=mcp-app';
const widgetUrl = new URL('./widget.html', import.meta.url);
const ui = {prefersBorder: true};
const resource = {uri, name: 'Branchfold conversation tree', mimeType, _meta: {ui}};
const appMeta = {
  ui: {resourceUri: uri},
  'openai/outputTemplate': uri,
  'com.google.antigravity/ui': {
    entrypoints: [{type: 'aux_pane', title: 'Branchfold', hideFloatingComposer: true}]
  }
};
const readOnly = {readOnlyHint: true, destructiveHint: false, openWorldHint: false};
const tools = [{
  name: 'show_branchfold',
  description: 'Open Branchfold. With no arguments, show a sample tree. To display explicitly selected real Q&A, supply a conversationKey unique to the conversation, a title, and a turns array of user-approved question/answer pairs. Never invent turns or claim automatic history access.',
  inputSchema: {type:'object', properties:{
    conversationKey:{type:'string', minLength:1,maxLength:160},
    title:{type:'string',maxLength:160},
    turns:{type:'array',maxItems:2000,items:{type:'object',required:['question'],properties:{
      id:{type:'string',maxLength:160},question:{type:'string',maxLength:40000},answer:{type:'string',maxLength:100000}
    },additionalProperties:false}}
  },additionalProperties:false},
  annotations:readOnly,
  _meta:appMeta
},{
  name:'save_branchfold_layout',
  description:'Save local spot coordinates, topic links, and display markers.',
  inputSchema:{type:'object',required:['chat','layout'],properties:{chat:{type:'string'},layout:{type:'object'}}},
  annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
  _meta:{ui:{resourceUri:uri,visibility:['app']}}
}, ...[
  ['list_branchfold_sessions','List enabled local conversations.',{type:'object',properties:{},additionalProperties:false}],
  ['read_branchfold_session','Read a selected local conversation.',{type:'object',required:['id'],properties:{id:{type:'string'},since:{type:'string'}},additionalProperties:false}],
  ['export_branchfold_markdown','Save curated Markdown via the native OS Save As dialog.',{type:'object',required:['filename','content'],properties:{filename:{type:'string',maxLength:160},content:{type:'string',maxLength:2000000}},additionalProperties:false}]
].map(([name,description,inputSchema])=>({name,description,inputSchema,annotations:name==='export_branchfold_markdown'?{readOnlyHint:false,destructiveHint:false,openWorldHint:false}:readOnly,
  _meta:{ui:{resourceUri:uri,visibility:['app']}}}))];
// ATLAS_WIDGET_DATA and .atlas-layouts are retained as a legacy compatibility layer.
const dataDirectory = process.env.BRANCHFOLD_DATA || process.env.ATLAS_WIDGET_DATA ||
  fileURLToPath(new URL('../../.atlas-layouts/', import.meta.url));
const opened = new Set();
const example = [
  {id:'a',question:'Why use a conversation tree?',answer:'Return to earlier questions while preserving the relationships you define.'},
  {id:'b',question:'How is one Q&A recorded?',answer:'Select a node, then open it to read the full question and answer.'},
  {id:'c',question:'How should follow-up questions be organized?',answer:'New Q&A continues from the previous node by default. You can also set a branch origin.'},
  {id:'d',question:'How do I begin an independent topic?',answer:'Disconnect its incoming edge to promote it to a new root.'},
  {id:'e',question:'Can I move a whole subtree?',answer:'Select the subtree, then drag any selected node.'},
  {id:'temp',question:'What if a node is no longer useful?',answer:'Deprecate it to keep it visible in gray without deleting it.'}
];
const sampleLayout = {
  nextIndex:6, edges:[['a','b'],['b','c'],['d','e']],
  spots:Object.fromEntries(example.map(({id},i)=>[id,{
    position:[[0,0],[0,1.4],[0,2.8],[2.2,0],[2.2,1.4],[4.15,0.75]][i],
    color:['#3579c7','#53a68b','#d69a47','#856bc1','#6e9e6e','#cb7950'][i],
    temp:id==='temp',hidden:false,manual:false
  }]))
};
const fail = message => ({isError:true,content:[{type:'text',text:message}]});
const ret = (value,message) => ({structuredContent:value,content:[{type:'text',text:message}]});

function clipText(value, limit) {
  return value.length > limit ? value.slice(0, limit - 14) + '\n… [truncated]' : value;
}
function show(args={}) {
  const sample = args.turns === undefined;
  if (!sample && (typeof args.conversationKey!=='string' || !args.conversationKey.trim() || args.conversationKey.length>180 || !Array.isArray(args.turns) || !args.turns.length)) {
    return fail('Provide a conversation identifier and the real Q&A to display.');
  }
  const platform=!sample && platforms.get(args.conversationKey.trim().split(':',1)[0]);
  const snapshot=Boolean(platform && args.conversationKey.includes(':'));
  const chat = sample ? 'sample' : hash(args.conversationKey.trim());
  const totalTurns = sample ? example.length : args.turns.length;
  const trimmed = !sample && totalTurns > 2000;
  const offset = trimmed ? totalTurns - 2000 : 0;
  const rows = sample ? example : trimmed ? args.turns.slice(-2000) : args.turns;
  const nodes = {};
  const order = [];
  for (const [index,row] of rows.entries()) {
    if (typeof row?.question !== 'string' || !row.question.trim() ||
        (row.answer !== undefined && typeof row.answer !== 'string')) return fail('Invalid Q&A format.');
    if (!sample && row.id!==undefined && (typeof row.id!=='string'||!row.id.trim()||row.id.length>160)) return fail('Invalid turn ID.');
    const question = clipText(row.question, 40000);
    const answer = clipText(row.answer ?? '', 100000);
    const id = sample ? row.id : hash(row.id || (snapshot ? String(offset+index)+':'+question.trim() : question.trim()));
    if (snapshot && Object.hasOwn(nodes,id)) return fail('Duplicate turn ID.');
    if (!Object.hasOwn(nodes,id)) order.push(id);
    nodes[id] = {id,keys:[],question,answer};
  }
  let layout = sample ? sampleLayout : null;
  let layoutRecovered = false;
  try {
    const stored=loadLayout(dataDirectory,chat);
    layout=stored.layout ?? layout;
    layoutRecovered=stored.recovered;
  } catch(error) {return fail(error.message);}
  opened.add(chat);
  if(snapshot&&!layout) layout=initialChain(order);
  const baseLabel = sample ? 'Sample' : snapshot ? platform+' snapshot' : 'Manual input';
  return ret({
    chat,layout,layoutRecovered,snapshot,label:trimmed ? `${baseLabel} · Latest 2,000 of ${totalTurns} Q&A` : baseLabel,
    data:{title:sample ? 'Conversation tree sample' : String(args.title || 'Conversation tree').slice(0,160),order,nodes}
  },sample ? 'Branchfold sample prepared. The picker lists enabled local sources. Cloud chats do not sync. Panel visibility is unconfirmed.' : 'Branchfold prepared the supplied Q&A. Panel visibility is unconfirmed.');
}

function save({chat,layout}={}) {
  if (!opened.has(chat)) return fail('Open this conversation before saving its layout.');
  try {
    const saved=saveLayout(dataDirectory,chat,layout);
    return ret({saved:true,schemaVersion:saved.schemaVersion},'Layout saved.');
  } catch(error) {return fail(error.message);}
}

const execFileAsync = promisify(execFile);
async function pickSavePath(defaultName) {
  if (process.platform === 'win32') {
    const ps = [
      '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
      'Add-Type -AssemblyName System.Windows.Forms',
      '$d = New-Object System.Windows.Forms.SaveFileDialog',
      "$d.Title = 'Save Branchfold Context'",
      "$d.Filter = 'Markdown files (*.md)|*.md|All files (*.*)|*.*'",
      "$d.DefaultExt = 'md'",
      '$d.FileName = $env:BRANCHFOLD_SAVE_NAME',
      '$owner = New-Object System.Windows.Forms.Form',
      '$owner.TopMost = $true',
      'if ($d.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Write($d.FileName) }',
      '$owner.Dispose()'
    ].join('; ');
    const {stdout} = await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-STA', '-Command', ps],
      {windowsHide: true, timeout: 120000, env: {...process.env, BRANCHFOLD_SAVE_NAME: defaultName}});
    return stdout.trim();
  }
  if (process.platform === 'darwin') {
    const script = 'on run argv\ntry\nPOSIX path of (choose file name with prompt "Save Branchfold Context" default name (item 1 of argv))\non error number -128\nreturn ""\nend try\nend run';
    const {stdout} = await execFileAsync('osascript', ['-e', script, defaultName], {timeout: 120000});
    return stdout.trim();
  }
  throw Error('Native Save dialog is supported on Windows and macOS.');
}
async function exportMarkdown({filename, content}={}) {
  if (typeof content !== 'string' || !content.trim() || content.length > 2_000_000) return fail('Invalid Markdown content.');
  const base = String(filename || 'branchfold-context.md').replace(/[\\/:*?"<>|\r\n]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'branchfold-context.md';
  const safeName = base.toLowerCase().endsWith('.md') ? base : `${base}.md`;
  try {
    const chosen = await pickSavePath(safeName);
    if (!chosen) return ret({saved: false, cancelled: true}, 'Export cancelled.');
    writeFileSync(chosen, content, 'utf8');
    return ret({saved: true, path: chosen}, 'Markdown exported.');
  } catch (error) {return fail(error.message || 'Could not export Markdown.');}
}

const sessions=configuredSources(process.argv.slice(2),show);
function handle({method,params}) {
  switch (method) {
    case 'initialize': return {
      protocolVersion:params?.protocolVersion ?? '2025-06-18',
      capabilities:{tools:{},resources:{}},serverInfo:{name:'branchfold',version:'0.9.0'}
    };
    case 'ping':return {};
    case 'tools/list':return {tools};
    case 'tools/call':
      if (params?.name==='show_branchfold' || params?.name==='show_atlas_tree') return show(params.arguments);
      if (params?.name==='save_branchfold_layout' || params?.name==='save_atlas_layout') return save(params.arguments);
      if (params?.name==='export_branchfold_markdown') return exportMarkdown(params.arguments);
      if (params?.name==='list_branchfold_sessions' || params?.name==='list_atlas_sessions') {
        try {return ret({sessions:sessions.list(),unavailable:sessions.unavailable},'Local conversations loaded.');}
        catch {return fail('Cannot list conversations. Check selected files and duplicate keys.');}
      }
      if (params?.name==='read_branchfold_session' || params?.name==='read_atlas_session') {
        try {
          const {id,since}=params.arguments ?? {};
          const result=sessions.read(id,since);
          if (!result.unchanged) {
            opened.add(id);
            if (!Object.hasOwn(result,'layout')) {
              const stored=loadLayout(dataDirectory,id);
              result.layout=stored.layout;
              result.layoutRecovered=stored.recovered;
            }
          }
          return ret(result,'Local Q&A loaded.');
        } catch(error) {return fail(error.message);}
      }
      return;
    case 'resources/list':return {resources:[resource]};
    case 'resources/templates/list':return {resourceTemplates:[]};
    case 'resources/read':
      if (params?.uri === uri) {
        const bootstrap = JSON.stringify(show().structuredContent).replaceAll('<', '\\u003c');
        const text = readFileSync(widgetUrl, 'utf8').replace('<!-- atlas-bootstrap -->',
          () => '<script type="application/json" id="atlas-bootstrap">' + bootstrap + '</script>');
        return {contents:[{uri,mimeType,text,_meta:{ui}}]};
      }
  }
}
if(process.argv.includes('--local')) {
  const {startLocal}=await import('./local.mjs');
  const {url}=await startLocal(handle);
  console.log(url);
  if(process.argv.includes('--open')) {
    const {execFileSync}=await import('node:child_process');
    if(process.platform==='win32') {
      execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Start-Process -FilePath $env:BRANCHFOLD_LOCAL_URL'],
        {windowsHide:true,env:{...process.env,BRANCHFOLD_LOCAL_URL:url}});
    } else if(process.platform==='darwin') {
      execFileSync('open',[url]);
    }
  }
} else for await (const line of createInterface({input:process.stdin,crlfDelay:Infinity})) {
  let request;
  try {request=JSON.parse(line);} catch {continue;}
  if (!request || !Object.hasOwn(request,'id')) continue;
  let response;
  try {
    const result=await handle(request);
    response=result===undefined ? {error:{code:-32601,message:'Unknown method or resource'}} : {result};
  } catch {response={error:{code:-32603,message:'Branchfold local operation failed'}};}
  process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:request.id,...response})+'\n');
}
