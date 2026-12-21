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
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Máy chủ dữ liệu chưa sẵn sàng. Vui lòng thử lại sau.');
      const result = await response.json();
      if (!response.ok) { const e = new Error(result.error || 'Máy chủ từ chối yêu cầu.'); e.status = response.status; throw e; }
      return result;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Máy chủ phản hồi quá lâu. Hãy kiểm tra kết nối trước khi thử lại.');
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
    if (file.size > 5 * 1024 * 1024) throw new Error('Mỗi tệp hồ sơ không được quá 5 MB.');
    const form = new FormData(); form.append('file', file);
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(),60000);
    try {
      const response = await fetch(base + '/api/files', {method:'POST',headers:{Authorization:'Bearer '+token},body:form,signal:controller.signal});
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Chưa kết nối được máy chủ lưu tệp.');
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Tệp hồ sơ chưa được tải lên.');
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
      status('Tệp hồ sơ chưa tải lên thành công. Hãy chọn lại tệp trước khi gửi.',true);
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
      status('Đang lưu dữ liệu vào SQL Server…');
      try {
        const expected = Object.fromEntries(Object.keys(changes).filter(k => k in baseline).map(k => [k, baseline[k]]));
        const result = await call('/api/state', { revision, changes, expected }, 'PATCH');
        revision = result.revision; baseline = snapshot;
      } catch (e) {
        error = true; requested = null; notices = [];
        // The server might have committed before a network response was lost. Re-read, never replay blindly.
        try { await reload(); App.refresh(); } catch (ignored) { /* keep error visible */ }
        status(e.message + ' Thao tác chưa được xác nhận lưu; hãy tải lại trang trước khi sửa tiếp.', true);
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
    if (error) { toast('Hãy tải lại trang để đồng bộ dữ liệu SQL Server trước khi sửa tiếp.', 'err'); return; }
    uniqueIds(); saveRoute = App.route;
    requested = clean(); drain();
  };
  K.reset = () => { toast('Chế độ SQL không cho khôi phục dữ liệu mẫu từ trình duyệt.', 'err'); };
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
    App.modal({title:'Trao đổi với Ban quản lý',body:'<div id="shared-chat" style="height:320px;overflow:auto;display:grid;align-content:start;gap:10px"></div><form id="shared-chat-form" class="row" style="margin-top:16px"><input id="shared-chat-text" class="input" placeholder="Nhập tin nhắn…" aria-label="Tin nhắn gửi Ban quản lý"><button class="btn btn-red">Gửi</button></form>',onMount:modal=>{
      const render=()=>{const box=modal.querySelector('#shared-chat');box.innerHTML=(K.db.chats[sid]||[]).map(m=>'<div style="padding:12px;border-radius:12px;white-space:pre-wrap;max-width:90%;justify-self:'+(m.me?'end':'start')+';background:'+(m.me?'var(--blue-50)':'var(--gray-50)')+'"><b>'+(m.me?'Bạn':'Ban quản lý')+'</b><p>'+App.esc(m.t)+'</p><small class="muted">'+App.esc(m.d||'')+'</small></div>').join('')||'<p class="muted">Chưa có tin nhắn. Nội dung gửi sẽ đến tài khoản quản lý.</p>';box.scrollTop=box.scrollHeight;};render();
      modal.querySelector('#shared-chat-form').onsubmit=event=>{event.preventDefault();const input=modal.querySelector('#shared-chat-text'),text=input.value.trim();if(!text)return;(K.db.chats[sid] ||= []).push({me:true,t:text,d:K.now()});input.value='';K.save();render();};
      const poll=async()=>{if(!modal.isConnected)return;try{const guard=()=>modal.isConnected&&!modal.querySelector('#shared-chat-text').value;if(guard()&&await K.refreshShared(guard))render();}catch(e){toast(e.message,'err');}if(modal.isConnected)setTimeout(poll,10000);};setTimeout(poll,10000);
    }});
  };
  App.pages['ql-tin-nhan']={
    role:'admin',title:'Tin nhắn sinh viên',
    render:()=>{
      const st=App.state('sql-chat',{sid:null}),ids=Object.keys(K.db.chats||{});if(!ids.includes(st.sid))st.sid=ids[0]||null;
      return App.shell({role:'admin',active:'ql-tin-nhan'},'<div class="phead"><h1>Tin nhắn sinh viên</h1><p>Trao đổi được lưu trong cơ sở dữ liệu chung.</p></div><div class="grid resp-1" style="grid-template-columns:minmax(220px,1fr) minmax(0,2fr);align-items:start"><div class="card pad">'+ids.map(id=>'<button class="btn btn-block '+(id===st.sid?'btn-soft':'btn-outline')+'" style="margin-bottom:8px;white-space:normal;text-align:left" data-chat-student="'+App.esc(id)+'">'+App.esc(K.student(id)?.name||id)+' · '+App.esc(id)+'</button>').join('')+'</div><div class="card pad">'+(st.sid?'<h2>'+App.esc(K.student(st.sid)?.name||st.sid)+'</h2><div style="max-height:420px;overflow:auto;padding:16px 0;display:grid;gap:12px">'+(K.db.chats[st.sid]||[]).map(m=>'<div style="padding:12px;border-radius:12px;background:'+(m.me?'var(--gray-50)':'var(--blue-50)')+'"><b>'+(m.me?'Sinh viên':'Ban quản lý')+'</b><p style="white-space:pre-wrap">'+App.esc(m.t)+'</p><small class="muted">'+App.esc(m.d||'')+'</small></div>').join('')+'</div><form id="sql-chat-reply"><label for="sql-chat-message">Phản hồi sinh viên</label><textarea class="textarea" id="sql-chat-message" required maxlength="4000"></textarea><button class="btn btn-red" style="margin-top:12px">Gửi phản hồi</button></form>':'<p>Chưa có cuộc trò chuyện.</p>')+'</div></div>');
    },
    mount:root=>{
      const st=App.state('sql-chat',{sid:null});root.querySelectorAll('[data-chat-student]').forEach(b=>b.onclick=()=>{st.sid=b.dataset.chatStudent;App.refresh();});
      const form=root.querySelector('#sql-chat-reply');if(form)form.onsubmit=event=>{event.preventDefault();const text=root.querySelector('#sql-chat-message').value.trim();if(!text)return;K.db.chats[st.sid].push({me:false,t:text,d:K.now()});K.save();App.refresh();};
      const timer=setInterval(async()=>{const guard=()=>App.route==='ql-tin-nhan'&&!root.querySelector('#sql-chat-message')?.value;if(!guard())return;try{if(await K.refreshShared(guard))App.refresh();}catch(e){toast(e.message,'err');}},10000);App.cleanup=()=>clearInterval(timer);
    },
  };
  App.QL_NAV.push(['ql-tin-nhan','Tin nhắn sinh viên','messages-square']);
  const filePage = (role, route) => ({
    role, title:'Tệp hồ sơ',
    render: () => {
      const st = App.state('sql-files-' + role,{files:null});
      return App.shell({role,active:route}, '<div class="phead"><h1>Tệp hồ sơ</h1><p>Tệp PDF và hình ảnh đã lưu trong cơ sở dữ liệu dùng chung.</p></div>' +
        '<div class="card pad"><div class="row" style="justify-content:space-between;gap:16px;flex-wrap:wrap"><label class="btn btn-red">Tải tệp hồ sơ<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" multiple hidden id="sql-file-up"></label><button class="btn btn-outline" id="sql-file-refresh">Làm mới danh sách</button></div>' +
        (st.files === null ? '<p style="padding:24px">Đang tải danh sách tệp…</p>' :
        '<div class="tbl-wrap" style="margin-top:20px"><table class="tbl"><thead><tr><th>Tên tệp</th>' + (role==='admin'?'<th>Tài khoản tải lên</th>':'') + '<th>Dung lượng</th><th></th></tr></thead><tbody>' +
        st.files.map(f=>'<tr><td>'+App.esc(f.name)+'</td>'+(role==='admin'?'<td>'+App.esc(f.owner)+'</td>':'')+'<td>'+Math.ceil(f.size/1024)+' KB</td><td><button class="btn btn-sm btn-outline" data-sql-file="'+App.esc(f.id)+'">Tải xuống</button></td></tr>').join('') +
        '</tbody></table>'+(st.files.length?'':'<p class="muted" style="padding:24px">Chưa có tệp hồ sơ đã tải lên.</p>')+'</div>')+'</div>');
    },
    mount: root => {
      const st=App.state('sql-files-'+role,{files:null});
      const refresh = async () => { try { st.files=(await call('/api/files')).files; if(App.route===route) App.refresh(); } catch(e){ status(e.message,true); } };
      if(st.files===null) refresh();
      root.querySelector('#sql-file-refresh').onclick=refresh;
      root.querySelector('#sql-file-up').onchange=async()=>{ while(uploads.size) await Promise.all([...uploads]); if(!uploadFault){await refresh();toast('Đã tải tệp vào cơ sở dữ liệu.');} };
      root.querySelectorAll('[data-sql-file]').forEach(button=>button.onclick=async()=>{
        try {
          const f=st.files.find(x=>x.id===button.dataset.sqlFile);
          const response=await fetch(base+'/api/files/'+encodeURIComponent(f.id),{headers:{Authorization:'Bearer '+token}});
          if(!response.ok) throw new Error('Không tải được tệp hoặc không có quyền truy cập.');
          const url=URL.createObjectURL(await response.blob()),a=document.createElement('a');a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
        } catch(e){toast(e.message,'err');}
      });
    },
  });
  // Mã QR nhận tiền chỉ tải về sau khi đăng nhập, không nằm trong mã nguồn công khai.
  let qrUrl=null;
  App.paymentQr=async()=>{
    if(qrUrl) return qrUrl;
    const response=await fetch(base+'/api/payment-qr',{cache:'no-store',headers:{Authorization:'Bearer '+token}});
    if(!response.ok) return null;
    return qrUrl=URL.createObjectURL(await response.blob());
  };
  App.pages['sv-tep']=filePage('student','sv-tep');
  App.pages['ql-tep']=filePage('admin','ql-tep');
  App.SV_NAV.push(['sv-tep','Tệp hồ sơ','folder-open']);
  App.QL_NAV.push(['ql-tep','Tệp hồ sơ','folder-open']);
  App.pages['doi-mat-khau']={
    role:'student',title:'Đổi mật khẩu tạm',
    render:()=>'<main style="max-width:560px;margin:8vh auto;padding:24px"><form class="card pad" id="force-password"><h1 style="font-size:28px">Đổi mật khẩu tạm</h1><p style="margin:14px 0">Tạo mật khẩu riêng trước khi sử dụng tài khoản được Ban quản lý cấp lại.</p><div class="field"><label for="force-old">Mật khẩu tạm đã được cấp</label><input class="input" type="password" autocomplete="current-password" id="force-old" required></div><div class="field"><label for="force-new">Mật khẩu mới (tối thiểu 12 ký tự)</label><input class="input" type="password" autocomplete="new-password" id="force-new" minlength="12" required></div><div class="field"><label for="force-confirm">Nhập lại mật khẩu mới</label><input class="input" type="password" autocomplete="new-password" id="force-confirm" required></div><p class="err" id="force-error" hidden></p><button class="btn btn-red btn-block" style="margin-top:18px">Lưu mật khẩu mới</button></form></main>',
    mount:root=>root.querySelector('#force-password').onsubmit=async event=>{
      event.preventDefault();const old=root.querySelector('#force-old').value,value=root.querySelector('#force-new').value;
      const err=root.querySelector('#force-error');
      if(value!==root.querySelector('#force-confirm').value){err.textContent='Mật khẩu xác nhận không khớp.';err.hidden=false;return;}
      try{await K.changePassword(old,value);toast('Đã cập nhật mật khẩu riêng.');App.go('sv-tong-quan');}
      catch(e){err.textContent=e.message;err.hidden=false;}
    },
  };
  const render=App.render;
  App.render=route=>render(K.db.session?.mustChangePassword && route!=='dang-nhap'?'doi-mat-khau':route);
  App.pages['ql-tai-khoan']={
    role:'admin',title:'Tài khoản sinh viên',
    render:()=>{
      const st=App.state('sql-accounts',{accounts:null,q:''});const accounts=new Map((st.accounts||[]).map(x=>[x.student,x]));
      const list=K.db.students.filter(s=>!s.historicalPlaceholder&&(!st.q||(s.id+' '+s.name).toLowerCase().includes(st.q.toLowerCase())));
      return App.shell({role:'admin',active:'ql-tai-khoan'},'<div class="phead"><h1>Tài khoản sinh viên</h1><p>Cấp tài khoản cho hồ sơ có sẵn hoặc cấp lại mật khẩu sau khi đối chiếu danh tính.</p></div><div class="card pad"><div class="row"><input id="sql-account-q" class="input" placeholder="Mã sinh viên hoặc họ tên" value="'+App.esc(st.q)+'"><button class="btn btn-outline" id="sql-account-search">Tìm kiếm</button></div><div class="tbl-wrap" style="margin-top:20px"><table class="tbl"><thead><tr><th>Mã SV</th><th>Họ tên</th><th>Trạng thái tài khoản</th><th></th></tr></thead><tbody>'+list.slice(0,100).map(s=>'<tr><td>'+App.esc(s.id)+'</td><td>'+App.esc(s.name)+'</td><td>'+(accounts.has(s.id)?(accounts.get(s.id).mustChangePassword?'Chờ đổi mật khẩu tạm':'Đã cấp tài khoản'):'Chưa cấp tài khoản')+'</td><td><button class="btn btn-sm btn-outline" data-sql-account="'+App.esc(s.id)+'">'+(accounts.has(s.id)?'Cấp lại mật khẩu':'Cấp tài khoản')+'</button></td></tr>').join('')+'</tbody></table></div><p class="muted small" style="margin-top:12px">Hiển thị tối đa 100 hồ sơ. Dùng ô tìm kiếm để chọn sinh viên cần xử lý.</p></div>');
    },
    mount:root=>{
      const st=App.state('sql-accounts',{accounts:null,q:''});
      if(st.accounts===null) call('/api/admin/accounts').then(x=>{st.accounts=x.accounts;if(App.route==='ql-tai-khoan')App.refresh();}).catch(e=>toast(e.message,'err'));
      root.querySelector('#sql-account-search').onclick=()=>{st.q=root.querySelector('#sql-account-q').value.trim();App.refresh();};
      root.querySelectorAll('[data-sql-account]').forEach(button=>button.onclick=()=>{
        const sid=button.dataset.sqlAccount,student=K.student(sid);
        App.modal({title:'Cấp tài khoản '+sid,body:'<p>Chỉ cấp lại quyền truy cập sau khi đối chiếu sinh viên với hồ sơ của trường.</p><label class="check" style="margin-top:18px"><input type="checkbox" id="sql-identity-check">Tôi đã đối chiếu danh tính của '+App.esc(student.name)+'</label><p class="err" id="sql-provision-error" hidden></p>',foot:'<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" id="sql-provision">Cấp mật khẩu tạm</button>',onMount:(modal,close)=>{
          modal.querySelector('#sql-provision').onclick=async event=>{
            const errorEl=modal.querySelector('#sql-provision-error');
            if(!modal.querySelector('#sql-identity-check').checked){errorEl.textContent='Cần hoàn tất đối chiếu danh tính trước.';errorEl.hidden=false;return;}
            event.target.disabled=true;
            try{
              const result=await call('/api/admin/accounts/'+encodeURIComponent(sid),{identityChecked:true});close();st.accounts=null;App.refresh();
              App.modal({title:'Mật khẩu tạm đã cấp',body:'<p>Tài khoản: <b>'+App.esc(result.username)+'</b></p><p style="margin-top:12px">Mật khẩu tạm (chỉ hiển thị lần này):</p><code style="display:block;padding:16px;background:var(--blue-50);font-size:18px;overflow-wrap:anywhere">'+App.esc(result.temporaryPassword)+'</code><p style="margin-top:12px">Chuyển riêng cho đúng sinh viên. Các phiên đăng nhập cũ đã bị thu hồi; sinh viên phải đổi mật khẩu khi đăng nhập.</p>',foot:'<button class="btn btn-red" data-x>Đóng</button>'});
            }catch(e){event.target.disabled=false;errorEl.textContent=e.message;errorEl.hidden=false;}
          };
        }});
      });
    },
  };
  App.QL_NAV.push(['ql-tai-khoan','Tài khoản sinh viên','key-round']);
  App.pages['ql-xac-minh']={
    role:'admin',title:'Xác minh sinh viên',
    render:()=>{
      const st=App.state('sql-verification',{q:''});
      const list=K.db.students.filter(s=>!s.historicalPlaceholder&&(!st.q||(s.id+' '+s.name).toLowerCase().includes(st.q.toLowerCase()))).slice(0,60);
      return App.shell({role:'admin',active:'ql-xac-minh'},'<div class="phead"><h1>Xác minh sinh viên</h1><p>Danh tính lấy từ danh sách trường; quản lý ghi nhận việc đối chiếu với người thật.</p></div><div class="card pad"><h2>Nhập danh sách từ trường</h2><p style="margin:12px 0">CSV UTF-8 có đúng các cột: MaSinhVien,HoTen,Email,DienThoai,Khoa,Lop. Mỗi lần tối đa 1000 hồ sơ. Nếu thay đổi thông tin nguồn của sinh viên, kết quả đối chiếu và phiên đăng nhập cũ sẽ được thu hồi để kiểm tra lại.</p><form id="sql-roster-form"><div class="field"><label for="sql-roster-source">Đơn vị cung cấp, số văn bản hoặc căn cứ đối chiếu</label><input class="input" id="sql-roster-source" required minlength="10" maxlength="500" placeholder="Ví dụ: Danh sách do Phòng Đào tạo cung cấp, văn bản số…"></div><div class="field"><label for="sql-roster-file">Tệp danh sách từ trường</label><input id="sql-roster-file" type="file" accept=".csv,text/csv"></div><div class="field"><label for="sql-roster-csv">Nội dung CSV để kiểm tra trước khi nhập</label><textarea id="sql-roster-csv" class="textarea" required rows="6" placeholder="MaSinhVien,HoTen,Email,DienThoai,Khoa,Lop"></textarea></div><p class="err" id="sql-roster-error" hidden></p><button class="btn btn-red">Nhập và kiểm tra danh sách</button></form></div><div class="card pad" style="margin-top:20px"><h2>Ghi nhận đối chiếu danh tính</h2><p style="margin:12px 0">Chỉ xác nhận sau khi cán bộ đã đối chiếu hồ sơ trường và giấy tờ hợp lệ với người thật. Hệ thống lưu người xử lý, thời gian và căn cứ; không tự đọc chip CCCD hoặc xác thực VNeID.</p><div class="row"><input id="sql-verify-q" class="input" aria-label="Tìm sinh viên" placeholder="Mã sinh viên hoặc họ tên" value="'+App.esc(st.q)+'"><button class="btn btn-outline" id="sql-verify-search">Tìm kiếm</button></div><div class="tbl-wrap" style="margin-top:18px"><table class="tbl"><thead><tr><th>Sinh viên</th><th>Nguồn trường</th><th>Đối chiếu</th><th></th></tr></thead><tbody>'+list.map(s=>'<tr><td><b>'+App.esc(s.id)+'</b><br>'+App.esc(s.name)+'</td><td>'+App.esc(s._rosterSource?.reference||'Chưa có nguồn trường')+'</td><td>'+(s.verified&&s.identityCheck?'Đã ghi nhận đối chiếu':'Chưa đối chiếu')+'</td><td>'+(s._rosterSource?'<button class="btn btn-sm btn-outline" data-verify-student="'+App.esc(s.id)+'">Đối chiếu</button>':'Cần nhập danh sách trước')+'</td></tr>').join('')+'</tbody></table></div><p class="muted small" style="margin-top:12px">Hiển thị tối đa 60 hồ sơ. Dữ liệu mẫu không được coi là danh tính đã xác minh.</p></div>');
    },
    mount:root=>{
      const st=App.state('sql-verification',{q:''}),fail=message=>{const el=root.querySelector('#sql-roster-error');el.textContent=message;el.hidden=false;};
      root.querySelector('#sql-verify-search').onclick=()=>{st.q=root.querySelector('#sql-verify-q').value.trim();App.refresh();};
      root.querySelector('#sql-roster-file').onchange=async event=>{const file=event.target.files[0];if(!file)return;if(file.size>1024*1024)return fail('Danh sách tối đa 1 MB.');root.querySelector('#sql-roster-csv').value=await file.text();};
      root.querySelector('#sql-roster-form').onsubmit=async event=>{
        event.preventDefault();if(sending||requested)return fail('Chờ thao tác lưu hiện tại hoàn tất.');
        const button=event.target.querySelector('button');button.disabled=true;
        try{const r=await call('/api/admin/roster',{csv:root.querySelector('#sql-roster-csv').value,source:root.querySelector('#sql-roster-source').value});await reload();App.refresh();toast('Đã cập nhật '+r.updated+' hồ sơ từ danh sách trường.');}catch(e){fail(e.message);}finally{button.disabled=false;}
      };
      root.querySelectorAll('[data-verify-student]').forEach(button=>button.onclick=()=>{
        const sid=button.dataset.verifyStudent,s=K.student(sid);
        App.modal({title:'Đối chiếu '+sid,body:'<p><b>'+App.esc(s.name)+'</b><br>'+App.esc(s.email)+' · '+App.esc(s.phone)+'</p><label class="check" style="margin-top:18px"><input id="sql-check-school" type="checkbox">Đã đối chiếu đúng hồ sơ từ trường</label><label class="check" style="margin-top:12px"><input id="sql-check-person" type="checkbox">Đã đối chiếu giấy tờ hợp lệ với người thật</label><div class="field" style="margin-top:16px"><label for="sql-check-reference">Căn cứ, mã biên bản hoặc ghi chú xử lý (không nhập số CCCD đầy đủ)</label><textarea id="sql-check-reference" class="textarea" minlength="10" maxlength="500"></textarea></div><p class="err" id="sql-check-error" hidden></p>',foot:'<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" id="sql-check-save">Ghi nhận đối chiếu</button>',onMount:(modal,close)=>{
          modal.querySelector('#sql-check-save').onclick=async event=>{
            const err=modal.querySelector('#sql-check-error');event.target.disabled=true;
            try{if(sending||requested)throw Error('Chờ thao tác lưu hiện tại hoàn tất.');await call('/api/admin/verify/'+encodeURIComponent(sid),{schoolRecordChecked:modal.querySelector('#sql-check-school').checked,identityChecked:modal.querySelector('#sql-check-person').checked,reference:modal.querySelector('#sql-check-reference').value});await reload();close();App.refresh();toast('Đã lưu kết quả đối chiếu của quản lý.');}catch(e){err.textContent=e.message;err.hidden=false;event.target.disabled=false;}
          };
        }});
      });
    },
  };
  App.QL_NAV.push(['ql-xac-minh','Xác minh sinh viên','shield-check']);
  App.xmBadges=sid=>'<span class="badge '+(K.student(sid)?.verified?'b-green':'b-orange')+'">'+(K.student(sid)?.verified?'Đã ghi nhận đối chiếu':'Chưa đối chiếu danh tính')+'</span>';
  App.pages['dang-ky']={
    title:'Kích hoạt tài khoản sinh viên',
    render:()=>App.pubHeader()+'<main class="hs" style="max-width:760px;min-height:60vh;padding:64px 24px"><h1>Kích hoạt tài khoản sinh viên</h1><p style="margin:18px 0;line-height:1.8">Liên hệ Ban quản lý để đối chiếu danh sách của trường và giấy tờ với người thật. Sau khi đối chiếu, quản lý cấp mật khẩu tạm riêng cho bạn. Đăng nhập và đổi mật khẩu để sử dụng cổng sinh viên.</p><p style="margin:18px 0;line-height:1.8">Kích hoạt tự động qua email trường hoặc SMS chưa được kết nối. Thông tin tự khai không tạo được tài khoản trên hệ thống dữ liệu chung.</p><a class="btn btn-red" href="#dang-nhap" data-go="dang-nhap">Đã được cấp tài khoản · Đăng nhập</a></main>'+App.pubFooter(),
    mount:root=>App.bindPubNav(root),
  };
  App.logout = async () => {
    if (sending || requested) return toast('Vui lòng chờ dữ liệu lưu xong.', 'err');
    try { await call('/api/auth/logout', {}); } catch (e) { /* local sign-out still clears access */ }
    setToken(''); await reload(); App.st = {}; App.go('dang-nhap'); toast('Đã đăng xuất');
  };
  const boot = App.boot;
  App.boot = async () => {
    status('Đang kết nối dữ liệu SQL Server…');
    try {
      if (!base) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetch('api-endpoint.json?t=' + Date.now(), {cache:'no-store',signal:controller.signal});
          if (!response.ok) throw new Error('Chưa tìm thấy địa chỉ máy chủ dữ liệu.');
          const info = await response.json(); base = String(info.apiUrl || '').replace(/\/$/, '');
        } finally { clearTimeout(timer); }
      }
      if (!validBase(base)) throw new Error('Máy chủ dữ liệu chưa được bật hoặc chưa có địa chỉ HTTPS hợp lệ.');
      tokenKey = 'ktx-api-token:' + base;
      try { token = sessionStorage.getItem(tokenKey) || ''; } catch (e) { /* memory session */ }
      await reload(); ready = true; boot(); status('');
    } catch (e) {
      // Never display demo records or silently revert to localStorage when SQL is unavailable.
      const root = document.getElementById('app'); root.textContent = '';
      const panel = document.createElement('div'); panel.style.cssText = 'max-width:620px;margin:12vh auto;padding:28px;font:18px/1.6 sans-serif';
      const title = document.createElement('h1'); title.textContent = 'Chưa kết nối được máy chủ dữ liệu';
      const message = document.createElement('p'); message.textContent = 'Kiểm tra máy chạy API và SQL Server, sau đó tải lại trang. ' + e.message;
      const retry = document.createElement('button'); retry.className = 'btn btn-red'; retry.textContent = 'Kết nối lại'; retry.onclick = () => location.reload();
      panel.append(title, message, retry); root.appendChild(panel); status('Không có kết nối SQL Server', true);
    }
  };
  addEventListener('beforeunload', (event) => {
    if (sending || requested) { event.preventDefault(); event.returnValue = ''; }
  });
  // Replace the prototype's unauthenticated password recovery with a clear real-data flow.
  App.pages['quen-mat-khau'] = {
    title: 'Hỗ trợ tài khoản', render: () => App.pubHeader() + '<main class="hs" style="min-height:60vh;padding:64px 24px"><h1>Hỗ trợ khôi phục tài khoản</h1><p>Liên hệ Ban quản lý để xác minh danh tính và cấp lại quyền truy cập. Hệ thống dữ liệu chung không dùng mã khôi phục mô phỏng.</p><a class="btn btn-red" href="#dang-nhap" data-go="dang-nhap">Quay lại đăng nhập</a></main>' + App.pubFooter(),
    mount: root => App.bindPubNav(root),
  };
  App.pages['tra-cuu'] = {
    title: 'Tra cứu hồ sơ',
    render: () => App.pubHeader() + '<main class="hs" style="min-height:60vh;padding:64px 24px"><h1>Tra cứu hồ sơ lưu trú</h1><p>Đăng nhập tài khoản sinh viên để xem hồ sơ của mình trên hệ thống dữ liệu chung.</p><a class="btn btn-red" href="#dang-nhap" data-go="dang-nhap">Đăng nhập để tra cứu</a></main>' + App.pubFooter(),
    mount: root => App.bindPubNav(root),
  };
})();
