/* Khung giao di\u1ec7n chung: router, layout, icon, toast, modal */
(function () {
  const K = window.KTX;
  const App = { pages: Object.create(null), st: {}, route: '', params: null };
  window.App = App;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n, c) => `<i data-lucide="${n}" class="lc ${c || ''}"></i>`;
  const im = (n, c, alt) => `<img src="${K.A(n)}" class="${c || ''}" alt="${esc(alt || '')}" loading="lazy" decoding="async">`;
  const av = (n, size, c) => `<img src="${K.A(n || 'av_tuananh')}" class="av ${c || ''}" style="width:${size}px;height:${size}px" alt="">`;
  const spark = `<svg class="spark" viewBox="0 0 50 50" fill="none" stroke="#dc1f2e" stroke-width="4.5" stroke-linecap="round"><path d="M10 26 L4 6"/><path d="M20 30 L36 12"/><path d="M24 44 L46 38"/></svg>`;
  const badge = (txt, color, opt) => `<span class="badge b-${color} ${opt && opt.sm ? 'b-sm' : ''}">${opt && opt.icon ? ic(opt.icon) : (opt && opt.dot ? '<i class="dot"></i>' : '')}${txt}</span>`;
  const sel = (id, opts, val, cls, attrs) => `<select id="${id}" class="select ${cls || ''}" ${attrs || ''}>${opts.map((o) => { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
  const phoneText = (phone) => esc(String(phone ?? '').trim() || 'Ch\u01b0a c\u1eadp nh\u1eadt');
  Object.assign(App, { esc, ic, im, av, spark, badge, sel, phoneText });
  App.khuOpts = () => K.khus().map((k) => [k, 'T\u1ea7ng ' + k]);
  App.myNotes = () => {
    const student = K.me();
    if (!student) return [];
    return K.db.notifications.filter((note) => {
      if ((note.to && note.to !== student.id) || (note.publishAt && Date.parse(note.publishAt) > Date.now())) return false;
      if (note.floors?.length && (!student.room || !note.floors.includes(String(K.fl(student.room))))) return false;
      if (note.target === 'Sinh vi\u00ean \u0111ang l\u01b0u tr\u00fa') return student.status === 'dang-o';
      if (note.target === 'Sinh vi\u00ean ch\u1edd ph\u00e2n ph\u00f2ng') return student.status === 'cho-phan-phong';
      if (note.target === 'Sinh vi\u00ean c\u00f2n c\u00f4ng n\u1ee3') {
        return K.db.invoices.some((invoice) => invoice.student === student.id && invoice.status !== 'da-tt');
      }
      return true;
    });
  };

  App.downloadCSV = (filename, rows) => {
    const cell = (value) => {
      const text = String(value ?? '');
      const literal = typeof value !== 'number' && /^[=+@\-\t\r]/.test(text) ? "'" + text : text;
      return '"' + literal.replace(/"/g, '""') + '"';
    };
    const csv = rows.map((row) => row.map(cell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // ---------- toast & modal ----------
  App.toast = (msg, type) => {
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'ok');
    t.setAttribute('role', 'status');
    t.innerHTML = ic(type === 'err' ? 'circle-alert' : 'circle-check') + '<span>' + esc(msg) + '</span>';
    box.appendChild(t); App.icons(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 2800);
  };
  let dialogNumber = 0;
  App.modal = ({ title, body, foot, wide, onMount }) => {
    const previousFocus = document.activeElement;
    const bg = document.createElement('div');
    const titleId = 'ktx-dialog-' + ++dialogNumber;
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" tabindex="-1" ${title ? `aria-labelledby="${titleId}"` : 'aria-label="Xem \u1ea3nh"'} style="${wide ? 'width:min(820px,100%)' : ''}"><div class="modal-h"><h3 id="${titleId}">${title}</h3><button class="xbtn" data-x aria-label="\u0110\u00f3ng">${ic('x')}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
    document.body.appendChild(bg);
    const onKey = (event) => {
      if (bg !== [...document.querySelectorAll('.modal-bg')].pop()) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key !== 'Tab') return;
      const items = [...bg.querySelectorAll('a[href], button, input, select, textarea, [tabindex="0"], [contenteditable="true"]')]
        .filter((item) => !item.disabled && item.tabIndex >= 0 && item.getClientRects().length);
      if (!items.length) { event.preventDefault(); return; }
      const next = event.shiftKey ? items.at(-1) : items[0];
      const last = event.shiftKey ? items[0] : items.at(-1);
      if (!items.includes(document.activeElement) || document.activeElement === last) { event.preventDefault(); next.focus(); }
    };
    const close = () => {
      bg.remove();
      document.removeEventListener('keydown', onKey);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-x]')) close(); });
    App.icons(bg);
    if (onMount) onMount(bg, close);
    const first = bg.querySelector('.modal-b input:not([type=checkbox]):not([type=radio]), .modal-b textarea, .modal-b select');
    (first || bg.querySelector('.modal')).focus({ preventScroll: true });
    return close;
  };
  App.confirm = (title, text, okText, onOk, danger) => App.modal({
    title, body: `<p style="font-size:15.5px;line-height:1.6">${text}</p>`,
    foot: `<button class="btn btn-outline" data-x>H\u1ee7y</button><button class="btn ${danger ? 'btn-outline-red' : 'btn-red'}" data-ok>${okText}</button>`,
    onMount: (el, close) => el.querySelector('[data-ok]').onclick = () => { close(); onOk(); },
  });

  App.icons = (root) => { if (window.lucide) window.lucide.createIcons({ attrs: {}, root: root || document }); };

  // ---------- router ----------
  const prefixes = App.prefixes = [['phong-', 'phong-detail'], ['sv-thanh-toan-', 'sv-thanh-toan'], ['sv-yeu-cau-', 'sv-yeu-cau'], ['ql-phan-giuong-', 'ql-phan-giuong']];
  function resolve(tok) {
    if (App.pages[tok]) return { key: tok, param: null };
    for (const [prefix, key] of prefixes) {
      if (!tok.startsWith(prefix) || !App.pages[key]) continue;
      const param = tok.slice(prefix.length);
      if (key === 'phong-detail' && !K.room(param)) break;
      return { key, param };
    }
    return { key: App.pages['khong-tim-thay'] && tok ? 'khong-tim-thay' : 'trang-chu', param: tok };
  }
  // m\u1ed7i l\u1ea7n chuy\u1ec3n trang t\u1ea1o m\u1ed9t m\u1ee5c l\u1ecbch s\u1eed (n\u00fat Quay l\u1ea1i / Ti\u1ebfn t\u1edbi c\u1ee7a tr\u00ecnh duy\u1ec7t ho\u1ea1t \u0111\u1ed9ng), nh\u1edb v\u1ecb tr\u00ed cu\u1ed9n c\u1ee7a trang c\u0169
  App.go = (tok, opts) => {
    opts = opts || {};
    const prev = App.route;
    try { history.replaceState(Object.assign({}, history.state, { y: window.scrollY }), ''); } catch (e) { /* sandbox */ }
    if (!opts.keepScroll) window.scrollTo(0, 0);
    App.render(tok);
    const cur = App.route; // render c\u00f3 th\u1ec3 chuy\u1ec3n h\u01b0\u1edbng (vd. sang \u0111\u0103ng nh\u1eadp)
    try {
      const same = decodeURIComponent(location.hash.slice(1)) === cur;
      if (!same) { if (opts.replace || !prev || prev === tok && cur !== tok) history.replaceState({ y: 0 }, '', '#' + cur); else history.pushState({ y: 0 }, '', '#' + cur); }
    } catch (e) { /* sandbox */ }
  };
  App.render = (tok) => {
    tok = tok || 'trang-chu';
    const { key, param } = resolve(tok);
    const page = App.pages[key];
    if (page.role && (K.db.session?.role !== page.role || (page.role === 'student' && !K.me()))) {
      App.after = null;
      App.pendingRoute = tok;
      App.st.login = { role: page.role === 'admin' ? 'admin' : 'student', msg: 'Vui l\u00f2ng \u0111\u0103ng nh\u1eadp \u0111\u1ec3 ti\u1ebfp t\u1ee5c.' };
      return App.render('dang-nhap');
    }
    const changed = App.route !== tok;
    App.route = tok; App.key = key; App.params = param;
    const root = document.getElementById('app');
    if (changed) { root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter'); }
    App.cleanup && App.cleanup(); App.cleanup = null;
    root.innerHTML = page.render(param);
    document.title = key === 'trang-chu' ? page.title : (page.title ? page.title + ' \u00b7 ' : '') + 'K\u00fd t\u00fac x\u00e1 \u0110H Ngh\u1ec7 An';
    App.icons(root);
    App.bindCommon(root);
    if (page.mount) page.mount(root, param);
  };
  App.refresh = () => { const y = window.scrollY; App.render(App.route); window.scrollTo(0, y); };
  App.state = (k, init) => (App.st[k] = App.st[k] || (typeof init === 'function' ? init() : Object.assign({}, init || {})));

  // m\u1ecdi \u00f4 m\u1eadt kh\u1ea9u (\u0111\u0103ng nh\u1eadp, \u0111\u1ed5i m\u1eadt kh\u1ea9u t\u1ea1m, b\u1ea3o m\u1eadt t\u00e0i kho\u1ea3n\u2026) \u0111\u1ec1u c\u00f3 n\u00fat con m\u1eaft \u0111\u1ec3 xem l\u1ea1i ch\u1eef v\u1eeba g\u00f5
  App.addPwEyes = (root) => root.querySelectorAll('input[type=password]').forEach((inp) => {
    if (inp.closest('.iwrap')?.querySelector('.eye')) return;
    const wrap = document.createElement('div'); wrap.className = 'iwrap pw';
    inp.replaceWith(wrap); wrap.appendChild(inp);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'eye';
    b.dataset.closed = 'eye-off'; b.dataset.open = 'eye'; b.setAttribute('aria-label', 'Hi\u1ec7n m\u1eadt kh\u1ea9u');
    b.innerHTML = ic('eye-off'); wrap.appendChild(b); App.icons(wrap);
  });
  App.bindCommon = (root) => {
    root.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); App.go(el.dataset.go); }));
    root.querySelectorAll('[data-toast]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); App.toast(el.dataset.toast); }));
    root.querySelectorAll('.drop input[type=file]').forEach((inp) => inp.addEventListener('change', () => {
      const out = inp.closest('.drop').parentElement.querySelector('.files') || (() => { const d = document.createElement('div'); d.className = 'files'; inp.closest('.drop').after(d); return d; })();
      out.innerHTML = [...inp.files].map((f) => `<span>${ic('paperclip')}${esc(f.name)}</span>`).join('');
      App.icons(out);
    }));
    root.querySelectorAll('textarea[data-max]').forEach((ta) => {
      const c = ta.parentElement.querySelector('.counter');
      const upd = () => { if (ta.value.length > +ta.dataset.max) ta.value = ta.value.slice(0, +ta.dataset.max); if (c) c.textContent = ta.value.length + '/' + ta.dataset.max; };
      ta.addEventListener('input', upd); upd();
    });
    App.addPwEyes(root);
    root.querySelectorAll('.eye').forEach((b) => b.addEventListener('click', () => {
      const inp = b.parentElement.querySelector('input');
      inp.type = inp.type === 'password' ? 'text' : 'password';
      b.setAttribute('aria-label', inp.type === 'password' ? 'Hi\u1ec7n m\u1eadt kh\u1ea9u' : '\u1ea8n m\u1eadt kh\u1ea9u');
      b.innerHTML = ic(inp.type === 'password' ? (b.dataset.closed || 'eye') : (b.dataset.open || 'eye-off')); App.icons(b);
    }));
    const burger = root.querySelector('.burger');
    if (burger) burger.onclick = () => root.querySelector('.pub-h').classList.toggle('open');
    const mb = root.querySelector('.mburger');
    if (mb) mb.onclick = () => { const a = root.querySelector('.app'); a.classList.add('open'); const s = document.createElement('div'); s.className = 'scrim'; s.onclick = () => { a.classList.remove('open'); s.remove(); }; a.appendChild(s); };
    // top search
    const ts = root.querySelector('.tsearch input');
    if (ts) {
      const box = root.querySelector('.tsearch');
      ts.addEventListener('input', () => {
        let r = box.querySelector('.sres'); const q = ts.value.trim().toLowerCase();
        if (!q) { r && r.remove(); return; }
        if (!r) { r = document.createElement('div'); r.className = 'sres'; box.appendChild(r); }
        const res = App.search(q).slice(0, 7);
        r.innerHTML = res.length ? res.map((x) => `<a href="#" data-go="${x.go}">${ic(x.icon)}<span>${esc(x.t)}</span><small>${esc(x.s)}</small></a>`).join('') : `<div class="muted small" style="padding:10px 12px">Kh\u00f4ng t\u00ecm th\u1ea5y k\u1ebft qu\u1ea3 cho \u201c${esc(ts.value)}\u201d.</div>`;
        App.icons(r); r.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); App.go(el.dataset.go); }));
      });
      ts.addEventListener('blur', () => setTimeout(() => { const r = box.querySelector('.sres'); r && r.remove(); }, 200));
    }
    const bell = root.querySelector('.bell');
    if (bell) bell.onclick = (e) => { e.stopPropagation(); App.dropdown(root, 'n'); };
    const meb = root.querySelector('.me');
    if (meb) meb.onclick = (e) => { e.stopPropagation(); App.dropdown(root, 'm'); };
    root.querySelectorAll('[data-logout]').forEach((b) => b.onclick = () => App.logout());
  };

  App.dropdown = (root, kind) => {
    const host = root.querySelector('.top-r');
    const old = host.querySelector('.menu');
    if (old) { const same = old.dataset.k === kind; old.remove(); if (same) return; }
    const m = document.createElement('div');
    m.className = 'menu' + (kind === 'n' ? ' npanel' : ''); m.dataset.k = kind;
    const role = K.db.session && K.db.session.role;
    if (kind === 'n') {
      const list = role === 'student' ? App.myNotes().slice(0, 5) : [
        ...(App.inboxCount && App.inboxCount() ? [{ title: 'Ph\u1ea3n \u00e1nh, tin nh\u1eafn m\u1edbi', summary: App.inboxCount() + ' m\u1ee5c \u0111ang ch\u1edd ph\u1ea3n h\u1ed3i.', go: 'ql-phan-anh', time: 'M\u1edbi' }] : []),
        { title: 'H\u1ed3 s\u01a1 m\u1edbi c\u1ea7n duy\u1ec7t', summary: 'C\u00f3 ' + K.db.applications.filter((a) => a.status === 'cho-duyet').length + ' h\u1ed3 s\u01a1 \u0111ang ch\u1edd duy\u1ec7t.', go: 'ql-ho-so', time: 'H\u00f4m nay' },
        { title: 'Giao d\u1ecbch ch\u1edd \u0111\u1ed1i so\u00e1t', summary: 'Ki\u1ec3m tra c\u00e1c giao d\u1ecbch thanh to\u00e1n m\u1edbi.', go: 'ql-doi-soat', time: 'H\u00f4m nay' },
        { title: 'Y\u00eau c\u1ea7u b\u1ea3o tr\u00ec m\u1edbi', summary: 'C\u00f3 phi\u1ebfu c\u00f4ng vi\u1ec7c m\u1edbi ti\u1ebfp nh\u1eadn.', go: 'ql-bao-tri', time: 'H\u00f4m qua' }];
      m.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px"><b style="color:var(--navy)">Th\u00f4ng b\u00e1o</b>${role === 'student' ? `<button class="link" style="width:auto;padding:0" data-allread>\u0110\u00e1nh d\u1ea5u \u0111\u00e3 \u0111\u1ecdc</button>` : ''}</div>` +
        list.map((n) => `<a href="#" class="ni" data-go="${n.go || 'sv-thong-bao'}" data-nid="${n.id || ''}">${ic(n.read === false ? 'circle-dot' : 'bell')}<span><b>${esc(n.title)}</b><small>${esc(n.summary)}</small></span><small style="margin-left:auto;white-space:nowrap">${esc(n.time)}</small></a>`).join('') +
        `<a href="#" data-go="${role === 'student' ? 'sv-thong-bao' : 'ql-thong-bao'}" style="justify-content:center;color:var(--blue);font-weight:600">Xem t\u1ea5t c\u1ea3</a>`;
    } else {
      m.innerHTML = role === 'student'
        ? `<a href="#" data-go="sv-tai-khoan">${ic('user-round')}T\u00e0i kho\u1ea3n c\u1ee7a t\u00f4i</a><a href="#" data-go="sv-ho-so">${ic('file-text')}H\u1ed3 s\u01a1 l\u01b0u tr\u00fa</a><a href="#" data-go="so-do">${ic('layout-grid')}Danh s\u00e1ch m\u00e0n h\u00ecnh</a><button data-logout>${ic('log-out')}\u0110\u0103ng xu\u1ea5t</button>`
        : `<a href="#" data-go="ql-cai-dat">${ic('settings')}C\u00e0i \u0111\u1eb7t h\u1ec7 th\u1ed1ng</a><a href="#" data-go="so-do">${ic('layout-grid')}Danh s\u00e1ch m\u00e0n h\u00ecnh</a><button data-reset>${ic('rotate-ccw')}Kh\u00f4i ph\u1ee5c d\u1eef li\u1ec7u m\u1eabu</button><button data-logout>${ic('log-out')}\u0110\u0103ng xu\u1ea5t</button>`;
    }
    host.appendChild(m); App.icons(m);
    m.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => {
      e.preventDefault();
      if (el.dataset.nid) { const n = K.db.notifications.find((x) => x.id === el.dataset.nid); if (n) { n.read = true; App.st['sv-thong-bao'] = { tab: 'all', sel: n.id }; K.save(); } }
      App.go(el.dataset.go);
    }));
    m.querySelectorAll('[data-logout]').forEach((b) => b.onclick = () => App.logout());
    const ar = m.querySelector('[data-allread]'); if (ar) ar.onclick = () => { App.myNotes().forEach((n) => n.read = true); K.save(); App.refresh(); App.toast('\u0110\u00e3 \u0111\u00e1nh d\u1ea5u t\u1ea5t c\u1ea3 l\u00e0 \u0111\u00e3 \u0111\u1ecdc'); };
    const rs = m.querySelector('[data-reset]'); if (rs && K.connected) rs.remove(); if (rs && !K.connected) rs.onclick = () => App.confirm('Kh\u00f4i ph\u1ee5c d\u1eef li\u1ec7u m\u1eabu', 'M\u1ecdi thay \u0111\u1ed5i b\u1ea1n \u0111\u00e3 th\u1ef1c hi\u1ec7n tr\u00ean tr\u00ecnh duy\u1ec7t n\u00e0y s\u1ebd b\u1ecb x\u00f3a v\u00e0 h\u1ec7 th\u1ed1ng tr\u1edf v\u1ec1 d\u1eef li\u1ec7u m\u1eabu ban \u0111\u1ea7u.', 'Kh\u00f4i ph\u1ee5c', () => { const s = K.db.session; K.reset(); K.db.session = s; K.save(); App.refresh(); App.toast('\u0110\u00e3 kh\u00f4i ph\u1ee5c d\u1eef li\u1ec7u m\u1eabu'); }, true);
    const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', off); } };
    setTimeout(() => document.addEventListener('click', off), 0);
  };

  App.logout = () => { K.db.session = null; K.save(); App.toast('\u0110\u00e3 \u0111\u0103ng xu\u1ea5t'); App.go('dang-nhap'); };

  App.search = (q) => {
    const role = K.db.session && K.db.session.role;
    const out = [];
    const has = (s) => String(s).toLowerCase().includes(q);
    if (role === 'admin') {
      K.db.students.forEach((s) => { if (has(s.name) || has(s.id)) out.push({ icon: 'user-round', t: s.name + ' \u00b7 ' + s.id, s: s.room ? 'Ph\u00f2ng ' + s.room : 'Ch\u01b0a c\u00f3 ph\u00f2ng', go: 'ql-sinh-vien' }); });
      K.db.rooms.forEach((r) => { if (has(r.code)) out.push({ icon: 'door-closed', t: 'Ph\u00f2ng ' + r.code, s: 'T\u1ea7ng ' + r.khu + ' \u00b7 ' + K.occCount(r.code) + '/' + r.beds, go: 'ql-phan-giuong-' + r.code }); });
      K.db.invoices.forEach((i) => { if (has(i.id)) out.push({ icon: 'receipt-text', t: i.id, s: K.money(i.total), go: 'ql-doi-soat' }); });
      K.db.contracts.forEach((c) => { if (has(c.id)) out.push({ icon: 'file-signature', t: c.id, s: 'H\u1ee3p \u0111\u1ed3ng', go: 'ql-hop-dong' }); });
    } else {
      const svc = [['H\u00f3a \u0111\u01a1n c\u1ee7a t\u00f4i', 'sv-hoa-don', 'receipt-text'], ['Thanh to\u00e1n h\u00f3a \u0111\u01a1n', 'sv-thanh-toan-H\u01101026-001', 'credit-card'], ['B\u00e1o s\u1eeda ch\u1eefa', 'sv-sua-chua', 'wrench'], ['Gia h\u1ea1n l\u01b0u tr\u00fa', 'sv-gia-han', 'calendar-clock'], ['Chuy\u1ec3n ph\u00f2ng', 'sv-chuyen-phong', 'arrow-left-right'], ['Tr\u1ea3 ph\u00f2ng', 'sv-tra-phong', 'log-out'], ['G\u1eedi ph\u1ea3n \u00e1nh', 'sv-ho-tro', 'message-square-warning'], ['Ph\u00f2ng c\u1ee7a t\u00f4i', 'sv-phong', 'door-closed'], ['H\u1ed3 s\u01a1 l\u01b0u tr\u00fa', 'sv-ho-so', 'file-text'], ['\u0110\u0103ng k\u00fd l\u01b0u tr\u00fa', 'sv-dang-ky-luu-tru', 'bed-double'], ['T\u00e0i kho\u1ea3n', 'sv-tai-khoan', 'user-round'], ['T\u00ecm ph\u00f2ng k\u00fd t\u00fac x\u00e1', 'phong-o', 'search']];
      svc.forEach(([t, g, i]) => { if (has(t)) out.push({ icon: i, t, s: 'D\u1ecbch v\u1ee5', go: g }); });
      App.myNotes().forEach((n) => { if (has(n.title)) out.push({ icon: 'bell', t: n.title, s: 'Th\u00f4ng b\u00e1o', go: 'sv-thong-bao' }); });
      K.db.invoices.filter((i) => i.student === K.db.session.id).forEach((i) => { if (has(i.id) || has(i.period)) out.push({ icon: 'receipt-text', t: i.id + ' \u00b7 ' + i.period, s: K.money(i.total), go: 'sv-hoa-don' }); });
    }
    return out;
  };

  // ---------- layouts ----------
  const brand = (stack, role, cls) => `<a href="#" class="brand ${stack ? 'stack' : ''} ${cls || ''}" data-go="${role === 'admin' ? 'ql-tong-quan' : role === 'student' ? 'sv-tong-quan' : 'trang-chu'}"><img src="${K.A('logo')}" class="blend logo-nau" alt="Logo Tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An"><span><b>\u0110\u1ea0I H\u1eccC NGH\u1ec6 AN</b><small>${role === 'admin' ? 'BAN QU\u1ea2N L\u00dd' : 'K\u00dd T\u00daC X\u00c1 SINH VI\u00caN'}</small></span></a>`;
  App.brand = brand;

  App.pubHeader = (active, style) => {
    const items = active === 'trang-chu'
      ? [['trang-chu', 'Trang ch\u1ee7'], ['gioi-thieu', 'Gi\u1edbi thi\u1ec7u'], ['phong-o', 'Ph\u00f2ng \u1edf'], ['tien-ich', 'Ti\u1ec7n \u00edch'], ['huong-dan', 'H\u01b0\u1edbng d\u1eabn'], ['lien-he', 'Li\u00ean h\u1ec7']]
      : [['gioi-thieu', 'Gi\u1edbi thi\u1ec7u'], ['phong-o', 'Ph\u00f2ng \u1edf'], ['tien-ich', 'Ti\u1ec7n \u00edch'], ['huong-dan', 'H\u01b0\u1edbng d\u1eabn'], ['lien-he', 'Li\u00ean h\u1ec7']];
    const s = K.db.session;
    const acts = s
      ? `<a href="#" class="btn btn-outline" data-go="${s.role === 'admin' ? 'ql-tong-quan' : 'sv-tong-quan'}">${s.role === 'admin' ? 'Trang qu\u1ea3n l\u00fd' : 'C\u1ed5ng sinh vi\u00ean'}</a><button class="btn btn-red" data-logout>\u0110\u0103ng xu\u1ea5t</button>`
      : `<a href="#" class="btn btn-outline" data-go="dang-nhap">\u0110\u0103ng nh\u1eadp</a><a href="#" class="btn btn-red" data-go="${'dang-ky'}">\u0110\u0103ng k\u00fd l\u01b0u tr\u00fa</a>`;
    return `<header class="pub-h">${brand(false)}<nav class="pub-nav ${style === 'under' ? 'under' : ''}">${items.map(([k, t]) => `<a href="#" class="${k === active ? 'on' : ''}" data-nav="${k}">${t}</a>`).join('')}</nav><div class="pub-act">${acts}</div><button class="burger" aria-label="M\u1edf menu">${ic('menu')}</button></header>`;
  };
  App.bindPubNav = (root) => root.querySelectorAll('[data-nav]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const k = a.dataset.nav;
    if (k === 'phong-o') return App.go('phong-o');
    if (App.route !== 'trang-chu') { App.go('trang-chu'); }
    const el = document.getElementById('sec-' + k);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  const SV_NAV = [['sv-tong-quan', 'T\u1ed5ng quan', 'house'], ['sv-ho-so', 'L\u01b0u tr\u00fa', 'bed-double'], ['sv-phong', 'Ph\u00f2ng c\u1ee7a t\u00f4i', 'door-closed'], ['sv-hoa-don', 'H\u00f3a \u0111\u01a1n', 'receipt-text'], ['sv-ho-tro', 'H\u1ed7 tr\u1ee3', 'wrench'], ['sv-noi-quy', 'N\u1ed9i quy', 'shield-check'], ['sv-thong-bao', 'Th\u00f4ng b\u00e1o', 'bell'], ['sv-tai-khoan', 'T\u00e0i kho\u1ea3n', 'user-round']];
  const QL_NAV = [['ql-tong-quan', 'T\u1ed5ng quan', 'house'], ['ql-khu-nha', 'T\u1ea7ng & ph\u00f2ng', 'building-2'], ['ql-sinh-vien', 'Sinh vi\u00ean', 'users'], ['ql-ho-so', 'H\u1ed3 s\u01a1 l\u01b0u tr\u00fa', 'file-text'], ['ql-hop-dong', 'H\u1ee3p \u0111\u1ed3ng', 'clipboard-list'], ['ql-doi-soat', 'T\u00e0i ch\u00ednh', 'circle-dollar-sign'], ['ql-bao-tri', 'B\u1ea3o tr\u00ec', 'wrench'], ['ql-vi-pham', 'N\u1ed9i quy & vi ph\u1ea1m', 'shield-alert'], ['ql-thong-bao', 'Th\u00f4ng b\u00e1o', 'bell'], ['ql-bao-cao', 'B\u00e1o c\u00e1o', 'chart-column'], ['ql-cai-dat', 'C\u00e0i \u0111\u1eb7t', 'settings']];

  /* o: { role, active, search, logo:'stack'|'inline', notif:'count'|'dot', foot:'card'|'card-email'|'illus'|'none'|'art'|'art2', icons:{key:icon} } */
  App.shell = (o, body) => {
    const isSv = o.role === 'student';
    const nav = isSv ? (App.SV_NAV || SV_NAV) : (App.QL_NAV || QL_NAV);
    const u = isSv ? K.me() : null;
    const unread = isSv ? App.myNotes().filter((n) => !n.read).length : 0;
    const items = nav.map(([k, t, i]) => {
      const icon = (o.icons && o.icons[k]) || i;
      const extra = (isSv && k === 'sv-thong-bao' && unread && o.notif !== 'none') ? (o.notif === 'count' ? `<span class="cnt">${unread}</span>` : (o.notif === 'after' ? `<i class="dot" style="width:9px;height:9px;border-radius:50%;background:var(--red);margin-left:6px"></i>` : '<i class="rdot"></i>')) : '';
      return `<a href="#" data-go="${k}" class="${k === o.active ? 'on' : ''}">${ic(icon)}<span>${t}</span>${extra}</a>`;
    }).join('');
    let foot = '';
    const uc = (email) => `<button class="ucard" data-go="sv-tai-khoan">${av(u.avatar, 52)}<span><b>${esc(u.name)}</b><small>${u.id}</small>${email ? `<small style="font-size:12.5px">${esc(u.email)}</small>` : ''}</span>${ic('chevron-right')}</button>`;
    if (isSv && u) {
      if (o.foot === 'illus') foot = `<div class="side-illus">${im('side_boy')}</div><div style="display:flex;gap:10px;align-items:center;padding:10px 6px 0">${av(u.avatar, 44)}<div><b style="color:var(--navy);font-size:17px">${esc(u.name)}</b><div class="muted small" style="color:var(--ink)">${u.id}</div><div class="small muted">${esc(u.email)}</div></div></div><button class="btn btn-soft btn-block" style="margin-top:14px;color:var(--ink)" data-logout>${ic('log-out')}\u0110\u0103ng xu\u1ea5t</button>`;
      else if (o.foot === 'card-email') foot = uc(true);
      else if (o.foot === 'card-only') foot = uc(false);
      else if (o.foot === 'card-down') foot = `<button class="ucard" data-go="sv-tai-khoan" style="background:#fff;border:0">${av(u.avatar, 60)}<span><b style="font-size:17px">${esc(u.name)}</b><small>${u.id}</small></span>${ic('chevron-down')}</button>`;
      else if (o.foot === 'plain') foot = `<div style="display:flex;align-items:center;gap:12px;padding:8px 6px">${av(u.avatar, 56)}<div><b style="color:var(--navy);font-size:16px;display:block">${esc(u.name)}</b><small class="muted">${u.id}</small></div><button class="xbtn" data-logout style="margin-left:auto" aria-label="\u0110\u0103ng xu\u1ea5t">${ic('log-out')}</button></div>`;
      else foot = uc(false) + `<button class="logout" data-logout>${ic('log-out')}\u0110\u0103ng xu\u1ea5t</button>`;
    } else if (!isSv) {
      if (o.foot === 'art') foot = `<div class="side-art">${im('side_admin_art')}</div>`;
      else if (o.foot === 'art2') foot = `<div class="side-art">${im('side_admin_art2')}</div>`;
    }
    const name = isSv ? (u ? u.name : '') : 'Qu\u1ea3n tr\u1ecb vi\u00ean';
    const avatar = isSv ? (u ? u.avatar : 'av_tuananh') : 'av_admin';
    const brandHtml = isSv ? brand(o.logo === 'stack', 'student') : (o.logo === 'settings'
      ? `<a href="#" class="brand stack" data-go="ql-tong-quan" style="gap:2px"><span style="display:flex;align-items:center;gap:10px"><img src="${K.A('logo')}" class="blend logo-nau" style="width:96px" alt="Logo Tr\u01b0\u1eddng \u0110\u1ea1i h\u1ecdc Ngh\u1ec7 An"><span style="text-align:left"><b style="font-size:18px">\u0110\u1ea0I H\u1eccC NGH\u1ec6 AN</b><small style="font-size:11px">K\u00dd T\u00daC X\u00c1 SINH VI\u00caN</small></span></span><span class="role" style="margin-top:8px;color:var(--navy)">BAN QU\u1ea2N L\u00dd</span></a>`
      : brand(o.logo === 'stack', 'admin'));
    return `<div class="app" style="--sbw:${Math.max(o.sbw || 250, isSv ? 0 : 246)}px"><aside class="side">${brandHtml}<nav class="snav ${nav.length > 11 ? 'dense' : ''}">${items}</nav><div class="side-foot">${foot}</div></aside>
      <div class="main"><div class="top"><button class="mburger" aria-label="M\u1edf menu">${ic('menu')}</button><label class="tsearch">${ic('search')}<input id="topq" type="search" placeholder="${esc(o.search || 'T\u00ecm ki\u1ebfm...')}" autocomplete="off"></label>
      <div class="top-r"><button class="bell" aria-label="Th\u00f4ng b\u00e1o">${ic('bell')}</button><button class="me">${av(avatar, 48)}<span>${esc(name)}</span>${ic('chevron-down')}</button></div></div>
      <div class="content">${body}</div></div></div>`;
  };

  App.phead = (o) => `<div class="phead ${o.cls || ''}" style="${o.h ? 'min-height:' + o.h + 'px' : ''}">${o.art ? `<img class="art" src="${K.A(o.art)}" alt="" style="${o.artStyle || ''}">` : ''}${o.crumb ? App.crumb(o.crumb) : ''}<h1>${o.title}${o.badge || ''}</h1>${o.desc ? `<p class="desc">${o.desc}</p>` : ''}${o.extra || ''}</div>`;
  App.crumb = (arr) => `<div class="crumb">${arr.map((c, i) => {
    const last = i === arr.length - 1;
    if (c === 'home') return `<a href="#" data-go="${K.db.session && K.db.session.role === 'admin' ? 'ql-tong-quan' : 'sv-tong-quan'}">${ic('house', 'home')}</a>`;
    const [t, g] = Array.isArray(c) ? c : [c];
    return (i ? ic('chevron-right') : '') + (last ? `<b>${t}</b>` : `<a href="#" ${g ? `data-go="${g}"` : ''}>${t}</a>`);
  }).join('')}</div>`;

  App.statusBadge = (s) => ({
    'dang-o': badge('\u0110ang \u1edf', 'green', { dot: true }), 'cho-phan-phong': badge('Ch\u1edd ph\u00e2n ph\u00f2ng', 'orange', { dot: true }), 'da-tra': badge('\u0110\u00e3 tr\u1ea3 ph\u00f2ng', 'gray', { dot: true }),
    'chua-tt': badge('Ch\u01b0a thanh to\u00e1n', 'red', { dot: true }), 'da-tt': badge('\u0110\u00e3 thanh to\u00e1n', 'green', { dot: true }), 'cho-doi-soat': badge('Ch\u1edd \u0111\u1ed1i so\u00e1t', 'orange', { icon: 'clock' }), 'can-kiem-tra': badge('C\u1ea7n ki\u1ec3m tra', 'red', { icon: 'triangle-alert' }),
    'cho-duyet': badge('Ch\u1edd duy\u1ec7t', 'orange'), 'can-bo-sung': badge('C\u1ea7n b\u1ed5 sung', 'blue'), 'da-duyet': badge('\u0110\u00e3 duy\u1ec7t', 'green', { icon: 'circle-check' }), 'tu-choi': badge('T\u1eeb ch\u1ed1i', 'red'),
    'moi': badge('\u0110\u00e3 ti\u1ebfp nh\u1eadn', 'blue', { icon: 'hourglass' }), 'phan-cong': badge('\u0110\u00e3 ph\u00e2n c\u00f4ng', 'blue', { icon: 'user-check' }), 'dang-xu-ly': badge('\u0110ang x\u1eed l\u00fd', 'orange', { icon: 'clock' }), 'hoan-tat': badge('Ho\u00e0n t\u1ea5t', 'green', { icon: 'circle-check' }),
    'hieu-luc': badge('\u0110ang hi\u1ec7u l\u1ef1c', 'green', { dot: true }), 'cho-ban-giao': badge('Ch\u1edd b\u00e0n giao', 'orange', { dot: true }), 'ket-thuc': badge('\u0110\u00e3 k\u1ebft th\u00fac', 'gray', { dot: true }), 'gia-han': badge('Gia h\u1ea1n', 'blue', { dot: true }),
  }[s] || badge(s, 'gray'));

  App.boot = () => {
    const tok = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return location.hash.slice(1); } };
    // kh\u00f4ng c\u00f2n c\u1eeda sau ?as=admin / ?as=student: m\u1ecdi quy\u1ec1n ph\u1ea3i qua \u0111\u0103ng nh\u1eadp
    const start = () => { App.render(tok() || 'trang-chu'); if (tok()) { try { if (tok() !== App.route) history.replaceState(null, '', '#' + App.route); } catch (e) { /* sandbox */ } } };
    const fixUrl = () => { try { if (tok() !== App.route) history.replaceState(history.state, '', '#' + App.route); } catch (e) { /* sandbox */ } };
    const back = () => { const t = tok() || 'trang-chu'; if (t === App.route) return; App.render(t); fixUrl(); const y = (history.state && history.state.y) || 0; requestAnimationFrame(() => window.scrollTo(0, y)); };
    window.addEventListener('hashchange', back);
    window.addEventListener('popstate', back);
    try { history.scrollRestoration = 'manual'; } catch (e) { /* c\u0169 */ }
    start();
  };
})();
