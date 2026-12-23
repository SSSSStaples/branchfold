import {readdirSync,lstatSync,readFileSync,openSync,readSync,closeSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,basename} from 'node:path';
import {createHash} from 'node:crypto';

const sessionRoot = join(process.env.CODEX_HOME || join(homedir(),'.codex'),'sessions');
const sessionIndex = join(process.env.CODEX_HOME || join(homedir(),'.codex'),'session_index.jsonl');
const hash = value => createHash('sha256').update(value).digest('hex').slice(0,32);
const entries = new Map();

function dates(path, pattern) {
  try {
    return readdirSync(path,{withFileTypes:true})
      .filter(e=>e.isDirectory() && pattern.test(e.name)).map(e=>e.name).sort().reverse();
  } catch (error) {
    if (error.code==='ENOENT') return [];
    throw error;
  }
}

function eachRecord(text) {
  return text.split(/\r?\n/).flatMap(line=>{
    try {return [JSON.parse(line)];} catch {return [];}
  });
}
function sessionTitles() {
  const titles=new Map();
  try {
    for(const record of eachRecord(readFileSync(sessionIndex,'utf8'))) {
      if(typeof record.id==='string'&&typeof record.thread_name==='string'&&record.thread_name.trim()) titles.set(record.id,record.thread_name.trim());
    }
  } catch(error) {if(error.code!=='ENOENT') throw error;}
  return titles;
}
const extractText = value => typeof value==='string' ? value.trim() : Array.isArray(value)
  ? value.filter(part=>part?.type==='input_text'||part?.type==='output_text'||part?.type==='text').map(part=>part.text).filter(Boolean).join('\n').trim()
  : '';
const synthetic = text => /^(<environment_context>|<user_instructions>|# AGENTS\.md instructions|<permissions instructions>|<skill>)/.test(text);

export function turnsFrom(text) {
  const rows=[];
  let turnId, current;
  let sequence=0;
  for (const {type,payload:p} of eachRecord(text)) {
    if (!p) continue;
    if (type==='event_msg' && (p.type==='task_started'||p.type==='turn_started')) {
      turnId=p.turn_id; current=undefined;
    }
    const question = type==='event_msg' && p.type==='user_message' ? extractText(p.message)
      : type==='response_item' && p.type==='message' && p.role==='user' ? extractText(p.content) : '';
    if (question && !synthetic(question)) {
      if (current?.question===question && current.origin!==type) continue;
      current={id:hash((turnId ?? 'record')+':'+sequence++),question,answer:'',origin:type};
      rows.push(current);
      continue;
    }
    if (!current) continue;
    if (type==='response_item' && p.type==='message' && p.role==='assistant' && !['commentary','analysis'].includes(p.phase)) {
      const answer=extractText(p.content);
      if (answer) current.answer=answer;
    }
    if (type==='event_msg' && p.type==='agent_message' && !['commentary','analysis'].includes(p.phase)) {
      const answer=extractText(p.message);
      if (answer) current.answer=answer;
    }
    if (type==='event_msg' && (p.type==='task_complete'||p.type==='turn_complete')) {
      const final=extractText(p.last_agent_message ?? p.last_assistant_message);
      if (final) current.answer=final;
    }
  }
  return rows.map(({origin,...row})=>row);
}

function preview(path,titles) {
  const fd=openSync(path,'r');
  try {
    const buffer=Buffer.allocUnsafe(48*1024);
    const n=readSync(fd,buffer,0,buffer.length,0);
    let text=buffer.subarray(0,n).toString('utf8');
    const extend=()=>{
      const rest=Buffer.allocUnsafe(208*1024);
      const count=readSync(fd,rest,0,rest.length,n);
      text=Buffer.concat([buffer,rest.subarray(0,count)]).toString('utf8');
    };
    const longMeta=n===buffer.length&&!text.includes('\n');
    if(longMeta) extend();
    const meta=eachRecord(text.split('\n',1)[0])[0]?.payload;
    if(meta?.source?.subagent?.other==='guardian') return null;
    const session=typeof meta?.id==='string' ? meta.id : basename(path).match(/-([\da-f-]{36})\.jsonl$/i)?.[1]??'';
    let first='';
    if(!titles.has(session)) {
      first=turnsFrom(text)[0]?.question;
      if(!first&&!longMeta&&n===buffer.length) {
        extend();
        first=turnsFrom(text)[0]?.question;
      }
    }
    return {
      session,
      project:typeof meta?.cwd==='string' ? basename(meta.cwd.replace(/\\/g,'/')) : '',
      first:first?.replace(/\s+/g,' ').slice(0,55) ?? ''
    };
  } finally {closeSync(fd);}
}

export function listSessions() {
  const candidates=[];
  for (const year of dates(sessionRoot,/^\d{4}$/)) {
    const yearPath=join(sessionRoot,year);
    for (const month of dates(yearPath,/^\d{2}$/)) {
      const monthPath=join(yearPath,month);
      for (const day of dates(monthPath,/^\d{2}$/)) {
        const folder=join(monthPath,day);
        for (const item of readdirSync(folder,{withFileTypes:true})) {
          if(!item.isFile() || !/^rollout-[\w.-]+\.jsonl$/.test(item.name))continue;
          const path=join(folder,item.name);
          const info=lstatSync(path,{throwIfNoEntry:false});
          if(info?.isFile()) candidates.push({id:hash(path),path,mtime:info.mtimeMs});
        }
      }
    }
  }
  const titles=sessionTitles();
  const inspected=candidates.sort((a,b)=>b.mtime-a.mtime).flatMap(item=>{
    try {
      const details=preview(item.path,titles);
      if(!details) return [];
      return [{...item,...details}];
    } catch {return [];}
  });
  const groups=new Map();
  for (const item of inspected) {
    const key=item.session||item.path;
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(item);
  }
  return [...groups.values()].map(files=>{
    files.sort((a,b)=>a.mtime-b.mtime);
    const canonical=files[0].id;
    const latest=files.at(-1);
    const session=files.find(file=>file.session)?.session||'';
    const title=titles.get(session)||'';
    const group={id:canonical,session,title,paths:files.map(file=>file.path),mtime:latest.mtime,
      project:files.find(file=>file.project)?.project||'',
      first:files.find(file=>file.first)?.first||''};
    if(!title&&!group.first) return null;
    entries.set(canonical,group);
    for(const file of files) entries.set(file.id,group);
    return {id:canonical,mtime:group.mtime,project:group.project,first:title||group.first};
  }).filter(Boolean).sort((a,b)=>b.mtime-a.mtime);
}

export function readSession(id, since) {
  if(!entries.has(id)&&/^[a-f0-9]{32}$/.test(id)) listSessions();
  const file=entries.get(id);
  if (!file) throw Error('No conversation selected. Refresh the local conversation list first.');
  const parts=file.paths.map(path=>({path,info:lstatSync(path)}));
  if (parts.some(({info})=>!info.isFile()) || parts.reduce((sum,{info})=>sum+info.size,0)>128*1024*1024) throw Error('Could not read this local conversation.');
  const revision=parts.map(({info})=>info.mtimeMs+':'+info.size).join('|');
  const title=sessionTitles().get(file.session)||file.title||'';
  const titledRevision=revision+'|'+title;
  if (since===titledRevision) return {unchanged:true,revision:titledRevision};
  const allRows=parts.flatMap(({path})=>turnsFrom(readFileSync(path,'utf8')));
  const trimmed=allRows.length>2000;
  const rows=trimmed?allRows.slice(-2000):allRows;
  const nodes=Object.fromEntries(rows.map(row=>[row.id,{...row,keys:[]}]));
  return {
    chat:id,label:trimmed?`Local Codex · Latest 2,000 of ${allRows.length} Q&A`:'Local Codex',revision:titledRevision,
    data:{title:title||allRows[0]?.question.replace(/\s+/g,' ').slice(0,80)||file.first||file.project||'Codex conversation',order:rows.map(row=>row.id),nodes}
  };
}
