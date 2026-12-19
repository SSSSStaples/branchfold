// Input is a user-selected desktop read_thread result, not account credentials.
// Only paired message text is rendered. Tools, attachments and metadata stay out.
export function chatGPTInput(input) {
  const pages=Array.isArray(input)?input:[input];
  const thread=pages[0]?.thread;
  if(thread?.kind!=='chatgpt'||typeof thread.id!=='string'||!thread.id.trim())
    throw Error('Select a ChatGPT conversation.');
  const turns=[], seen=new Set();
  for(const page of pages) {
    if(page?.thread?.id!==thread.id||page.thread.kind!=='chatgpt'||!Array.isArray(page.turns))
      throw Error('Expected pages from one ChatGPT conversation.');
    if(page.page?.order!=='newest_first') throw Error('Expected newest-first desktop history.');
    for(const turn of page.turns) {
      if(typeof turn?.id!=='string'||!turn.id.trim()) throw Error('Missing turn ID.');
      if(seen.has(turn.id)) continue;
      seen.add(turn.id);
      const items=turn.items??[];
      const users=items.filter(item=>item.type==='userMessage');
      const answers=items.filter(item=>item.type==='agentMessage'&&
        (!item.phase||item.phase==='final_answer'));
      if(users.some(item=>item.truncated)||answers.some(item=>item.truncated)||turn.itemCursor)
        throw Error('Incomplete message. Load the full turn before importing.');
      const question=users.flatMap(item=>item.content??[])
        .filter(part=>part.type==='text'&&typeof part.text==='string').map(part=>part.text).join('\n');
      if(!question.trim()) continue;
      const answer=answers.map(item=>item.text).filter(text=>typeof text==='string').join('\n');
      turns.push({id:turn.id,question,answer});
    }
  }
  if(!turns.length||turns.length>250) throw Error('Select between 1 and 250 text turns.');
  const title=String(thread.title||'ChatGPT').slice(0,140);
  return {conversationKey:'chatgpt:'+thread.id,title:pages.at(-1).page?.hasMore?title+' (partial)':title,turns:turns.reverse()};
}

