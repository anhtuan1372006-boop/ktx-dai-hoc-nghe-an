/* Shared SQL Server persistence. Static GitHub Pages continues to support demonstration mode. */
(function () {
  const configured = String(window.KTX_BACKEND_URL || '').replace(/\/$/, '');
  if (!configured) return;
  let base = configured === 'discover' ? '' : configured;
  const validBase = (value) => /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(value) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(value);
  const K = window.KTX;
  K.connected = true;
  let tokenKey = '';
  let token = '';
  let revision = 0, baseline = {}, ready = false, sending = false, requested = null, error = false;
  let notices = [];
  const uploads = new Set(), filesByRoute = new Map(), generatedIds = new Set(), idMap = new Map();
  let uploadFault = null, saveRoute = '';
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const clean = () => {
    const state = clone(K.db);
    delete state.session; delete state.adminPw; delete state.sessions; delete state.publicStats;
    (state.students || []).forEach(s => delete s.password);
    return state;
  };
  const setToken = (value) => {
    token = value;
    try { value ? sessionStorage.setItem(tokenKey, value) : sessionStorage.removeItem(tokenKey); } catch (e) { /* memory session */ }
  };
  const call = async (path, body, method) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(base + path, {
        method: method || (body ? 'POST' : 'GET'), signal: controller.signal, cache: 'no-store',
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('M\u00e1y ch\u1ee7 d\u1eef li\u1ec7u ch\u01b0a s\u1eb5n s\u00e0ng. Vui l\u00f2ng th\u1eed l\u1ea1i sau.');
      const result = await response.json();
      if (!response.ok) { const e = new Error(result.error || 'M\u00e1y ch\u1ee7 t\u1eeb ch\u1ed1i y\u00eau c\u1ea7u.'); e.status = response.status; throw e; }
      return result;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('M\u00e1y ch\u1ee7 ph\u1ea3n h\u1ed3i qu\u00e1 l\u00e2u. H\u00e3y ki\u1ec3m tra k\u1ebft n\u1ed1i tr\u01b0\u1edbc khi th\u1eed l\u1ea1i.');
      throw e;
    } finally { clearTimeout(timeout); }
  };
  const toast = App.toast;
  const status = (text, failed) => {
    let el = document.getElementById('sql-status');
    if (!el) { el = document.createElement('div'); el.id = 'sql-status'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = text; el.classList.toggle('failed', !!failed);
    el.hidden = !text;
  };
  const replace = (state) => {
    Object.keys(K.db).forEach(k => delete K.db[k]); Object.assign(K.db, state);
    baseline = clean();
  };
  const reload = async () => {
    let result;
    try { result = await call('/api/state'); }
    catch (e) {
      if (e.status !== 401) throw e;
      setToken(''); result = await call('/api/state');
    }
    revision = result.revision; replace(result.state);
  };
  const uniqueIds = () => {
    for (const key of ['applications','repairs','feedback','transfers','absences','checkouts','visitors','lateReturns','vehicles','certs']) {
      const known = new Set((baseline[key] || []).map(x => x.id));
      for (const row of K.db[key] || []) {
        if (!row.id || known.has(row.id) || generatedIds.has(row.id)) continue;
        const original = row.id;
        row.id += '-' + crypto.randomUUID().replaceAll('-', '').slice(0,12).toUpperCase();
        generatedIds.add(row.id); idMap.set(original, row.id);
      }
    }
    const visited = new WeakSet();
    const fix = (value) => {
      if (typeof value === 'string') return idMap.get(value) || value;
      if (Array.isArray(value)) return value.map(fix);
      if (value && Object.getPrototypeOf(value) === Object.prototype && !visited.has(value)) {
        visited.add(value); for (const k of Object.keys(value)) value[k] = fix(value[k]);
      }
      return value;
    };
    fix(K.db); fix(App.st);
  };
  const go = App.go;
  App.go = (route, options) => {
    if(K.db.session?.mustChangePassword && route !== 'dang-nhap') route='doi-mat-khau';
    for (const [oldId,newId] of idMap) if (typeof route === 'string' && route.endsWith('-' + oldId)) route = route.slice(0,-oldId.length) + newId;
    return go(route, options);
  };
  const uploadFile = async (file, route) => {
    if (file.size > 5 * 1024 * 1024) throw new Error('M\u1ed7i t\u1ec7p h\u1ed3 s\u01a1 kh\u00f4ng \u0111\u01b0\u1ee3c qu\u00e1 5 MB.');
    const form = new FormData(); form.append('file', file);
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(),60000);
    try {
      const response = await fetch(base + '/api/files', {method:'POST',headers:{Authorization:'Bearer '+token},body:form,signal:controller.signal});
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Ch\u01b0a k\u1ebft n\u1ed1i \u0111\u01b0\u1ee3c m\u00e1y ch\u1ee7 l\u01b0u t\u1ec7p.');
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'T\u1ec7p h\u1ed3 s\u01a1 ch\u01b0a \u0111\u01b0\u1ee3c t\u1ea3i l\u00ean.');
      const bucket = filesByRoute.get(route) || []; bucket.push(result); filesByRoute.set(route,bucket);
      return result;
    } finally { clearTimeout(timeout); }
  };
  document.addEventListener('change', event => {
    const input = event.target;
    if (!ready || !K.db.session || input.tagName !== 'INPUT' || input.type !== 'file' || !input.files.length) return;
    uploadFault = null;
    for (const file of input.files) {
      if (/\.(csv|xlsx?)$/i.test(file.name)) continue;
      let pending;
      pending = uploadFile(file,App.route).catch(e => {
        uploadFault = e; status(e.message,true); toast(e.message,'err');
      }).finally(() => uploads.delete(pending));
      uploads.add(pending);
    }
  },true);
  const attachUploads = (snapshot, route) => {
    const files = filesByRoute.get(route) || [];
    if (!files.length) return;
    const section = /thanh-toan/.test(route) ? 'invoices' : /gia-han|dang-ky-luu-tru/.test(route) ? 'applications' : /chuyen-phong/.test(route) ? 'transfers' :
      /tam-vang/.test(route) ? 'absences' : /tra-phong/.test(route) ? 'checkouts' : /sua-chua|yeu-cau/.test(route) ? 'repairs' :
      /giai-trinh/.test(route) ? 'violations' : '';
    if (section) {
      const prior = new Map((baseline[section] || []).map(x => [x.id,JSON.stringify(x)]));
      for (const row of snapshot[section] || []) {
        if (prior.get(row.id) === JSON.stringify(row)) continue;
        row.attachments = [...new Map([...(row.attachments || []),...files].map(x => [x.id,x])).values()];
        const live = (K.db[section] || []).find(x => x.id === row.id);
        if (live) live.attachments = clone(row.attachments);
      }
    }
  };
  const drain = async () => {
    if (sending || !requested || error) return;
    sending = true;
    while (uploads.size) await Promise.all([...uploads]);
    if (uploadFault) {
      sending = false; requested = null; notices = [];
      status('T\u1ec7p h\u1ed3 s\u01a1 ch\u01b0a t\u1ea3i l\u00ean th\u00e0nh c\u00f4ng. H\u00e3y ch\u1ecdn l\u1ea1i t\u1ec7p tr\u01b0\u1edbc khi g\u1eedi.',true);
      return;
    }
    while (requested && !error) {
      const snapshot = requested; requested = null;
      attachUploads(snapshot,saveRoute);
      const changes = {};
      for (const [key, value] of Object.entries(snapshot)) {
        if (JSON.stringify(value) !== JSON.stringify(baseline[key])) changes[key] = value;
      }
      if (!Object.keys(changes).length) continue;
      status('\u0110ang l\u01b0u d\u1eef li\u1ec7u v\u00e0o SQL Server\u2026');
      try {
        const expected = Object.fromEntries(Object.keys(changes).filter(k => k in baseline).map(k => [k, baseline[k]]));
        const result = await call('/api/state', { revision, changes, expected }, 'PATCH');
        revision = result.revision; baseline = snapshot;
      } catch (e) {
        error = true; requested = null; notices = [];
        // The server might have committed before a network response was lost. Re-read, never replay blindly.
        try { await reload(); App.refresh(); } catch (ignored) { /* keep error visible */ }
        status(e.message + ' Thao t\u00e1c ch\u01b0a \u0111\u01b0\u1ee3c x\u00e1c nh\u1eadn l\u01b0u; h\u00e3y t\u1ea3i l\u1ea1i trang tr\u01b0\u1edbc khi s\u1eeda ti\u1ebfp.', true);
        toast(e.message, 'err');
      }
    }
    sending = false;
    if (!error) {
      status('');
      for (const args of notices) toast(...args);
      notices = [];
    }
  };
  K.save = () => {
    if (!ready) return;
    if (error) { toast('H\u00e3y t\u1ea3i l\u1ea1i trang \u0111\u1ec3 \u0111\u1ed3ng b\u1ed9 d\u1eef li\u1ec7u SQL Server tr\u01b0\u1edbc khi s\u1eeda ti\u1ebfp.', 'err'); return; }
    uniqueIds(); saveRoute = App.route;
    requested = clean(); drain();
  };
  K.reset = () => { toast('Ch\u1ebf \u0111\u1ed9 SQL kh\u00f4ng cho kh\u00f4i ph\u1ee5c d\u1eef li\u1ec7u m\u1eabu t\u1eeb tr\u00ecnh duy\u1ec7t.', 'err'); };
  // Existing screens report success immediately after K.save(); defer those notices until SQL confirms.
  App.toast = (...args) => {
    if (error && args[1] !== 'err') return;
    if ((sending || requested) && args[1] !== 'err') { notices.push(args); return; }
    toast(...args);
  };
  K.login = async (role, id, password) => {
    const result = await call('/api/auth/login', { role, id, password });
    setToken(result.token); await reload();
  };
  K.register = async (record) => {
    const result = await call('/api/auth/register', record);
    setToken(result.token); await reload();
  };
  K.changePassword = async (old, value) => {
    const result = await call('/api/auth/password', { old, new: value });
    setToken(result.token);
    await reload();
  };
  K.sendContact = (record) => call('/api/contact', record);
  K.refreshShared = async (guard=()=>true) => {
    if(sending||requested||uploads.size||error||document.hidden) return false;
    const beforeToken=token,beforeRoute=App.route;
    const result=await call('/api/state');
    if(token!==beforeToken||App.route!==beforeRoute||!guard()||sending||requested) return false;
    if(result.revision===revision) return false;
    revision=result.revision;replace(result.state);return true;
  };
  K.openSharedChat = () => {
    const sid=K.db.session.id;
    App.modal({title:'Trao \u0111\u1ed5i v\u1edbi Ban qu\u1ea3n l\u00fd',body:'<div id="shared-chat" style="height:320px;overflow:auto;display:grid;align-content:start;gap:10px"></div><form id="shared-chat-form" class="row" style="margin-top:16px"><input id="shared-chat-text" class="input" placeholder="Nh\u1eadp tin nh\u1eafn\u2026" aria-label="Tin nh\u1eafn g\u1eedi Ban qu\u1ea3n l\u00fd"><button class="btn btn-red">G\u1eedi</button></form>',onMount:modal=>{
      const render=()=>{const box=modal.querySelector('#shared-chat');box.innerHTML=(K.db.chats[sid]||[]).map(m=>'<div style="padding:12px;border-radius:12px;white-space:pre-wrap;max-width:90%;justify-self:'+(m.me?'end':'start')+';background:'+(m.me?'var(--blue-50)':'var(--gray-50)')+'"><b>'+(m.me?'B\u1ea1n':'Ban qu\u1ea3n l\u00fd')+'</b><p>'+App.esc(m.t)+'</p><small class="muted">'+App.esc(m.d||'')+'</small></div>').join('')||'<p class="muted">Ch\u01b0a c\u00f3 tin nh\u1eafn. N\u1ed9i dung g\u1eedi s\u1ebd \u0111\u1ebfn t\u00e0i kho\u1ea3n qu\u1ea3n l\u00fd.</p>';box.scrollTop=box.scrollHeight;};render();
      modal.querySelector('#shared-chat-form').onsubmit=event=>{event.preventDefault();const input=modal.querySelector('#shared-chat-text'),text=input.value.trim();if(!text)return;(K.db.chats[sid] ||= []).push({me:true,t:text,d:K.now()});input.value='';K.save();render();};
      const poll=async()=>{if(!modal.isConnected)return;try{const guard=()=>modal.isConnected&&!modal.querySelector('#shared-chat-text').value;if(guard()&&await K.refreshShared(guard))render();}catch(e){toast(e.message,'err');}if(modal.isConnected)setTimeout(poll,10000);};setTimeout(poll,10000);
    }});
  };
  App.pages['ql-tin-nhan']={
    role:'admin',title:'Tin nh\u1eafn sinh vi\u00ean',
    render:()=>{
      const st=App.state('sql-chat',{sid:null}),ids=Object.keys(K.db.chats||{});if(!ids.includes(st.sid))st.sid=ids[0]||null;
      return App.shell({role:'admin',active:'ql-tin-nhan'},'<div class="phead"><h1>Tin nh\u1eafn sinh vi\u00ean</h1><p>Trao \u0111\u1ed5i \u0111\u01b0\u1ee3c l\u01b0u trong c\u01a1 s\u1edf d\u1eef li\u1ec7u chung.</p></div><div class="grid resp-1" style="grid-template-columns:minmax(220px,1fr) minmax(0,2fr);align-items:start"><div class="card pad">'+ids.map(id=>'<button class="btn btn-block '+(id===st.sid?'btn-soft':'btn-outline')+'" style="margin-bottom:8px;white-space:normal;text-align:left" data-chat-student="'+App.esc(id)+'">'+App.esc(K.student(id)?.name||id)+' \u00b7 '+App.esc(id)+'</button>').join('')+'</div><div class="card pad">'+(st.sid?'<h2>'+App.esc(K.student(st.sid)?.name||st.sid)+'</h2><div style="max-height:420px;overflow:auto;padding:16px 0;display:grid;gap:12px">'+(K.db.chats[st.sid]||[]).map(m=>'<div style="padding:12px;border-radius:12px;background:'+(m.me?'var(--gray-50)':'var(--blue-50)')+'"><b>'+(m.me?'Sinh vi\u00ean':'Ban qu\u1ea3n l\u00fd')+'</b><p style="white-space:pre-wrap">'+App.esc(m.t)+'</p><small class="muted">'+App.esc(m.d||'')+'</small></div>').join('')+'</div><form id="sql-chat-reply"><label for="sql-chat-message">Ph\u1ea3n h\u1ed3i sinh vi\u00ean</label><textarea class="textarea" id="sql-chat-message" required maxlength="4000"></textarea><button class="btn btn-red" style="margin-top:12px">G\u1eedi ph\u1ea3n h\u1ed3i</button></form>':'<p>Ch\u01b0a c\u00f3 cu\u1ed9c tr\u00f2 chuy\u1ec7n.</p>')+'</div></div>');
    },
    mount:root=>{
      const st=App.state('sql-chat',{sid:null});root.querySelectorAll('[data-chat-student]').forEach(b=>b.onclick=()=>{st.sid=b.dataset.chatStudent;App.refresh();});
      const form=root.querySelector('#sql-chat-reply');if(form)form.onsubmit=event=>{event.preventDefault();const text=root.querySelector('#sql-chat-message').value.trim();if(!text)return;K.db.chats[st.sid].push({me:false,t:text,d:K.now()});K.save();App.refresh();};
      const timer=setInterval(async()=>{const guard=()=>App.route==='ql-tin-nhan'&&!root.querySelector('#sql-chat-message')?.value;if(!guard())return;try{if(await K.refreshShared(guard))App.refresh();}catch(e){toast(e.message,'err');}},10000);App.cleanup=()=>clearInterval(timer);
    },
  };
  App.QL_NAV.push(['ql-tin-nhan','Tin nh\u1eafn sinh vi\u00ean','messages-square']);
  const filePage = (role, route) => ({
    role, title:'T\u1ec7p h\u1ed3 s\u01a1',
    render: () => {
      const st = App.state('sql-files-' + role,{files:null});
      return App.shell({role,active:route}, '<div class="phead"><h1>T\u1ec7p h\u1ed3 s\u01a1</h1><p>T\u1ec7p PDF v\u00e0 h\u00ecnh \u1ea3nh \u0111\u00e3 l\u01b0u trong c\u01a1 s\u1edf d\u1eef li\u1ec7u d\u00f9ng chung.</p></div>' +
        '<div class="card pad"><div class="row" style="justify-content:space-between;gap:16px;flex-wrap:wrap"><label class="btn btn-red">T\u1ea3i t\u1ec7p h\u1ed3 s\u01a1<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" multiple hidden id="sql-file-up"></label><button class="btn btn-outline" id="sql-file-refresh">L\u00e0m m\u1edbi danh s\u00e1ch</button></div>' +
        (st.files === null ? '<p style="padding:24px">\u0110ang t\u1ea3i danh s\u00e1ch t\u1ec7p\u2026</p>' :
        '<div class="tbl-wrap" style="margin-top:20px"><table class="tbl"><thead><tr><th>T\u00ean t\u1ec7p</th>' + (role==='admin'?'<th>T\u00e0i kho\u1ea3n t\u1ea3i l\u00ean</th>':'') + '<th>Dung l\u01b0\u1ee3ng</th><th></th></tr></thead><tbody>' +
        st.files.map(f=>'<tr><td>'+App.esc(f.name)+'</td>'+(role==='admin'?'<td>'+App.esc(f.owner)+'</td>':'')+'<td>'+Math.ceil(f.size/1024)+' KB</td><td><button class="btn btn-sm btn-outline" data-sql-file="'+App.esc(f.id)+'">T\u1ea3i xu\u1ed1ng</button></td></tr>').join('') +
        '</tbody></table>'+(st.files.length?'':'<p class="muted" style="padding:24px">Ch\u01b0a c\u00f3 t\u1ec7p h\u1ed3 s\u01a1 \u0111\u00e3 t\u1ea3i l\u00ean.</p>')+'</div>')+'</div>');
    },
    mount: root => {
      const st=App.state('sql-files-'+role,{files:null});
      const refresh = async () => { try { st.files=(await call('/api/files')).files; if(App.route===route) App.refresh(); } catch(e){ status(e.message,true); } };
      if(st.files===null) refresh();
      root.querySelector('#sql-file-refresh').onclick=refresh;
      root.querySelector('#sql-file-up').onchange=async()=>{ while(uploads.size) await Promise.all([...uploads]); if(!uploadFault){await refresh();toast('\u0110\u00e3 t\u1ea3i t\u1ec7p v\u00e0o c\u01a1 s\u1edf d\u1eef li\u1ec7u.');} };
      root.querySelectorAll('[data-sql-file]').forEach(button=>button.onclick=async()=>{
        try {
          const f=st.files.find(x=>x.id===button.dataset.sqlFile);
          const response=await fetch(base+'/api/files/'+encodeURIComponent(f.id),{headers:{Authorization:'Bearer '+token}});
          if(!response.ok) throw new Error('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c t\u1ec7p ho\u1eb7c kh\u00f4ng c\u00f3 quy\u1ec1n truy c\u1eadp.');
          const url=URL.createObjectURL(await response.blob()),a=document.createElement('a');a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
        } catch(e){toast(e.message,'err');}
      });
    },
  });
  App.pages['sv-tep']=filePage('student','sv-tep');
  App.pages['ql-tep']=filePage('admin','ql-tep');
  App.SV_NAV.push(['sv-tep','T\u1ec7p h\u1ed3 s\u01a1','folder-open']);
  App.QL_NAV.push(['ql-tep','T\u1ec7p h\u1ed3 s\u01a1','folder-open']);
  App.pages['doi-mat-khau']={
    role:'student',title:'\u0110\u1ed5i m\u1eadt kh\u1ea9u t\u1ea1m',
    render:()=>'<main style="max-width:560px;margin:8vh auto;padding:24px"><form class="card pad" id="force-password"><h1 style="font-size:28px">\u0110\u1ed5i m\u1eadt kh\u1ea9u t\u1ea1m</h1><p style="margin:14px 0">T\u1ea1o m\u1eadt kh\u1ea9u ri\u00eang tr\u01b0\u1edbc khi s\u1eed d\u1ee5ng t\u00e0i kho\u1ea3n \u0111\u01b0\u1ee3c Ban qu\u1ea3n l\u00fd c\u1ea5p l\u1ea1i.</p><div class="field"><label for="force-old">M\u1eadt kh\u1ea9u t\u1ea1m \u0111\u00e3 \u0111\u01b0\u1ee3c c\u1ea5p</label><input class="input" type="password" autocomplete="current-password" id="force-old" required></div><div class="field"><label for="force-new">M\u1eadt kh\u1ea9u m\u1edbi (t\u1ed1i thi\u1ec3u 12 k\u00fd t\u1ef1)</label><input class="input" type="password" autocomplete="new-password" id="force-new" minlength="12" required></div><div class="field"><label for="force-confirm">Nh\u1eadp l\u1ea1i m\u1eadt kh\u1ea9u m\u1edbi</label><input class="input" type="password" autocomplete="new-password" id="force-confirm" required></div><p class="err" id="force-error" hidden></p><button class="btn btn-red btn-block" style="margin-top:18px">L\u01b0u m\u1eadt kh\u1ea9u m\u1edbi</button></form></main>',
    mount:root=>root.querySelector('#force-password').onsubmit=async event=>{
      event.preventDefault();const old=root.querySelector('#force-old').value,value=root.querySelector('#force-new').value;
      const err=root.querySelector('#force-error');
      if(value!==root.querySelector('#force-confirm').value){err.textContent='M\u1eadt kh\u1ea9u x\u00e1c nh\u1eadn kh\u00f4ng kh\u1edbp.';err.hidden=false;return;}
      try{await K.changePassword(old,value);toast('\u0110\u00e3 c\u1eadp nh\u1eadt m\u1eadt kh\u1ea9u ri\u00eang.');App.go('sv-tong-quan');}
      catch(e){err.textContent=e.message;err.hidden=false;}
    },
  };
  const render=App.render;
  App.render=route=>render(K.db.session?.mustChangePassword && route!=='dang-nhap'?'doi-mat-khau':route);
  App.pages['ql-tai-khoan']={
    role:'admin',title:'T\u00e0i kho\u1ea3n sinh vi\u00ean',
    render:()=>{
      const st=App.state('sql-accounts',{accounts:null,q:''});const accounts=new Map((st.accounts||[]).map(x=>[x.student,x]));
      const list=K.db.students.filter(s=>!s.historicalPlaceholder&&(!st.q||(s.id+' '+s.name).toLowerCase().includes(st.q.toLowerCase())));
      return App.shell({role:'admin',active:'ql-tai-khoan'},'<div class="phead"><h1>T\u00e0i kho\u1ea3n sinh vi\u00ean</h1><p>C\u1ea5p t\u00e0i kho\u1ea3n cho h\u1ed3 s\u01a1 c\u00f3 s\u1eb5n ho\u1eb7c c\u1ea5p l\u1ea1i m\u1eadt kh\u1ea9u sau khi \u0111\u1ed1i chi\u1ebfu danh t\u00ednh.</p></div><div class="card pad"><div class="row"><input id="sql-account-q" class="input" placeholder="M\u00e3 sinh vi\u00ean ho\u1eb7c h\u1ecd t\u00ean" value="'+App.esc(st.q)+'"><button class="btn btn-outline" id="sql-account-search">T\u00ecm ki\u1ebfm</button></div><div class="tbl-wrap" style="margin-top:20px"><table class="tbl"><thead><tr><th>M\u00e3 SV</th><th>H\u1ecd t\u00ean</th><th>Tr\u1ea1ng th\u00e1i t\u00e0i kho\u1ea3n</th><th></th></tr></thead><tbody>'+list.slice(0,100).map(s=>'<tr><td>'+App.esc(s.id)+'</td><td>'+App.esc(s.name)+'</td><td>'+(accounts.has(s.id)?(accounts.get(s.id).mustChangePassword?'Ch\u1edd \u0111\u1ed5i m\u1eadt kh\u1ea9u t\u1ea1m':'\u0110\u00e3 c\u1ea5p t\u00e0i kho\u1ea3n'):'Ch\u01b0a c\u1ea5p t\u00e0i kho\u1ea3n')+'</td><td><button class="btn btn-sm btn-outline" data-sql-account="'+App.esc(s.id)+'">'+(accounts.has(s.id)?'C\u1ea5p l\u1ea1i m\u1eadt kh\u1ea9u':'C\u1ea5p t\u00e0i kho\u1ea3n')+'</button></td></tr>').join('')+'</tbody></table></div><p class="muted small" style="margin-top:12px">Hi\u1ec3n th\u1ecb t\u1ed1i \u0111a 100 h\u1ed3 s\u01a1. D\u00f9ng \u00f4 t\u00ecm ki\u1ebfm \u0111\u1ec3 ch\u1ecdn sinh vi\u00ean c\u1ea7n x\u1eed l\u00fd.</p></div>');
    },
    mount:root=>{
      const st=App.state('sql-accounts',{accounts:null,q:''});
      if(st.accounts===null) call('/api/admin/accounts').then(x=>{st.accounts=x.accounts;if(App.route==='ql-tai-khoan')App.refresh();}).catch(e=>toast(e.message,'err'));
      root.querySelector('#sql-account-search').onclick=()=>{st.q=root.querySelector('#sql-account-q').value.trim();App.refresh();};
      root.querySelectorAll('[data-sql-account]').forEach(button=>button.onclick=()=>{
        const sid=button.dataset.sqlAccount,student=K.student(sid);
        App.modal({title:'C\u1ea5p t\u00e0i kho\u1ea3n '+sid,body:'<p>Ch\u1ec9 c\u1ea5p l\u1ea1i quy\u1ec1n truy c\u1eadp sau khi \u0111\u1ed1i chi\u1ebfu sinh vi\u00ean v\u1edbi h\u1ed3 s\u01a1 c\u1ee7a tr\u01b0\u1eddng.</p><label class="check" style="margin-top:18px"><input type="checkbox" id="sql-identity-check">T\u00f4i \u0111\u00e3 \u0111\u1ed1i chi\u1ebfu danh t\u00ednh c\u1ee7a '+App.esc(student.name)+'</label><p class="err" id="sql-provision-error" hidden></p>',foot:'<button class="btn btn-outline" data-x>H\u1ee7y</button><button class="btn btn-red" id="sql-provision">C\u1ea5p m\u1eadt kh\u1ea9u t\u1ea1m</button>',onMount:(modal,close)=>{
          modal.querySelector('#sql-provision').onclick=async event=>{
            const errorEl=modal.querySelector('#sql-provision-error');
            if(!modal.querySelector('#sql-identity-check').checked){errorEl.textContent='C\u1ea7n ho\u00e0n t\u1ea5t \u0111\u1ed1i chi\u1ebfu danh t\u00ednh tr\u01b0\u1edbc.';errorEl.hidden=false;return;}
            event.target.disabled=true;
            try{
              const result=await call('/api/admin/accounts/'+encodeURIComponent(sid),{identityChecked:true});close();st.accounts=null;App.refresh();
              App.modal({title:'M\u1eadt kh\u1ea9u t\u1ea1m \u0111\u00e3 c\u1ea5p',body:'<p>T\u00e0i kho\u1ea3n: <b>'+App.esc(result.username)+'</b></p><p style="margin-top:12px">M\u1eadt kh\u1ea9u t\u1ea1m (ch\u1ec9 hi\u1ec3n th\u1ecb l\u1ea7n n\u00e0y):</p><code style="display:block;padding:16px;background:var(--blue-50);font-size:18px;overflow-wrap:anywhere">'+App.esc(result.temporaryPassword)+'</code><p style="margin-top:12px">Chuy\u1ec3n ri\u00eang cho \u0111\u00fang sinh vi\u00ean. C\u00e1c phi\u00ean \u0111\u0103ng nh\u1eadp c\u0169 \u0111\u00e3 b\u1ecb thu h\u1ed3i; sinh vi\u00ean ph\u1ea3i \u0111\u1ed5i m\u1eadt kh\u1ea9u khi \u0111\u0103ng nh\u1eadp.</p>',foot:'<button class="btn btn-red" data-x>\u0110\u00f3ng</button>'});
            }catch(e){event.target.disabled=false;errorEl.textContent=e.message;errorEl.hidden=false;}
          };
        }});
      });
    },
  };
  App.QL_NAV.push(['ql-tai-khoan','T\u00e0i kho\u1ea3n sinh vi\u00ean','key-round']);
  App.logout = async () => {
    if (sending || requested) return toast('Vui l\u00f2ng ch\u1edd d\u1eef li\u1ec7u l\u01b0u xong.', 'err');
    try { await call('/api/auth/logout', {}); } catch (e) { /* local sign-out still clears access */ }
    setToken(''); await reload(); App.st = {}; App.go('dang-nhap'); toast('\u0110\u00e3 \u0111\u0103ng xu\u1ea5t');
  };
  const boot = App.boot;
  App.boot = async () => {
    status('\u0110ang k\u1ebft n\u1ed1i d\u1eef li\u1ec7u SQL Server\u2026');
    try {
      if (!base) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetch('api-endpoint.json?t=' + Date.now(), {cache:'no-store',signal:controller.signal});
          if (!response.ok) throw new Error('Ch\u01b0a t\u00ecm th\u1ea5y \u0111\u1ecba ch\u1ec9 m\u00e1y ch\u1ee7 d\u1eef li\u1ec7u.');
          const info = await response.json(); base = String(info.apiUrl || '').replace(/\/$/, '');
        } finally { clearTimeout(timer); }
      }
      if (!validBase(base)) throw new Error('M\u00e1y ch\u1ee7 d\u1eef li\u1ec7u ch\u01b0a \u0111\u01b0\u1ee3c b\u1eadt ho\u1eb7c ch\u01b0a c\u00f3 \u0111\u1ecba ch\u1ec9 HTTPS h\u1ee3p l\u1ec7.');
      tokenKey = 'ktx-api-token:' + base;
      try { token = sessionStorage.getItem(tokenKey) || ''; } catch (e) { /* memory session */ }
      await reload(); ready = true; boot(); status('');
    } catch (e) {
      // Never display demo records or silently revert to localStorage when SQL is unavailable.
      const root = document.getElementById('app'); root.textContent = '';
      const panel = document.createElement('div'); panel.style.cssText = 'max-width:620px;margin:12vh auto;padding:28px;font:18px/1.6 sans-serif';
      const title = document.createElement('h1'); title.textContent = 'Ch\u01b0a k\u1ebft n\u1ed1i \u0111\u01b0\u1ee3c m\u00e1y ch\u1ee7 d\u1eef li\u1ec7u';
      const message = document.createElement('p'); message.textContent = 'Ki\u1ec3m tra m\u00e1y ch\u1ea1y API v\u00e0 SQL Server, sau \u0111\u00f3 t\u1ea3i l\u1ea1i trang. ' + e.message;
      const retry = document.createElement('button'); retry.className = 'btn btn-red'; retry.textContent = 'K\u1ebft n\u1ed1i l\u1ea1i'; retry.onclick = () => location.reload();
      panel.append(title, message, retry); root.appendChild(panel); status('Kh\u00f4ng c\u00f3 k\u1ebft n\u1ed1i SQL Server', true);
    }
  };
  addEventListener('beforeunload', (event) => {
    if (sending || requested) { event.preventDefault(); event.returnValue = ''; }
  });
  // Replace the prototype's unauthenticated password recovery with a clear real-data flow.
  App.pages['quen-mat-khau'] = {
    title: 'H\u1ed7 tr\u1ee3 t\u00e0i kho\u1ea3n', render: () => App.pubHeader() + '<main class="hs" style="min-height:60vh;padding:64px 24px"><h1>H\u1ed7 tr\u1ee3 kh\u00f4i ph\u1ee5c t\u00e0i kho\u1ea3n</h1><p>Li\u00ean h\u1ec7 Ban qu\u1ea3n l\u00fd \u0111\u1ec3 x\u00e1c minh danh t\u00ednh v\u00e0 c\u1ea5p l\u1ea1i quy\u1ec1n truy c\u1eadp. H\u1ec7 th\u1ed1ng d\u1eef li\u1ec7u chung kh\u00f4ng d\u00f9ng m\u00e3 kh\u00f4i ph\u1ee5c m\u00f4 ph\u1ecfng.</p><a class="btn btn-red" href="#dang-nhap" data-go="dang-nhap">Quay l\u1ea1i \u0111\u0103ng nh\u1eadp</a></main>' + App.pubFooter(),
    mount: root => App.bindPubNav(root),
  };
  App.pages['tra-cuu'] = {
    title: 'Tra c\u1ee9u h\u1ed3 s\u01a1',
    render: () => App.pubHeader() + '<main class="hs" style="min-height:60vh;padding:64px 24px"><h1>Tra c\u1ee9u h\u1ed3 s\u01a1 l\u01b0u tr\u00fa</h1><p>\u0110\u0103ng nh\u1eadp t\u00e0i kho\u1ea3n sinh vi\u00ean \u0111\u1ec3 xem h\u1ed3 s\u01a1 c\u1ee7a m\u00ecnh tr\u00ean h\u1ec7 th\u1ed1ng d\u1eef li\u1ec7u chung.</p><a class="btn btn-red" href="#dang-nhap" data-go="dang-nhap">\u0110\u0103ng nh\u1eadp \u0111\u1ec3 tra c\u1ee9u</a></main>' + App.pubFooter(),
    mount: root => App.bindPubNav(root),
  };
})();
