import {listSessions,readSession} from './history.mjs';
import {platforms,snapshotInput,transcriptInput} from './adapters.mjs';
import {fileSource,conversationId} from './snapshot.mjs';
import {basename,dirname,extname,join} from 'node:path';
import {homedir} from 'node:os';
import {readdirSync,lstatSync} from 'node:fs';

export const codexSource={
  platform:'Codex',
  list:()=>listSessions().map(row=>({...row,source:'codex',platform:'Codex'})),
  read:readSession
};

// IDs stay opaque to the UI. Only enabled sources may resolve a session.
export function registry(sources) {
  let routes=new Map(),unavailable=[];
  function list() {
    const next=new Map(),sessions=[];
    unavailable=[];
    for(const source of sources) {
      let items;
      try {items=source.list();} catch {
        unavailable.push(source.platform);
        continue;
      }
      for(const item of items) {
        if(next.has(item.id)) throw Error('Duplicate conversation key. Select each conversation once.');
        next.set(item.id,source);
        sessions.push(item);
      }
    }
    routes=next;
    return sessions.sort((a,b)=>b.mtime-a.mtime);
  }
  function read(id,since) {
    if(!routes.has(id)) list();
    const source=routes.get(id);
    if(!source) throw Error('Select a conversation from the current list.');
    return source.read(id,since);
  }
  return {list,read,get unavailable(){return unavailable;}};
}

export function imported(source,path,show) {
  if(!platforms.has(source)||!path) throw Error('Expected --import SOURCE FILE.');
  const parse=source==='antigravity'&&extname(path)==='.jsonl' ?
    text=>transcriptInput(text,basename(path)==='transcript.jsonl'?
      basename(dirname(dirname(dirname(path)))):basename(path,'.jsonl')) :
    text=>snapshotInput(source,JSON.parse(text));
  return fileSource(path,source,platforms.get(source),parse,show);
}

export function antigravitySource(show,root=join(homedir(),'.gemini')) {
  let byId=new Map();
  return {
    platform:'Antigravity',
    list() {
      const rows=[],index=new Map();
      for(const app of ['antigravity','antigravity-cli','antigravity-ide']) {
        const brain=join(root,app,'brain');
        if(!lstatSync(brain,{throwIfNoEntry:false})?.isDirectory()) continue;
        for(const dir of readdirSync(brain,{withFileTypes:true})) {
          if(!dir.isDirectory()||!/^[\w-]+$/.test(dir.name)) continue;
          const folder=join(brain,dir.name);
          const logs=join(folder,'.system_generated','logs');
          const path=join(logs,'transcript.jsonl');
          try {
            if(!lstatSync(dirname(logs)).isDirectory()||!lstatSync(logs).isDirectory()) continue;
            const info=lstatSync(path);
            if(!info.isFile()||!info.size||info.size>64*1024*1024) continue;
            const id=conversationId('antigravity:'+dir.name);
            if(index.has(id)) continue;
            index.set(id,imported('antigravity',path,show));
            rows.push({id,source:'antigravity',platform:'Antigravity',project:app,
              first:dir.name.slice(0,12),mtime:info.mtimeMs,snapshot:false});
          } catch { /* Missing, incomplete or unsupported transcript. */ }
        }
      }
      byId=index;
      return rows;
    },
    read(id,since) {
      const file=byId.get(id);
      if(!file) throw Error('Refresh Antigravity sessions.');
      return {...file.read(id,since),snapshot:false,label:'Antigravity local log'};
    }
  };
}

export function configuredSources(argv,show) {
  const sources=[];
  for(let i=0;i<argv.length;i++) {
    switch(argv[i]) {
      case '--local': case '--open': break;
      case '--codex': sources.push(codexSource); break;
      case '--antigravity': sources.push(antigravitySource(show)); break;
      case '--chatgpt': sources.push(imported('chatgpt',argv[++i],show)); break;
      case '--import': sources.push(imported(argv[++i],argv[++i],show)); break;
      default: throw Error('Unknown Branchfold option.');
    }
  }
  return registry(sources.length?sources:[codexSource]);
}
