import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';

// Standalone mode never sends the private URL fragment to a remote host.
const bridge=`<script>
(() => {
  const token=location.hash.slice(1);
  window.addEventListener('message',async event=>{
    const msg=event.data;
    if(event.source!==window||event.origin!==location.origin||!msg?.id||!msg.method) return;
    event.stopImmediatePropagation();
    const response={jsonrpc:'2.0',id:msg.id};
    try {
      if(msg.method==='ui/initialize') response.result={};
      else if(msg.method==='tools/call') {
        const res=await fetch('/call',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(msg.params)});
        if(!res.ok) throw Error();
        response.result=await res.json();
      } else return;
    } catch { response.error={message:'Local connection unavailable. Reopen Branchfold.'}; }
    window.postMessage(response,location.origin);
  });
})();
</script>`;

export async function startLocal(handle) {
  const token=randomBytes(32).toString('hex');
  const html=readFileSync(new URL('./widget.html',import.meta.url),'utf8').replace('<!-- atlas-bootstrap -->',()=>bridge);
  const allowed=new Set(['list_branchfold_sessions','read_branchfold_session','save_branchfold_layout','export_branchfold_markdown']);
  let timer;
  const renew=()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>server.close(),30*60*1000).unref();
  };
  const server=createServer(async(req,res)=>{
    const deny=()=>{res.writeHead(403);res.end();};
    const host='127.0.0.1:'+server.address().port;
    if(req.headers.host!==host) return deny();
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    if(req.method==='GET'&&req.url==='/') {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
      return res.end(html);
    }
    if(req.url!=='/call'||req.method!=='POST'||req.headers.origin!=='http://'+host||
       req.headers.authorization!=='Bearer '+token) return deny();
    try {
      let body='';
      req.setEncoding('utf8');
      for await(const part of req) {
        body+=part;
        if(body.length>2_000_000) return deny();
      }
      const params=JSON.parse(body);
      if(!allowed.has(params?.name)) return deny();
      const result=await handle({method:'tools/call',params});
      renew();
      res.writeHead(200,{'Content-Type':'application/json'});
      res.end(JSON.stringify(result));
    } catch {deny();}
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  renew();
  server.once('close',()=>clearTimeout(timer));
  return {server,url:'http://127.0.0.1:'+server.address().port+'/#'+token};
}
