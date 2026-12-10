(() => {
  const listeners = new Set();
  const awaiters = new Map();
  const initial = new Map();
  let serial = 0;
  let current;
  let picked = '';
  let knownRevision;
  let inFlight = false;
  const sessionSelect = document.getElementById('local-session');
  const refreshButton = document.getElementById('native-refresh');
  const syncStatus = document.getElementById('native-sync-status');
  function applyResult(result) {
    const payload = result?.structuredContent ?? result;
    if (!payload?.chat || !payload?.data || (picked && payload.chat !== picked)) return false;
    current = payload;
    if (payload.layout) initial.set('atlas:tree:' + payload.chat, payload.layout);
    for (const notify of listeners) notify({['atlas:chat:' + payload.chat]: {}});
    return true;
  }
  try {
    applyResult(JSON.parse(document.getElementById('atlas-bootstrap')?.textContent ?? 'null'));
  } catch { /* The tool result may arrive through the host instead. */ }
  const applyCompatibilityResult = () => applyResult(window.openai?.toolOutput);
  applyCompatibilityResult();
  window.addEventListener('openai:set_globals', event => {
    applyResult(event.detail?.globals?.toolOutput);
  });
  let bridged = false;
  let parentOrigin = '*';
  const send = message => parent.postMessage({jsonrpc:'2.0', ...message}, parentOrigin);
  function request(method, params) {
    const id = 'atlas-' + ++serial;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        awaiters.delete(id);
        reject(Error('桌面端未回应'));
      }, 6000);
      awaiters.set(id, message => {
        clearTimeout(timer);
        if (message.error) reject(Error(message.error.message));
        else resolve(message.result);
      });
      send({id, method, params});
    });
  }
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.jsonrpc !== '2.0') return;
    if (parentOrigin !== '*' && event.origin !== parentOrigin) return;
    const message = event.data;
    const resolve = awaiters.get(message.id);
    if (resolve) {
      awaiters.delete(message.id);
      if (event.origin && event.origin !== 'null') parentOrigin = event.origin;
      resolve(message);
    }
    if (message.method === 'ui/notifications/tool-result') {
      applyResult(message.params);
    }
  });
  const unused = {addListener() {}};
  globalThis.atlasHost = {
    native:true,
    tabs:{
      async query() {return current ? [{id:1,url:'https://chatgpt.com/c/' + current.chat,title:current.data.title}] : [];},
      async sendMessage() {return current ? {matched:current.data.order.length,label:current.label} : null;},
      onActivated:unused,onUpdated:unused
    },
    storage:{
      onChanged:{addListener(fn){listeners.add(fn);}},
      local:{
        async get(keys) {
          const cache = new Map(initial);
          if (current) cache.set('atlas:chat:' + current.chat, current.data);
          return Object.fromEntries([keys].flat().map(key => [key,cache.get(key)]));
        },
        async set(values) {
          for (const [key,layout] of Object.entries(values)) {
            if (!key.startsWith('atlas:tree:')) continue;
            const chat = key.slice('atlas:tree:'.length);
            if (!bridged) throw Error('界面尚未连接');
            const result = await request('tools/call',{name:'save_branchfold_layout',arguments:{chat,layout}});
            if (result?.isError || !result?.structuredContent?.saved) throw Error('星图保存失败');
            initial.set(key,layout);
          }
        }
      }
    }
  };
  async function appCall(name, args) {
    if (!bridged) throw Error('Codex 界面还未连接');
    const result = await request('tools/call',{name,arguments:args});
    if (result?.isError) throw Error(result.content?.[0]?.text || '读取失败');
    if (!result?.structuredContent) throw Error('没有收到本机数据');
    return result.structuredContent;
  }
  async function refresh(manual = false) {
    if (inFlight) return;
    if (!picked && !manual) return;
    const target = picked;
    inFlight = true;
    refreshButton.disabled = true;
    if (manual) syncStatus.textContent = '刷新中…';
    try {
      if (!target) {
        const {sessions} = await appCall('list_branchfold_sessions',{});
        sessionSelect.replaceChildren(new Option('选择要同步的本机会话',''),...sessions.map(entry => {
          const when = new Date(entry.mtime).toLocaleString([], {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
          return new Option([when,entry.project,entry.first].filter(Boolean).join(' · '),entry.id);
        }));
        syncStatus.textContent = sessions.length ? '请选择与你当前聊天匹配的本机会话。'
          : '未找到本机记录。只存在于云端的会话不会列在这里。';
      } else {
        const payload = await appCall('read_branchfold_session',{id:target,since:manual ? undefined : knownRevision});
        if (picked !== target) return;
        knownRevision = payload.revision;
        if (!payload.unchanged && applyResult(payload)) {
          syncStatus.textContent = payload.data.order.length ? '已同步 · ' + new Date().toLocaleTimeString()
            : '已连接，等待第一轮问答写入本机记录。';
        } else if (manual) {
          syncStatus.textContent = '已检查本机会话。';
        }
      }
    } catch (error) {
      if (picked === target) syncStatus.textContent = error.message;
    } finally {
      inFlight = false;
      refreshButton.disabled = false;
      if (picked !== target) void refresh(Boolean(picked));
    }
  }
  refreshButton.onclick = () => void refresh(true);
  sessionSelect.onchange = () => {
    picked = sessionSelect.value;
    knownRevision = undefined;
    current = undefined;
    for (const notify of listeners) notify({'atlas:chat:reset': {}});
    if (picked) void refresh(true);
    else syncStatus.textContent = '请选择本机会话，或点「刷新」更新列表。';
  };
  setInterval(() => void refresh(),3000);

  request('ui/initialize',{
    protocolVersion:'2026-01-26',appInfo:{name:'Branchfold',version:'0.7.2'},appCapabilities:{}
  }).then(() => {
    bridged = true;
    applyCompatibilityResult();
    send({method:'ui/notifications/initialized'});
    void refresh(true);
    send({method:'ui/notifications/size-changed',params:{height:Math.max(420,document.documentElement.scrollHeight)}});
  }).catch(() => {
    const status = document.getElementById('hint');
    if (status) status.textContent = 'Codex 界面未完成连接。';
  });
})();
