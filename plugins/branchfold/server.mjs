import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {listSessions, readSession} from './history.mjs';
import {loadLayout, saveLayout} from './layout-store.mjs';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

const uri = 'ui://widget/branchfold-tree-v19.html';
const mimeType = 'text/html;profile=mcp-app';
const widgetUrl = new URL('./widget.html', import.meta.url);
const ui = {prefersBorder: true};
const resource = {uri, name: 'Branchfold conversation tree', mimeType, _meta: {ui}};
const appMeta = {ui: {resourceUri: uri}, 'openai/outputTemplate': uri};
const readOnly = {readOnlyHint: true, destructiveHint: false, openWorldHint: false};
const tools = [{
  name: 'show_branchfold',
  description: 'Open Branchfold. With no arguments, show a sample tree. To display explicitly selected real Q&A, supply a conversationKey unique to the conversation, a title, and a turns array of user-approved question/answer pairs. Never invent turns or claim automatic history access.',
  inputSchema: {type:'object', properties:{
    conversationKey:{type:'string', minLength:1,maxLength:160},
    title:{type:'string',maxLength:160},
    turns:{type:'array',maxItems:250,items:{type:'object',required:['question'],properties:{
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
  ['list_branchfold_sessions','List recent local Codex sessions.',{type:'object',properties:{},additionalProperties:false}],
  ['read_branchfold_session','Read the selected local Codex session.',{type:'object',required:['id'],properties:{id:{type:'string'},since:{type:'string'}},additionalProperties:false}]
].map(([name,description,inputSchema])=>({name,description,inputSchema,annotations:readOnly,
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
const hash = value => createHash('sha256').update(value).digest('hex').slice(0,32);
const fail = message => ({isError:true,content:[{type:'text',text:message}]});
const ret = (value,message) => ({structuredContent:value,content:[{type:'text',text:message}]});

function show(args={}) {
  const sample = args.turns === undefined;
  if (!sample && (!args.conversationKey?.trim() || !Array.isArray(args.turns) || !args.turns.length || args.turns.length>250)) {
    return fail('Provide a conversation identifier and the real Q&A to display.');
  }
  const chat = sample ? 'sample' : hash(args.conversationKey.trim());
  const rows = sample ? example : args.turns;
  const nodes = {};
  const order = [];
  for (const row of rows) {
    if (typeof row?.question !== 'string' || !row.question.trim() || row.question.length > 40000 ||
        (row.answer !== undefined && (typeof row.answer !== 'string' || row.answer.length > 100000))) return fail('Invalid Q&A format.');
    const id = sample ? row.id : hash(row.id || row.question.trim());
    if (!Object.hasOwn(nodes,id)) order.push(id);
    nodes[id] = {id,keys:[],question:row.question,answer:row.answer ?? ''};
  }
  opened.add(chat);
  let layout = sample ? sampleLayout : null;
  let layoutRecovered = false;
  try {
    const stored=loadLayout(dataDirectory,chat);
    layout=stored.layout ?? layout;
    layoutRecovered=stored.recovered;
  } catch(error) {return fail(error.message);}
  return ret({
    chat,layout,layoutRecovered,label:sample ? 'Sample' : 'Manual input',
    data:{title:sample ? 'Conversation tree sample' : String(args.title || 'Conversation tree').slice(0,160),order,nodes}
  },sample ? 'Opened the Branchfold sample tree.' : 'Opened Branchfold with the supplied Q&A.');
}

function save({chat,layout}={}) {
  if (!opened.has(chat)) return fail('Open this conversation before saving its layout.');
  try {
    const saved=saveLayout(dataDirectory,chat,layout);
    return ret({saved:true,schemaVersion:saved.schemaVersion},'Layout saved.');
  } catch(error) {return fail(error.message);}
}

function handle({method,params}) {
  switch (method) {
    case 'initialize': return {
      protocolVersion:params?.protocolVersion ?? '2025-06-18',
      capabilities:{tools:{},resources:{}},serverInfo:{name:'branchfold',version:'0.7.2'}
    };
    case 'ping':return {};
    case 'tools/list':return {tools};
    case 'tools/call':
      if (params?.name==='show_branchfold' || params?.name==='show_atlas_tree') return show(params.arguments);
      if (params?.name==='save_branchfold_layout' || params?.name==='save_atlas_layout') return save(params.arguments);
      if (params?.name==='list_branchfold_sessions' || params?.name==='list_atlas_sessions') return ret({sessions:listSessions()},'Local conversations loaded.');
      if (params?.name==='read_branchfold_session' || params?.name==='read_atlas_session') {
        try {
          const {id,since}=params.arguments ?? {};
          const result=readSession(id,since);
          if (!result.unchanged) {
            opened.add(id);
    try {
      const stored=loadLayout(dataDirectory,id);
      result.layout=stored.layout;
      result.layoutRecovered=stored.recovered;
    } catch(error) {return fail(error.message);}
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
for await (const line of createInterface({input:process.stdin,crlfDelay:Infinity})) {
  let request;
  try {request=JSON.parse(line);} catch {continue;}
  if (!request || !Object.hasOwn(request,'id')) continue;
  let response;
  try {
    const result=handle(request);
    response=result===undefined ? {error:{code:-32601,message:'Unknown method or resource'}} : {result};
  } catch {response={error:{code:-32603,message:'Branchfold local operation failed'}};}
  process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:request.id,...response})+'\n');
}
