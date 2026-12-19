import {chatGPTInput} from './chatgpt.mjs';

export const platforms = new Map([
  ['chatgpt','ChatGPT'], ['gemini','Gemini'], ['gemini-cli','Gemini CLI'],
  ['antigravity','Antigravity'], ['deepseek','DeepSeek']
]);

function messagesToTurns(messages) {
  const turns=[];
  for(const row of messages) {
    if(!['user','assistant','model','gemini'].includes(row?.role)) continue;
    const text=typeof row.content==='string' ? row.content :
      Array.isArray(row.content) ? row.content.filter(p=>p && !p.thought && typeof p.text==='string').map(p=>p.text).join('\n') : '';
    if(!text.trim()) continue;
    if(row.role==='user') turns.push({id:row.id==null?undefined:String(row.id),question:text,answer:''});
    else if(turns.length) {
      const turn=turns.at(-1);
      turn.answer=turn.answer ? turn.answer+'\n'+text : text;
    }
  }
  return turns;
}

export function snapshotInput(source,input) {
  if(source==='chatgpt' && !input?.conversationKey) return chatGPTInput(input);
  if(!platforms.has(source)) throw Error('Unknown conversation source.');
  const key=input?.conversationKey ?? (source==='gemini-cli' ? input?.sessionId : undefined);
  if(typeof key!=='string'||!key.trim()||key.trim().length>160) throw Error('A stable conversationKey is required.');
  let turns=input.turns;
  if(!turns && Array.isArray(input.messages)) {
    turns=messagesToTurns(input.messages.map(m=>source==='gemini-cli'?{...m,role:m?.type}:m));
  }
  if(!Array.isArray(turns)||!turns.length) throw Error('No text turns found.');
  return {conversationKey:source+':'+key.trim(),title:String(input.title||turns[0]?.question||platforms.get(source)).slice(0,160),turns};
}

// Only read visible user and planner text. Ignore tools and unrelated events.
export function transcriptInput(text,key) {
  const messages=[];
  const lines=text.split(/\r?\n/);
  for(const [i,line] of lines.entries()) {
    if(!line.trim()) continue;
    let row;
    try {row=JSON.parse(line);} catch {
      if(i===lines.length-1) break; // writer may still be appending
      throw Error('Invalid Antigravity transcript.');
    }
    if(typeof row?.content!=='string') continue;
    if(row.type==='USER_INPUT') {
      const match=row.content.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/);
      const content=match?match[1].trim():row.content;
      messages.push({role:'user',content});
    } else if(row.type==='PLANNER_RESPONSE' && !row.tool_calls?.length) {
      messages.push({role:'assistant',content:row.content});
    }
  }
  return snapshotInput('antigravity',{conversationKey:key,messages});
}
