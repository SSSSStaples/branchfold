import {readFileSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';

export const conversationId=key=>createHash('sha256').update(key).digest('hex').slice(0,32);

export function initialChain(order) {
  const edges=order.slice(1).map((id,i)=>[order[i],id]);
  const compact=order.length>12;
  return {
    nextIndex:order.length,autoChainVersion:1,seenIds:[...order],
    edges,autoEdges:edges.map(edge=>JSON.stringify(edge)),
    spots:Object.fromEntries(order.map((id,i)=>[id,{
      position:compact?[0,0]:[0,i*2.2],
      manual:false,hidden:false,temp:false
    }]))
  };
}


export function fileSource(path,source,platform,parse,show) {
  let cache;
  function load() {
    const info=lstatSync(path);
    if(!info.isFile()||info.size>64*1024*1024) throw Error('Invalid snapshot file.');
    const stamp=info.mtimeMs+':'+info.ctimeMs+':'+info.size;
    if(cache?.stamp===stamp) return cache;
    const args=parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
    if(cache&&args.conversationKey!==cache.args.conversationKey) throw Error('The selected conversation changed.');
    const revision=createHash('sha256').update(JSON.stringify(args)).digest('hex');
    cache={stamp,args,revision,chat:conversationId(args.conversationKey.trim()),mtime:info.mtimeMs};
    return cache;
  }
  return {
    platform,
    list() {
      const {chat,args,mtime}=load();
      return [{id:chat,first:args.title,mtime,source,platform,snapshot:true}];
    },
    read(id,since) {
      const {chat,args,revision}=load();
      if(id!==chat) throw Error('Select the imported conversation.');
      if(since===revision) return {unchanged:true,revision};
      const result=show(args);
      if(result.isError) throw Error(result.content[0].text);
      return {...result.structuredContent,source,revision,snapshot:true};
    }
  };
}
