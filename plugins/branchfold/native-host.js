(() => {
  const listeners = new Set();
  const awaiters = new Map();
  const initial = new Map();
  let serial = 0;
  let current;
  let samplePayload;
  let picked = '';
  let autoPicked = false;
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
    samplePayload = JSON.parse(document.getElementById('atlas-bootstrap')?.textContent ?? 'null');
    applyResult(samplePayload);
  } catch { /* The tool result may arrive through the host instead. */ }
  const applyCompatibilityResult = () => {
    const out = window.openai?.toolOutput;
    const payload = out?.structuredContent ?? out;
    if (payload?.chat && payload.chat !== 'sample') {
      autoPicked = true;
      picked = '';
    }
    applyResult(out);
  };
  applyCompatibilityResult();
  window.addEventListener('openai:set_globals', event => {
    const out = event.detail?.globals?.toolOutput;
    const payload = out?.structuredContent ?? out;
    if (payload?.chat && payload.chat !== 'sample') {
      autoPicked = true;
      picked = '';
    }
    applyResult(out);
  });
  let bridged = false;
  let parentOrigin = '*';
  const send = message => parent.postMessage({jsonrpc:'2.0', ...message}, parentOrigin);
  function request(method, params, timeout = 6000) {
    const id = 'atlas-' + ++serial;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        awaiters.delete(id);
        reject(Error('The desktop host did not respond'));
      }, timeout);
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
      const payload = message.params?.structuredContent ?? message.params;
      if (payload?.chat && payload.chat !== 'sample') {
        autoPicked = true;
        picked = '';
        sessionSelect.value = '';
      }
      applyResult(message.params);
    }
  });
  const unused = {addListener() {}};
  globalThis.atlasHost = {
    native:true,
    exportMarkdown(filename, content) {
      return appCall('export_branchfold_markdown', {filename, content}, 120000);
    },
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
            const result = await appCall('save_branchfold_layout',{chat,layout});
            if (!result?.saved) throw Error('Could not save the Branchfold layout');
            initial.set(key,layout);
          }
        }
      }
    }
  };
  async function appCall(name, args, timeout = 6000) {
    const result = bridged ? await request('tools/call',{name,arguments:args},timeout)
      : await window.openai?.callTool?.(name,args);
    if (!result) throw Error('Disconnected · Click refresh to reconnect.');
    if (result?.isError) throw Error(result.content?.[0]?.text || 'Could not read local data');
    if (!result?.structuredContent) throw Error('No local data was returned');
    return result.structuredContent;
  }
  async function refresh(manual = false, reloadList = false) {
    if (inFlight) return;
    if (!picked && !manual) return;
    const target = picked;
    inFlight = true;
    refreshButton.disabled = true;
    if (manual) syncStatus.textContent = 'Refreshing…';
    try {
      if (!target || target === 'sample' || reloadList) {
        const {sessions,unavailable=[]} = await appCall('list_branchfold_sessions',{});
        const options = [
          new Option('Select a local conversation',''),
          ...sessions.map(entry => {
            const when = new Date(entry.mtime).toLocaleString([], {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
            return new Option([entry.platform,when,entry.project,entry.first].filter(Boolean).join(' · '),entry.id);
          })
        ];
        if (samplePayload?.chat === 'sample') options.push(new Option('Sample guide','sample'));
        sessionSelect.replaceChildren(...options);
        if(target && target !== 'sample' && !sessions.some(entry=>entry.id===target)) sessionSelect.add(new Option('Current conversation',target));
        sessionSelect.value = target;
        if(!target&&!autoPicked&&(!current||current.chat==='sample')&&sessions.length) {
          autoPicked = true;
          sessionSelect.value = sessions[0].id;
          sessionSelect.onchange();
          return;
        }
        syncStatus.textContent = unavailable.length ? 'Check local sources · '+unavailable.join(', ')
          : target === 'sample' ? 'Viewing sample guide · Select any local conversation above.'
          : sessions.length ? 'Select the local conversation that matches this chat.'
          : 'No local sessions found. Cloud-only conversations are not listed.';
      }
      if (target && target !== 'sample' && target === picked) {
        const payload = await appCall('read_branchfold_session',{id:target,since:manual ? undefined : knownRevision});
        if (picked !== target) return;
        knownRevision = payload.revision;
        if (!payload.unchanged && applyResult(payload)) {
          syncStatus.textContent = payload.snapshot ? payload.label+' · Local file only' : payload.data.order.length ? 'Synced · ' + new Date().toLocaleTimeString()
            : 'Connected · Waiting for the first local Q&A.';
        } else if (manual) {
          syncStatus.textContent = 'Local conversation checked.';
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
  refreshButton.onclick = () => bridged ? refresh(true,true) : connect();
  sessionSelect.onchange = () => {
    autoPicked = true;
    picked = sessionSelect.value;
    knownRevision = undefined;
    if (picked === 'sample' && samplePayload) {
      picked = '';
      applyResult(samplePayload);
      picked = 'sample';
      sessionSelect.value = 'sample';
      syncStatus.textContent = 'Viewing sample guide · Select any local conversation above.';
      return;
    }
    current = undefined;
    for (const notify of listeners) notify({'atlas:chat:reset': {}});
    if (picked) void refresh(true);
    else syncStatus.textContent = 'Select a conversation or refresh the list.';
  };
  setInterval(() => void refresh(),3000);

  async function connect() {
    refreshButton.disabled = true;
    syncStatus.textContent = 'Connecting to Branchfold…';
    try {
      await request('ui/initialize',{
        protocolVersion:'2026-01-26',appInfo:{name:'Branchfold',version:'0.9.0'},appCapabilities:{}
      });
      bridged = true;
      applyCompatibilityResult();
      send({method:'ui/notifications/initialized'});
      send({method:'ui/notifications/size-changed',params:{height:Math.max(420,document.documentElement.scrollHeight)}});
    } catch {
      if (!window.openai?.callTool) {
        syncStatus.textContent = 'Disconnected · Click refresh to reconnect.';
        refreshButton.disabled = false;
        return;
      }
    }
    await refresh(true,true);
  }
  void connect();
})();
