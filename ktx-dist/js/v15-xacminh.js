/* v15 \u2013 X\u00e1c minh sinh vi\u00ean: giao di\u1ec7n.
   - B\u1ecf form "t\u1ea1o t\u00e0i kho\u1ea3n" t\u1ef1 khai. Sinh vi\u00ean ch\u1ec9 k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n c\u00f3 s\u1eb5n trong danh s\u00e1ch chu\u1ea9n c\u1ee7a tr\u01b0\u1eddng,
     b\u1eb1ng m\u00e3 g\u1eedi t\u1edbi email tr\u01b0\u1eddng / s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1 (dang-ky, quen-mat-khau, hop-thu-demo).
   - Ban qu\u1ea3n l\u00fd: trang "X\u00e1c minh" (ql-xac-minh) g\u1ed3m h\u00e0ng \u0111\u1ee3i c\u1ea7n x\u1eed l\u00fd, qu\u1ea7y \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng,
     danh s\u00e1ch chu\u1ea9n (nh\u1eadp t\u1ec7p c\u1ee7a Ph\u00f2ng \u0110\u00e0o t\u1ea1o) v\u00e0 nh\u1eadt k\u00fd.
   - Ch\u1ed1t ch\u1eb7n: kh\u00f4ng duy\u1ec7t h\u1ed3 s\u01a1 / ph\u00e2n gi\u01b0\u1eddng khi ch\u01b0a \u0111\u1ee7 c\u0103n c\u1ee9; kh\u00f4ng l\u1eadp bi\u00ean b\u1ea3n b\u00e0n giao (k\u00edch ho\u1ea1t
     quy\u1ec1n c\u01b0 tr\u00fa) khi ch\u01b0a \u0111\u1ed1i chi\u1ebfu CCCD v\u1edbi ng\u01b0\u1eddi th\u1eadt. */
(function () {
  // The SQL API owns authentication and verification. Keep the local prototype isolated.
  if (window.KTX_BACKEND_URL) return;
  const K = window.KTX, { esc, ic, sel, av } = App;
  const P = App.pages, V4 = App.v4;
  const b2 = K.pad2;
  const dmy = window.XMCore.dmy;

  const deviceId = () => {
    try {
      let d = localStorage.getItem('ktx-device');
      if (!d) { const b = new Uint8Array(12); crypto.getRandomValues(b); d = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem('ktx-device', d); }
      return d;
    } catch (e) { return 'web'; }
  };
  const XM = (App.XM = window.XMCore.create({
    db: () => K.db, save: K.save, now: () => Date.now(), crypto: window.crypto, deviceId,
    actor: () => { const s = K.db.session; return s && s.role === 'admin' ? 'Qu\u1ea3n tr\u1ecb vi\u00ean' : (s && s.id) || 'Kh\u00e1ch'; },
  }));
  const ensure = () => { XM.ensureState(); const p = XM.migrate(); XM.seedDemo(); return p; };
  ensure().catch(() => { /* m\u1eadt kh\u1ea9u c\u0169 ch\u01b0a b\u0103m \u0111\u01b0\u1ee3c s\u1ebd \u0111\u01b0\u1ee3c b\u0103m khi \u0111\u0103ng nh\u1eadp */ });
  const origReset = K.reset; K.reset = () => { origReset(); ensure().catch(() => {}); };

  // phi\u00ean \u0111\u0103ng nh\u1eadp kh\u00f4ng c\u00f2n h\u1ee3p l\u1ec7 (\u0111\u1ed5i m\u1eadt kh\u1ea9u, \u0111\u1eb7t l\u1ea1i, k\u00edch ho\u1ea1t l\u1ea1i) th\u00ec \u0111\u0103ng xu\u1ea5t
  const origRender = App.render;
  App.render = (tok) => {
    const s = K.db.session;
    if (s && !XM.sessionValid(s)) { K.db.session = null; K.save(); }
    return origRender(tok);
  };

  // ---------------------------------------------------------------- ti\u1ec7n \u00edch giao di\u1ec7n
  const xb = (txt, color, icon) => `<span class="badge b-${color}">${icon ? ic(icon) : ''}${txt}</span>`;
  const busy = (btn, on) => {
    if (!btn) return;
    if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.innerHTML = ic('loader-circle', 'xm-spin') + '\u0110ang x\u1eed l\u00fd...'; App.icons(btn); }
    else { btn.disabled = false; if (btn.dataset.html) { btn.innerHTML = btn.dataset.html; App.icons(btn); } }
  };
  const errBox = (root, id) => { const el = root.querySelector(id); return { show: (m) => { if (el) { el.textContent = m; el.hidden = false; } }, hide: () => { if (el) el.hidden = true; } }; };
  const sname = (sid) => (K.student(sid) || (XM.rosterOf(sid) || { name: sid })).name;
  const daysLeft = (iso) => Math.round((new Date(iso + 'T00:00:00') - new Date(window.XMCore.isoDate(Date.now()) + 'T00:00:00')) / 864e5);
  const notify = (sid, title, body) => { if (V4 && V4.notify) V4.notify(sid, title, body); };

  // b\u1ed1n k\u1ebft qu\u1ea3 x\u00e1c minh hi\u1ec3n th\u1ecb cho c\u1ea3 sinh vi\u00ean v\u00e0 c\u00e1n b\u1ed9
  const ACC = { 'email-truong': 'qua email tr\u01b0\u1eddng', 'sms-truong': 'qua SMS t\u1edbi s\u1ed1 trong h\u1ed3 s\u01a1', 'du-lieu-mau': '(d\u1eef li\u1ec7u m\u1eabu)' };
  const METHOD = { 'cccd-chip': 'CCCD g\u1eafn chip', vneid: '\u0110\u1ecbnh danh \u0111i\u1ec7n t\u1eed VNeID m\u1ee9c 2', 'ho-chieu': 'H\u1ed9 chi\u1ebfu (sinh vi\u00ean qu\u1ed1c t\u1ebf)', 'du-lieu-mau': 'D\u1eef li\u1ec7u m\u1eabu' };
  function rows(st, forStaff) {
    const a = st.account, r = st.roster, d = st.identity;
    const acc = a.state === 'linked' ? ['ok', '\u0110\u00e3 k\u00edch ho\u1ea1t ' + (ACC[a.method] || ''), a.at ? 'L\u00fac ' + a.at + (a.to ? ' \u00b7 ' + a.to : '') : '']
      : a.state === 'legacy' ? ['bad', 'T\u00e0i kho\u1ea3n c\u0169 ch\u01b0a li\u00ean k\u1ebft', 'T\u1ea1o khi h\u1ec7 th\u1ed1ng c\u00f2n cho t\u1ef1 khai th\u00f4ng tin. C\u1ea7n k\u00edch ho\u1ea1t l\u1ea1i qua email tr\u01b0\u1eddng.']
        : ['wait', 'Ch\u01b0a k\u00edch ho\u1ea1t', 'Sinh vi\u00ean ch\u01b0a nh\u1eadn m\u00e3 qua k\u00eanh ch\u00ednh th\u1ee9c c\u1ee7a tr\u01b0\u1eddng.'];
    const ros = r.state === 'matched' ? ['ok', 'Kh\u1edbp danh s\u00e1ch chu\u1ea9n', '\u0110\u1ee3t ' + r.rec.batch + ' \u00b7 hi\u1ec7u l\u1ef1c ' + dmy(r.rec.effective) + ' \u00b7 ' + r.studyLabel]
      : r.state === 'inactive' ? ['bad', 'T\u01b0 c\u00e1ch SV: ' + r.studyLabel, 'Theo \u0111\u1ee3t ' + r.rec.batch + ' (hi\u1ec7u l\u1ef1c ' + dmy(r.rec.effective) + ').']
        : r.state === 'mismatch' ? ['bad', 'C\u00f3 d\u1eef li\u1ec7u kh\u00e1c ngu\u1ed3n tr\u01b0\u1eddng', r.diffs.map((x) => x.label + ': t\u00e0i kho\u1ea3n \u201c' + x.mine + '\u201d, ngu\u1ed3n tr\u01b0\u1eddng \u201c' + x.school + '\u201d').join('; ')]
          : ['bad', 'Kh\u00f4ng c\u00f3 trong danh s\u00e1ch chu\u1ea9n', 'M\u00e3 sinh vi\u00ean kh\u00f4ng c\u00f3 trong danh s\u00e1ch do Ph\u00f2ng \u0110\u00e0o t\u1ea1o cung c\u1ea5p.'];
    const idv = d.state === 'verified' ? ['ok', '\u0110\u00e3 \u0111\u1ed1i chi\u1ebfu \u0111\u00fang ng\u01b0\u1eddi', (METHOD[d.method] || d.method || '') + (d.at ? ' \u00b7 ' + d.at : '') + (d.cccdLast4 ? ' \u00b7 CCCD \u2022\u2022\u2022\u2022 ' + d.cccdLast4 : '') + (forStaff && d.by ? ' \u00b7 ' + d.by : '')]
      : d.state === 'pending' ? [d.overdue || d.flag ? 'bad' : 'wait', d.flag ? '\u0110\u1ed1i chi\u1ebfu kh\u00f4ng kh\u1edbp nhi\u1ec1u l\u1ea7n' : d.overdue ? 'Qu\u00e1 h\u1ea1n \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng' : 'Ch\u1edd \u0111\u1ed1i chi\u1ebfu khi nh\u1eadn ph\u00f2ng', d.deadline ? 'H\u1ea1n: ' + dmy(d.deadline) + (forStaff ? '' : '. Mang CCCD g\u1eafn chip (ho\u1eb7c VNeID m\u1ee9c 2) \u0111\u1ebfn qu\u1ea7y Ban qu\u1ea3n l\u00fd t\u1ea7ng 1.') : '']
        : ['na', 'Ch\u01b0a \u0111\u1ebfn b\u01b0\u1edbc n\u00e0y', 'Th\u1ef1c hi\u1ec7n t\u1ea1i qu\u1ea7y khi nh\u1eadn ph\u00f2ng.'];
    const eli = st.eligible ? ['ok', '\u0110\u1ee7 c\u0103n c\u1ee9 x\u00e9t l\u01b0u tr\u00fa', 'Ban qu\u1ea3n l\u00fd x\u00e9t ch\u1ed7 \u1edf theo ch\u00ednh s\u00e1ch k\u00fd t\u00fac x\u00e1.'] : ['bad', 'Ch\u01b0a \u0111\u1ee7 c\u0103n c\u1ee9 x\u00e9t l\u01b0u tr\u00fa', st.reasons.join(' ')];
    return [['user-check', 'Quy\u1ec1n s\u1eed d\u1ee5ng t\u00e0i kho\u1ea3n', acc], ['database', 'Kh\u1edbp h\u1ed3 s\u01a1 c\u1ee7a tr\u01b0\u1eddng', ros], ['scan-face', 'X\u00e1c nh\u1eadn \u0111\u00fang ng\u01b0\u1eddi', idv], ['badge-check', '\u0110i\u1ec1u ki\u1ec7n x\u00e9t l\u01b0u tr\u00fa', eli]];
  }
  const STATE_IC = { ok: 'circle-check', bad: 'circle-alert', wait: 'clock', na: 'circle-dashed' };
  const statusGrid = (st, forStaff) => `<div class="xm-grid">${rows(st, forStaff).map(([i, t, [k, v, sub]]) => `<div class="xm-st ${k}"><span class="xm-ic">${ic(i)}</span><span><small>${t}</small><b>${ic(STATE_IC[k])}${esc(v)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}</span></div>`).join('')}</div>`;
  App.xmStatusCard = (sid, opts) => {
    opts = opts || {};
    const st = XM.status(sid);
    return `<div class="card pad xm-card-st"><div class="card-h"><h2 class="card-t" style="font-size:19px">${ic('shield-check')}${opts.title || 'Tr\u1ea1ng th\u00e1i x\u00e1c minh'}</h2>${opts.extra || ''}</div>${statusGrid(st, opts.staff)}</div>`;
  };

  // ======================================================================= TRANG C\u00d4NG KHAI
  const fsteps = (steps, cur) => `<div class="fsteps">${steps.map((s, i) => `<div class="${i + 1 === cur ? 'on' : ''}"><span class="stepnum ${i + 1 === cur ? 'on' : i + 1 < cur ? 'done' : ''}" style="width:42px;height:42px">${i + 1 < cur ? ic('check') : i + 1}</span>${s}</div>`).join('')}</div>`;
  const authPage = (o) => `<div class="auth-forgot xm-auth"><div class="art"></div>${App.brand(false)}<a href="#" class="back-link" data-go="trang-chu" style="top:36px;right:56px">${ic('arrow-left')}V\u1ec1 trang gi\u1edbi thi\u1ec7u</a>
    <div class="forgot-card"><img src="${K.A('ic_shieldmail')}" class="blend" alt=""><h2>${o.title}</h2><p class="sub">${o.sub}</p>
      <form id="${o.id}" novalidate>${o.form}<button type="button" class="btn btn-soft btn-block" data-go="dang-nhap" style="height:58px;font-weight:600;color:var(--blue-700)">${o.back || 'Quay l\u1ea1i \u0111\u0103ng nh\u1eadp'}</button></form>
      ${fsteps(o.steps, o.step)}${o.after || ''}</div></div>`;
  const demoNote = (kind) => `<div class="xm-demo">${ic('flask-conical')}<span><b>B\u1ea3n demo:</b> th\u01b0 v\u00e0 tin nh\u1eafn kh\u00f4ng \u0111\u01b0\u1ee3c g\u1eedi th\u1eadt. M\u1edf <a href="#" data-go="hop-thu-demo">H\u1ed9p th\u01b0 m\u00f4 ph\u1ecfng</a> \u0111\u1ec3 xem m\u00e3. ${kind === 'activate'
    ? 'C\u00f3 th\u1ec3 th\u1eed: <b>SV260401</b>, <b>SV260402</b>, <b>SV260406</b>, <b>SV260407</b> (email tr\u01b0\u1eddng d\u1ea1ng sv260401@st.dhna.edu.vn), <b>SV260404</b> (ch\u1ec9 c\u00f3 s\u1ed1 \u0111i\u1ec7n tho\u1ea1i 0987260404), <b>SV260403</b> (\u0111\u00e3 th\u00f4i h\u1ecdc), <b>SV260408</b> (b\u1ea3o l\u01b0u: k\u00edch ho\u1ea1t \u0111\u01b0\u1ee3c nh\u01b0ng ch\u01b0a \u0111\u01b0\u1ee3c x\u00e9t l\u01b0u tr\u00fa).'
    : 'T\u00e0i kho\u1ea3n m\u1eabu: <b>SV260001</b> (email tr\u01b0\u1eddng sv260001@st.dhna.edu.vn).'}</span></div>`;
  const pwFields = (prefix) => `<div class="field"><label for="${prefix}-pw" style="font-size:18px">M\u1eadt kh\u1ea9u m\u1edbi</label><div class="iwrap">${ic('lock-keyhole')}<input id="${prefix}-pw" type="password" class="input" autocomplete="new-password" placeholder="T\u1ed1i thi\u1ec3u ${XM.minLen()} k\u00fd t\u1ef1" maxlength="128"><button type="button" class="eye" aria-label="Hi\u1ec7n m\u1eadt kh\u1ea9u">${ic('eye')}</button></div><small class="muted" style="font-size:13.5px">Kh\u00f4ng d\u00f9ng m\u1eadt kh\u1ea9u ph\u1ed5 bi\u1ebfn (12345678, password\u2026), kh\u00f4ng ch\u1ee9a m\u00e3 sinh vi\u00ean.</small></div>
    <div class="field"><label for="${prefix}-pw2" style="font-size:18px">Nh\u1eadp l\u1ea1i m\u1eadt kh\u1ea9u</label><div class="iwrap">${ic('lock-keyhole')}<input id="${prefix}-pw2" type="password" class="input" autocomplete="new-password" maxlength="128"></div></div>`;

  // quy tr\u00ecnh 3 b\u01b0\u1edbc d\u00f9ng chung cho k\u00edch ho\u1ea1t v\u00e0 \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u
  function codeFlow(cfg) {
    return {
      title: cfg.title,
      render: () => {
        const st = App.state(cfg.key, { step: 1, input: '', msg: '', ticket: null, cd: 0 });
        let form;
        if (st.step === 1) form = `<div class="field"><label for="xf-in" style="font-size:18px">${cfg.inputLabel}</label><div class="iwrap">${ic(cfg.inputIcon)}<input id="xf-in" class="input" placeholder="${cfg.placeholder}" autocomplete="username" value="${esc(st.input)}" maxlength="80"></div></div>
          ${cfg.why}<p class="err" id="xf-err" hidden></p><button class="btn btn-red btn-block">${cfg.sendText} ${ic('arrow-right')}</button>`;
        else if (st.step === 2) form = `<div class="xm-info">${ic('mail-check')}<span>${esc(st.msg)}</span></div>
          <div class="field"><label for="xf-code" style="font-size:18px">M\u00e3 x\u00e1c nh\u1eadn</label><div class="iwrap">${ic('key-round')}<input id="xf-code" class="input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="Nh\u1eadp m\u00e3 g\u1ed3m 6 ch\u1eef s\u1ed1"></div><small class="muted" style="font-size:13.5px">M\u00e3 c\u00f3 hi\u1ec7u l\u1ef1c 10 ph\u00fat. Nh\u1eadp sai 5 l\u1ea7n, m\u00e3 s\u1ebd b\u1ecb h\u1ee7y.</small></div>
          <p class="err" id="xf-err" hidden></p><button class="btn btn-red btn-block">X\u00e1c nh\u1eadn m\u00e3 ${ic('arrow-right')}</button>
          <div class="xm-row"><button type="button" class="link" id="xf-resend">G\u1eedi l\u1ea1i m\u00e3</button><button type="button" class="link" id="xf-change">${cfg.changeText}</button></div>`;
        else form = `<div class="xm-info ok">${ic('circle-check')}<span>M\u00e3 \u0111\u00fang. ${cfg.pwIntro(st)}</span></div>${pwFields('xf')}<p class="err" id="xf-err" hidden></p><button class="btn btn-red btn-block">${cfg.doneText} ${ic('arrow-right')}</button>`;
        return authPage({ id: 'xf-form', title: cfg.heading, sub: cfg.sub[st.step - 1], form, steps: cfg.steps, step: st.step, after: st.step < 3 ? demoNote(cfg.purpose) : '' });
      },
      mount: (root) => {
        const st = App.st[cfg.key];
        const err = errBox(root, '#xf-err');
        const form = root.querySelector('#xf-form');
        const submitBtn = () => form.querySelector('button.btn-red');
        const resend = root.querySelector('#xf-resend');
        let timer = null;
        const paint = () => {
          if (!resend) return;
          const left = Math.max(0, Math.ceil((st.cd - Date.now()) / 1000));
          resend.disabled = left > 0; resend.textContent = left > 0 ? 'G\u1eedi l\u1ea1i m\u00e3 sau ' + left + ' gi\u00e2y' : 'G\u1eedi l\u1ea1i m\u00e3';
          if (!left && timer) { clearInterval(timer); timer = null; }
        };
        if (resend) { paint(); if (st.cd > Date.now()) timer = setInterval(paint, 1000); }
        App.cleanup = () => { if (timer) clearInterval(timer); };
        const send = (input) => {
          const r = XM.requestCode(cfg.purpose, input);
          if (!r.ok) return r;
          st.input = input; st.msg = r.message; st.step = 2; st.cd = Date.now() + (r.retryIn ? r.retryIn * 1000 : XM.CFG.resendCooldownMs);
          return r;
        };
        form.onsubmit = async (e) => {
          e.preventDefault(); err.hide();
          if (st.busy) return;
          if (st.step === 1) {
            const r = send(root.querySelector('#xf-in').value.trim());
            if (!r.ok) return err.show(r.message);
            App.refresh();
          } else if (st.step === 2) {
            const r = XM.verifyCode(cfg.purpose, st.input, root.querySelector('#xf-code').value);
            if (!r.ok) { err.show(r.message); root.querySelector('#xf-code').select(); return; }
            st.ticket = r.ticket; st.sid = r.sid; st.step = 3; App.refresh();
          } else {
            const p1 = root.querySelector('#xf-pw').value, p2 = root.querySelector('#xf-pw2').value;
            if (p1 !== p2) return err.show('M\u1eadt kh\u1ea9u nh\u1eadp l\u1ea1i kh\u00f4ng kh\u1edbp.');
            st.busy = true; busy(submitBtn(), true);
            let r;
            try { r = await cfg.complete(st.ticket, p1); } catch (ex) { r = { ok: false, message: 'Kh\u00f4ng x\u1eed l\u00fd \u0111\u01b0\u1ee3c y\u00eau c\u1ea7u: ' + ex.message }; } finally { st.busy = false; }
            if (!r.ok) {
              if (r.error === 'ticket' || r.error === 'already') { App.st[cfg.key] = null; App.toast(r.message, 'err'); return App.go(r.error === 'already' ? 'dang-nhap' : cfg.route); }
              busy(submitBtn(), false); return err.show(r.message);
            }
            App.st[cfg.key] = null;
            cfg.onDone(r);
          }
        };
        if (resend) resend.onclick = () => { if (st.cd > Date.now()) return; const r = send(st.input); if (!r.ok) return err.show(r.message); App.toast('\u0110\u00e3 g\u1eedi l\u1ea1i y\u00eau c\u1ea7u. Ki\u1ec3m tra th\u01b0 m\u1edbi nh\u1ea5t.'); App.refresh(); };
        const ch = root.querySelector('#xf-change'); if (ch) ch.onclick = () => { st.step = 1; st.msg = ''; App.refresh(); };
        const first = root.querySelector('#xf-in, #xf-code, #xf-pw'); if (first) first.focus({ preventScroll: true });
      },
    };
  }

  P['dang-ky'] = codeFlow({
    key: 'act', purpose: 'activate', route: 'dang-ky', title: 'K\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n', heading: 'K\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n',
    sub: ['B\u01b0\u1edbc \u0111\u1ea7u ti\u00ean \u0111\u1ec3 \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa: k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n sinh vi\u00ean \u0111\u00e3 c\u00f3 trong danh s\u00e1ch c\u1ee7a tr\u01b0\u1eddng.', 'Nh\u1eadp m\u00e3 x\u00e1c nh\u1eadn \u0111\u00e3 g\u1eedi t\u1edbi email tr\u01b0\u1eddng ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1 c\u1ee7a b\u1ea1n.', 'T\u1ea1o m\u1eadt kh\u1ea9u \u0111\u1ec3 \u0111\u0103ng nh\u1eadp c\u1ed5ng k\u00fd t\u00fac x\u00e1.'],
    steps: ['Nh\u1eadp m\u00e3 sinh vi\u00ean', 'Nh\u1eadp m\u00e3 x\u00e1c nh\u1eadn', '\u0110\u1eb7t m\u1eadt kh\u1ea9u'],
    inputLabel: 'M\u00e3 sinh vi\u00ean', inputIcon: 'graduation-cap', placeholder: 'V\u00ed d\u1ee5: SV260401', sendText: 'G\u1eedi m\u00e3 k\u00edch ho\u1ea1t', changeText: 'Nh\u1eadp m\u00e3 sinh vi\u00ean kh\u00e1c',
    why: `<div class="xm-why">${ic('shield-check')}<span><b>V\u00ec sao kh\u00f4ng c\u00f3 \u00f4 nh\u1eadp email?</b> \u0110\u1ec3 kh\u00f4ng ai m\u1ea1o danh \u0111\u01b0\u1ee3c b\u1ea1n, m\u00e3 k\u00edch ho\u1ea1t ch\u1ec9 \u0111\u01b0\u1ee3c g\u1eedi t\u1edbi email tr\u01b0\u1eddng ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1 nh\u1eadp h\u1ecdc do nh\u00e0 tr\u01b0\u1eddng qu\u1ea3n l\u00fd. T\u00e2n sinh vi\u00ean ch\u01b0a c\u00f3 m\u00e3 sinh vi\u00ean, ho\u1eb7c kh\u00f4ng nh\u1eadn \u0111\u01b0\u1ee3c m\u00e3 sau 5 ph\u00fat, vui l\u00f2ng li\u00ean h\u1ec7 Ban qu\u1ea3n l\u00fd: <b>${esc(K.db.general.hotline)}</b>.</span></div>`,
    pwIntro: (st) => '\u0110\u1eb7t m\u1eadt kh\u1ea9u cho t\u00e0i kho\u1ea3n <b>' + esc(st.sid || st.input) + '</b>.',
    doneText: 'Ho\u00e0n t\u1ea5t k\u00edch ho\u1ea1t',
    complete: (ticket, pw) => XM.completeActivation(ticket, pw),
    onDone: (r) => {
      K.db.session = Object.assign({}, r.session, { temp: true });
      try { sessionStorage.setItem('ktx-alive', '1'); } catch (e) { /* ignore */ }
      K.save();
      App.toast('K\u00edch ho\u1ea1t th\u00e0nh c\u00f4ng. Ch\u00e0o m\u1eebng b\u1ea1n \u0111\u1ebfn v\u1edbi c\u1ed5ng k\u00fd t\u00fac x\u00e1!');
      const next = App.pendingRoute; App.pendingRoute = null;
      App.go(next && next.startsWith('sv-') ? next : 'sv-tong-quan');
    },
  });
  P['quen-mat-khau'] = codeFlow({
    key: 'forgot', purpose: 'reset', route: 'quen-mat-khau', title: 'Kh\u00f4i ph\u1ee5c m\u1eadt kh\u1ea9u', heading: 'Qu\u00ean m\u1eadt kh\u1ea9u?',
    sub: ['Nh\u1eadp m\u00e3 sinh vi\u00ean ho\u1eb7c email. M\u00e3 \u0111\u1eb7t l\u1ea1i ch\u1ec9 \u0111\u01b0\u1ee3c g\u1eedi t\u1edbi email tr\u01b0\u1eddng ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1 c\u1ee7a b\u1ea1n.', 'Nh\u1eadp m\u00e3 x\u00e1c nh\u1eadn \u0111\u00e3 g\u1eedi t\u1edbi email tr\u01b0\u1eddng ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1.', 'T\u1ea1o m\u1eadt kh\u1ea9u m\u1edbi cho t\u00e0i kho\u1ea3n c\u1ee7a b\u1ea1n.'],
    steps: ['Nh\u1eadp t\u00e0i kho\u1ea3n', 'Nh\u1eadp m\u00e3 x\u00e1c nh\u1eadn', '\u0110\u1eb7t m\u1eadt kh\u1ea9u m\u1edbi'],
    inputLabel: 'M\u00e3 sinh vi\u00ean ho\u1eb7c email', inputIcon: 'mail', placeholder: 'V\u00ed d\u1ee5: SV260001', sendText: 'G\u1eedi m\u00e3 \u0111\u1eb7t l\u1ea1i', changeText: 'Nh\u1eadp t\u00e0i kho\u1ea3n kh\u00e1c',
    why: '',
    pwIntro: () => '\u0110\u1eb7t m\u1eadt kh\u1ea9u m\u1edbi. Sau khi \u0111\u1ed5i, m\u1ecdi phi\u00ean \u0111\u0103ng nh\u1eadp c\u0169 s\u1ebd b\u1ecb \u0111\u0103ng xu\u1ea5t.',
    doneText: '\u0110\u1eb7t m\u1eadt kh\u1ea9u m\u1edbi',
    complete: (ticket, pw) => XM.completeReset(ticket, pw),
    onDone: (r) => { App.st.login = { role: 'student', id: r.sid }; App.toast('\u0110\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u th\u00e0nh c\u00f4ng. H\u00e3y \u0111\u0103ng nh\u1eadp b\u1eb1ng m\u1eadt kh\u1ea9u m\u1edbi.'); App.go('dang-nhap'); },
  });

  // h\u1ed9p th\u01b0 m\u00f4 ph\u1ecfng: thay cho email / SMS th\u1eadt trong b\u1ea3n demo
  P['hop-thu-demo'] = {
    title: 'H\u1ed9p th\u01b0 m\u00f4 ph\u1ecfng',
    render: () => {
      const st = App.state('mbox', { addr: '' });
      const list = st.addr ? XM.inbox(st.addr) : [];
      const item = (m) => `<article class="xm-mail ${m.code ? 'has-code' : ''}"><header><span class="xm-ch">${ic(m.channel === 'sms' ? 'smartphone' : 'mail')}${m.channel === 'sms' ? 'SMS' : 'Email'}</span><b>${esc(m.subject)}</b><small>${esc(m.at)}</small></header><p>${esc(m.body)}</p>${m.code ? `<div class="xm-code"><span>${esc(m.code)}</span><button type="button" class="btn btn-sm btn-outline" data-copy="${esc(m.code)}">${ic('copy')}Sao ch\u00e9p</button></div>` : ''}</article>`;
      return `${App.pubHeader('hop-thu-demo')}<section class="pbanner"><img class="art" src="${K.A('bn_giaitrinh')}" alt=""><div class="pbanner-in">${App.crumb([['Trang ch\u1ee7', 'trang-chu'], 'H\u1ed9p th\u01b0 m\u00f4 ph\u1ecfng'])}<h1>H\u1ed9p th\u01b0 m\u00f4 ph\u1ecfng</h1><p>B\u1ea3n demo kh\u00f4ng g\u1eedi email hay SMS th\u1eadt. Th\u01b0 g\u1eedi t\u1edbi email tr\u01b0\u1eddng v\u00e0 tin nh\u1eafn t\u1edbi s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1 \u0111\u01b0\u1ee3c l\u01b0u t\u1ea1i \u0111\u00e2y.</p></div></section>
        <div class="gpage"><div class="grid resp-1" style="grid-template-columns:400px 1fr;gap:18px;align-items:start">
          <form class="card pad" id="mb-f" novalidate><h3 class="card-t" style="font-size:20px">${ic('inbox')}M\u1edf h\u1ed9p th\u01b0</h3>
            <div class="field" style="margin-top:14px"><label for="mb-addr">Email ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i <span class="req">*</span></label><div class="iwrap">${ic('at-sign')}<input id="mb-addr" class="input" placeholder="sv260401@st.dhna.edu.vn" value="${esc(st.addr)}"></div></div>
            <p class="err" id="mb-err" hidden></p><button class="btn btn-red btn-block" style="margin-top:14px">${ic('mail-open')}M\u1edf h\u1ed9p th\u01b0</button>
            <div class="xm-warn" style="margin-top:14px">${ic('triangle-alert')}<span>Trang n\u00e0y ch\u1ec9 c\u00f3 trong b\u1ea3n demo. Khi v\u1eadn h\u00e0nh th\u1eadt, m\u00e3 \u0111\u01b0\u1ee3c g\u1eedi qua email/SMS v\u00e0 ch\u1ec9 ch\u1ee7 h\u1ed9p th\u01b0 m\u1edbi \u0111\u1ecdc \u0111\u01b0\u1ee3c. Kh\u00f4ng bao gi\u1edd cung c\u1ea5p m\u00e3 cho ng\u01b0\u1eddi kh\u00e1c.</span></div>
            <p class="muted small" style="margin-top:10px">\u0110\u1ecba ch\u1ec9 email tr\u01b0\u1eddng c\u00f3 d\u1ea1ng <b>m\u00e3 sinh vi\u00ean vi\u1ebft th\u01b0\u1eddng</b>@st.dhna.edu.vn.</p></form>
          <div class="card pad">${st.addr ? `<h3 class="card-t" style="font-size:20px">${ic('mail')}${esc(st.addr)} <small class="muted" style="font-weight:400">(${list.length} th\u01b0)</small></h3><div class="xm-mails">${list.map(item).join('') || '<div class="empty14">' + ic('inbox') + '<p>H\u1ed9p th\u01b0 tr\u1ed1ng.</p></div>'}</div>${list.length ? '<button class="btn btn-outline" id="mb-reload" style="margin-top:12px">' + ic('refresh-cw') + 'T\u1ea3i l\u1ea1i</button>' : ''}`
        : `<div class="empty14">${ic('inbox')}<p>Nh\u1eadp email ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i \u0111\u1ec3 xem th\u01b0.</p></div>`}</div></div></div>${App.pubFooter()}`;
    },
    mount: (root) => {
      const st = App.st.mbox;
      App.bindPubNav(root); if (App.bindFooter) App.bindFooter(root);
      root.querySelector('#mb-f').onsubmit = (e) => {
        e.preventDefault(); const a = root.querySelector('#mb-addr').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a) && !/^0\d{9}$/.test(a.replace(/[\s.]/g, ''))) return errBox(root, '#mb-err').show('Nh\u1eadp email ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i 10 ch\u1eef s\u1ed1.');
        st.addr = a; App.refresh();
      };
      const rl = root.querySelector('#mb-reload'); if (rl) rl.onclick = () => App.refresh();
      root.querySelectorAll('[data-copy]').forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); App.toast('\u0110\u00e3 sao ch\u00e9p m\u00e3'); } catch (e) { App.toast('Kh\u00f4ng sao ch\u00e9p \u0111\u01b0\u1ee3c. H\u00e3y ch\u1ecdn v\u00e0 sao ch\u00e9p th\u1ee7 c\u00f4ng.', 'err'); } });
    },
  };

  // ======================================================================= SINH VI\u00caN
  // ch\u1eb7n \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa khi ch\u01b0a \u0111\u1ee7 c\u0103n c\u1ee9
  const regPage = P['sv-dang-ky-luu-tru'];
  const gate = (u, g) => App.shell({ role: 'student', active: 'sv-ho-so', logo: 'inline', notif: 'dot', search: 'T\u00ecm d\u1ecbch v\u1ee5, th\u00f4ng b\u00e1o, h\u01b0\u1edbng d\u1eabn...', foot: 'illus', sbw: 262 }, `${App.phead({ cls: 'compact', crumb: [['Trang ch\u1ee7', 'sv-tong-quan'], ['L\u01b0u tr\u00fa', 'sv-ho-so'], '\u0110\u0103ng k\u00fd l\u01b0u tr\u00fa'], title: '\u0110\u0103ng k\u00fd l\u01b0u tr\u00fa', desc: 'H\u1ed3 s\u01a1 c\u1ee7a b\u1ea1n c\u1ea7n \u0111\u1ee7 c\u0103n c\u1ee9 tr\u01b0\u1edbc khi g\u1eedi \u0111\u0103ng k\u00fd.' })}
    <div class="card pad xm-gate"><span class="amen-ic red">${ic('shield-alert')}</span><div><h2 style="font-size:22px">Ch\u01b0a th\u1ec3 g\u1eedi \u0111\u0103ng k\u00fd l\u01b0u tr\u00fa</h2><ul>${g.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="row" style="flex-wrap:wrap;margin-top:14px">${g.status.account.state !== 'linked' ? `<button class="btn btn-red" data-xm-relink>${ic('mail-check')}K\u00edch ho\u1ea1t l\u1ea1i qua email tr\u01b0\u1eddng</button>` : ''}${g.status.roster.state === 'mismatch' || g.status.roster.state === 'inactive' || g.status.roster.state === 'not-found' ? `<button class="btn btn-outline" data-go="sv-ho-tro">${ic('message-square')}G\u1eedi y\u00eau c\u1ea7u \u0111i\u1ec1u ch\u1ec9nh</button>` : ''}<button class="btn btn-outline" data-go="sv-tong-quan">V\u1ec1 trang t\u1ed5ng quan</button></div></div></div>
    ${App.xmStatusCard(u.id)}`);
  P['sv-dang-ky-luu-tru'] = {
    role: 'student', title: regPage.title,
    render: (p) => { const u = K.me(); if (!u.room) { const g = XM.canApply(u.id); if (!g.ok) return gate(u, g); } return regPage.render(p); },
    mount: (root, p) => {
      const u = K.me();
      if (root.querySelector('.xm-gate')) {
        const rl = root.querySelector('[data-xm-relink]');
        if (rl) rl.onclick = () => { App.st.act = { step: 1, input: u.id, msg: '', ticket: null, cd: 0 }; App.go('dang-ky'); };
        return;
      }
      if (regPage.mount) regPage.mount(root, p);
      // ki\u1ec3m tra l\u1ea1i ngay l\u00fac g\u1eedi (tr\u1ea1ng th\u00e1i c\u00f3 th\u1ec3 \u0111\u1ed5i khi trang \u0111ang m\u1edf)
      const send = root.querySelector('#r-send');
      if (send && send.onclick) { const orig = send.onclick; send.onclick = (e) => { const g = XM.canApply(u.id); if (!g.ok) { App.toast(g.reasons[0], 'err'); return App.refresh(); } return orig.call(send, e); }; }
    },
  };
  // th\u1ebb tr\u1ea1ng th\u00e1i x\u00e1c minh trong trang h\u1ed3 s\u01a1 l\u01b0u tr\u00fa
  const hs = P['sv-ho-so']; const hsRender = hs.render;
  hs.render = (p) => {
    const html = hsRender(p); const u = K.me(); const nav = V4 && V4.stayNav ? V4.stayNav('sv-ho-so') : '';
    if (!u || !nav || !html.includes(nav)) return html;
    return html.replace(nav, nav + App.xmStatusCard(u.id));
  };

  // ======================================================================= BAN QU\u1ea2N L\u00dd
  const addNav = (nav, after, item) => { if (!nav || nav.some((x) => x[0] === item[0])) return; const i = nav.findIndex((x) => x[0] === after); nav.splice(i < 0 ? nav.length - 1 : i + 1, 0, item); };
  addNav(App.QL_NAV, 'ql-sinh-vien', ['ql-xac-minh', 'X\u00e1c minh', 'badge-check']);

  // ch\u1eb7n ph\u00e2n gi\u01b0\u1eddng cho ng\u01b0\u1eddi ch\u01b0a \u0111\u1ee7 c\u0103n c\u1ee9; sau khi ph\u00e2n gi\u01b0\u1eddng m\u1edbi th\u00ec chuy\u1ec3n sang ch\u1edd \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng
  const origAssign = App.assignBed;
  App.assignBed = (s, code, bed, term, transferId, moveIn) => {
    const sameBed = !!(s && s.room === code && Number(s.bed) === Number(bed) && s.status === 'dang-o');
    if (s && !sameBed) {
      const g = XM.canApply(s.id);
      if (!g.ok) { App.toast('Ch\u01b0a th\u1ec3 ph\u00e2n gi\u01b0\u1eddng cho ' + s.name + ': ' + g.reasons[0], 'err'); return false; }
    }
    const ok = origAssign(s, code, bed, term, transferId, moveIn);
    if (ok && s && !sameBed && !XM.identityOk(s.id)) {
      const app = (K.db.applications || []).filter((a) => a.student === s.id && a.status === 'da-duyet').pop();
      const idv = XM.markApproved(s.id, { id: app && app.id, moveIn: moveIn || (app && app.moveIn) });
      if (app && !app.history.some((h) => h.t === 'Ch\u1edd \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng')) app.history.push({ t: 'Ch\u1edd \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng', d: K.now(), s: 'Mang CCCD g\u1eafn chip \u0111\u1ebfn qu\u1ea7y Ban qu\u1ea3n l\u00fd tr\u01b0\u1edbc ' + dmy(idv.deadline) + ' \u0111\u1ec3 nh\u1eadn ph\u00f2ng.' });
      notify(s.id, 'Mang CCCD \u0111\u1ebfn nh\u1eadn ph\u00f2ng tr\u01b0\u1edbc ' + dmy(idv.deadline), 'Ch\u1ed7 \u1edf c\u1ee7a b\u1ea1n t\u1ea1i gi\u01b0\u1eddng ' + b2(bed) + ' ph\u00f2ng ' + code + ' \u0111ang \u0111\u01b0\u1ee3c gi\u1eef. Vui l\u00f2ng mang CCCD g\u1eafn chip (ho\u1eb7c t\u00e0i kho\u1ea3n VNeID m\u1ee9c 2) \u0111\u1ebfn qu\u1ea7y Ban qu\u1ea3n l\u00fd t\u1ea7ng 1 tr\u01b0\u1edbc ng\u00e0y ' + dmy(idv.deadline) + ' \u0111\u1ec3 c\u00e1n b\u1ed9 \u0111\u1ed1i chi\u1ebfu v\u00e0 b\u00e0n giao ph\u00f2ng. Qu\u00e1 h\u1ea1n, ch\u1ed7 gi\u1eef c\u00f3 th\u1ec3 b\u1ecb h\u1ee7y.');
      K.save();
    }
    return ok;
  };

  // b\u1ea3ng k\u1ebft qu\u1ea3 x\u00e1c minh trong trang duy\u1ec7t h\u1ed3 s\u01a1
  App.xmAppPanel = (a) => {
    if (!a || a.kind === 'checkout') return '';
    const st = XM.status(a.student);
    return `<div class="card xm-panel"><div class="card-h" style="padding:0 0 10px"><h3 style="font-size:19px">${ic('shield-check')}K\u1ebft qu\u1ea3 x\u00e1c minh</h3>${st.eligible ? xb('\u0110\u1ee7 c\u0103n c\u1ee9', 'green', 'circle-check') : xb('Ch\u01b0a \u0111\u1ee7 c\u0103n c\u1ee9', 'red', 'circle-alert')}</div>${statusGrid(st, true)}
      ${st.roster.state === 'mismatch' ? `<div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" data-xm-adopt="${esc(a.student)}">${ic('refresh-cw')}C\u1eadp nh\u1eadt t\u00e0i kho\u1ea3n theo ngu\u1ed3n tr\u01b0\u1eddng</button><small class="muted">Ch\u1ec9 l\u00e0m khi \u0111\u00e3 x\u00e1c nh\u1eadn v\u1edbi Ph\u00f2ng \u0110\u00e0o t\u1ea1o.</small></div>` : ''}</div>`;
  };
  App.xmBlocked = (a, reasons) => App.modal({ title: 'Ch\u01b0a th\u1ec3 duy\u1ec7t h\u1ed3 s\u01a1 ' + esc(a.id), body: `<p style="margin-bottom:10px">H\u1ed3 s\u01a1 c\u1ee7a <b>${esc(sname(a.student))}</b> (${esc(a.student)}) ch\u01b0a \u0111\u1ee7 c\u0103n c\u1ee9:</p><ul class="xm-list">${reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p class="muted small" style="margin-top:10px">C\u00f3 th\u1ec3 y\u00eau c\u1ea7u sinh vi\u00ean b\u1ed5 sung, chuy\u1ec3n Ph\u00f2ng \u0110\u00e0o t\u1ea1o x\u00e1c nh\u1eadn, ho\u1eb7c t\u1eeb ch\u1ed1i h\u1ed3 s\u01a1 k\u00e8m l\u00fd do.</p>`,
    foot: `<button class="btn btn-outline" data-x>\u0110\u00f3ng</button><button class="btn btn-red" data-ok>${ic('badge-check')}M\u1edf trang X\u00e1c minh</button>`, onMount: (el, close) => { el.querySelector('[data-ok]').onclick = () => { close(); App.st.xm = Object.assign(App.st.xm || {}, { tab: 'queue' }); App.go('ql-xac-minh'); }; } });
  const apMount = P['ql-ho-so'].mount;
  P['ql-ho-so'].mount = (root) => {
    apMount(root);
    root.querySelectorAll('[data-xm-adopt]').forEach((b) => b.onclick = () => App.confirm('C\u1eadp nh\u1eadt theo ngu\u1ed3n tr\u01b0\u1eddng', 'Thay h\u1ecd t\u00ean, khoa, l\u1edbp tr\u00ean t\u00e0i kho\u1ea3n <b>' + esc(b.dataset.xmAdopt) + '</b> b\u1eb1ng th\u00f4ng tin trong danh s\u00e1ch chu\u1ea9n c\u1ee7a tr\u01b0\u1eddng? Thao t\u00e1c \u0111\u01b0\u1ee3c ghi nh\u1eadt k\u00fd.', 'C\u1eadp nh\u1eadt', () => { const r = XM.adoptRoster(b.dataset.xmAdopt, 'Qu\u1ea3n tr\u1ecb vi\u00ean'); App.toast(r.ok ? '\u0110\u00e3 c\u1eadp nh\u1eadt theo ngu\u1ed3n tr\u01b0\u1eddng' : r.message, r.ok ? 'ok' : 'err'); App.refresh(); }));
  };

  // ----------------------------------------------------------- \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng (d\u00f9ng \u1edf qu\u1ea7y v\u00e0 khi b\u00e0n giao)
  App.xmCheckinModal = (sid, onDone) => {
    const s = K.student(sid); const rec = XM.rosterOf(sid);
    if (!s) return App.toast('Kh\u00f4ng t\u00ecm th\u1ea5y sinh vi\u00ean ' + sid, 'err');
    const idv = (s.verify && s.verify.identity) || {};
    const c = (K.db.contracts || []).find((x) => x.student === sid && x.status !== 'ket-thuc');
    App.modal({ title: '\u0110\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng \u00b7 ' + esc(s.name), wide: true,
      body: `<div class="xm-ck-head">${av(s.avatar, 64)}<div><b>${esc(s.name)}</b><small>${esc(s.id)}${s.room ? ' \u00b7 Ph\u00f2ng ' + esc(s.room) + ' \u00b7 Gi\u01b0\u1eddng ' + b2(s.bed) : ''}${idv.deadline ? ' \u00b7 H\u1ea1n ' + dmy(idv.deadline) : ''}</small>${rec ? `<small>Ngu\u1ed3n tr\u01b0\u1eddng: ${esc(rec.name)} \u00b7 ${esc(window.XMCore.STUDY[rec.studyStatus] || rec.studyStatus)} \u00b7 CCCD ${rec.cccdLast4 ? '\u2022\u2022\u2022\u2022 ' + esc(rec.cccdLast4) : 'ch\u01b0a c\u00f3'}</small>` : '<small class="xm-bad-t">Kh\u00f4ng c\u00f3 trong danh s\u00e1ch chu\u1ea9n</small>'}</div></div>
        <div class="xm-steps"><div><span>1</span>\u0110\u1ecdc chip CCCD b\u1eb1ng \u0111\u1ea7u \u0111\u1ecdc NFC (ho\u1eb7c qu\u00e9t QR t\u00e0i kho\u1ea3n VNeID m\u1ee9c 2). H\u1ec7 th\u1ed1ng ki\u1ec3m tra ch\u1eef k\u00fd s\u1ed1 c\u1ee7a chip.</div><div><span>2</span>So khu\u00f4n m\u1eb7t ng\u01b0\u1eddi \u0111\u1ee9ng tr\u01b0\u1edbc qu\u1ea7y v\u1edbi \u1ea3nh l\u01b0u trong chip, kh\u00f4ng d\u00f9ng \u1ea3nh do sinh vi\u00ean t\u1ef1 n\u1ed9p.</div><div><span>3</span>H\u1ec7 th\u1ed1ng so s\u1ed1 CCCD, h\u1ecd t\u00ean, ng\u00e0y sinh v\u1edbi h\u1ed3 s\u01a1 c\u1ee7a tr\u01b0\u1eddng.</div></div>
        <div class="xm-demo" style="margin:12px 0">${ic('flask-conical')}<span><b>B\u1ea3n demo:</b> ch\u01b0a n\u1ed1i \u0111\u1ea7u \u0111\u1ecdc th\u1eadt. <button type="button" class="link" data-chip="self">M\u00f4 ph\u1ecfng chip c\u1ee7a ch\u00ednh sinh vi\u00ean</button> \u00b7 <button type="button" class="link" data-chip="other">M\u00f4 ph\u1ecfng CCCD c\u1ee7a ng\u01b0\u1eddi kh\u00e1c</button></span></div>
        <div class="grid g3" style="gap:12px"><div class="field"><label for="ck-cccd">S\u1ed1 CCCD (\u0111\u1ecdc t\u1eeb chip)</label><input id="ck-cccd" class="input" inputmode="numeric" maxlength="12" autocomplete="off"></div><div class="field"><label for="ck-name">H\u1ecd v\u00e0 t\u00ean (\u0111\u1ecdc t\u1eeb chip)</label><input id="ck-name" class="input" autocomplete="off"></div><div class="field"><label for="ck-dob">Ng\u00e0y sinh (\u0111\u1ecdc t\u1eeb chip)</label><input id="ck-dob" type="date" class="input"></div></div>
        <div class="field" style="margin-top:12px"><label for="ck-method">Ph\u01b0\u01a1ng th\u1ee9c</label>${sel('ck-method', [['cccd-chip', 'CCCD g\u1eafn chip (\u0111\u1ea7u \u0111\u1ecdc NFC)'], ['vneid', 'T\u00e0i kho\u1ea3n \u0111\u1ecbnh danh \u0111i\u1ec7n t\u1eed VNeID m\u1ee9c 2'], ['ho-chieu', 'H\u1ed9 chi\u1ebfu (sinh vi\u00ean qu\u1ed1c t\u1ebf)']], 'cccd-chip')}</div>
        <label class="check" style="margin-top:12px;display:flex"><input type="checkbox" id="ck-chip">Chip \u0111\u1ecdc \u0111\u01b0\u1ee3c v\u00e0 ch\u1eef k\u00fd s\u1ed1 c\u1ee7a chip h\u1ee3p l\u1ec7</label>
        <label class="check" style="margin-top:8px;display:flex"><input type="checkbox" id="ck-face">T\u00f4i \u0111\u00e3 so khu\u00f4n m\u1eb7t ng\u01b0\u1eddi nh\u1eadn ph\u00f2ng v\u1edbi \u1ea3nh trong chip v\u00e0 th\u1ea5y kh\u1edbp</label>
        <div id="ck-res" style="margin-top:12px"></div>`,
      foot: `<button class="btn btn-outline" data-x>H\u1ee7y</button><button class="btn btn-red" data-ok>${ic('scan-face')}X\u00e1c nh\u1eadn \u0111\u1ed1i chi\u1ebfu</button>`,
      onMount: (el, close) => {
        const q = (x) => el.querySelector(x);
        el.querySelectorAll('[data-chip]').forEach((b) => b.onclick = () => {
          const self = b.dataset.chip === 'self';
          let who = sid;
          if (!self) { const others = K.db.students.filter((x) => x.id !== sid && x.status === 'dang-o'); who = others[Math.floor(Math.random() * others.length)].id; }
          const w = K.student(who); const fr = window.XMCore.FRESH.find((f) => f[0] === who);
          const idn = window.XMCore.demoIdentity(who, fr ? fr[2] : w && w.gender);
          const wr = XM.rosterOf(who);
          q('#ck-cccd').value = idn.cccd; q('#ck-name').value = wr ? wr.name : w.name; q('#ck-dob').value = idn.dob;
          q('#ck-chip').checked = true;
        });
        q('[data-ok]').onclick = () => {
          const r = XM.checkIn(sid, { cccd: q('#ck-cccd').value, name: q('#ck-name').value, dob: q('#ck-dob').value, method: q('#ck-method').value, chipOk: q('#ck-chip').checked, faceOk: q('#ck-face').checked }, 'Qu\u1ea3n tr\u1ecb vi\u00ean');
          if (r.ok) {
            close();
            App.toast(r.already ? 'Sinh vi\u00ean \u0111\u00e3 \u0111\u01b0\u1ee3c \u0111\u1ed1i chi\u1ebfu tr\u01b0\u1edbc \u0111\u00f3.' : '\u0110\u1ed1i chi\u1ebfu kh\u1edbp. \u0110\u00e3 x\u00e1c nh\u1eadn \u0111\u00fang ng\u01b0\u1eddi nh\u1eadn ph\u00f2ng.');
            if (!r.already) notify(sid, '\u0110\u00e3 x\u00e1c nh\u1eadn nh\u1eadn ph\u00f2ng', 'Ban qu\u1ea3n l\u00fd \u0111\u00e3 \u0111\u1ed1i chi\u1ebfu CCCD c\u1ee7a b\u1ea1n t\u1ea1i qu\u1ea7y. H\u00e3y ho\u00e0n t\u1ea5t bi\u00ean b\u1ea3n b\u00e0n giao t\u00e0i s\u1ea3n v\u1edbi c\u00e1n b\u1ed9.');
            K.save();
            return onDone ? onDone(c) : App.refresh();
          }
          q('#ck-res').innerHTML = `<div class="xm-res bad">${ic('circle-alert')}<div><b>${r.error === 'mismatch' ? 'Kh\u00f4ng kh\u1edbp, ch\u01b0a giao ph\u00f2ng' : 'Ch\u01b0a \u0111\u1ee7 th\u00f4ng tin'}</b><ul>${r.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${r.flagged ? '<p>H\u1ed3 s\u01a1 \u0111\u00e3 \u0111\u01b0\u1ee3c g\u1eafn c\u1edd nghi v\u1ea5n v\u00e0 chuy\u1ec3n v\u00e0o h\u00e0ng \u0111\u1ee3i c\u1ea7n x\u00e1c minh.</p>' : ''}</div></div>`;
          App.icons(q('#ck-res'));
        };
      } });
  };
  // kh\u00f4ng l\u1eadp bi\u00ean b\u1ea3n b\u00e0n giao (k\u00edch ho\u1ea1t quy\u1ec1n c\u01b0 tr\u00fa) khi ch\u01b0a \u0111\u1ed1i chi\u1ebfu
  App.xmBeforeHandover = (c, proceed) => {
    if (!c || c.status !== 'cho-ban-giao' || !K.student(c.student) || XM.identityOk(c.student)) return proceed();
    App.toast('C\u1ea7n \u0111\u1ed1i chi\u1ebfu CCCD c\u1ee7a ng\u01b0\u1eddi nh\u1eadn ph\u00f2ng tr\u01b0\u1edbc khi l\u1eadp bi\u00ean b\u1ea3n b\u00e0n giao.', 'err');
    App.xmCheckinModal(c.student, () => proceed());
  };

  // ----------------------------------------------------------- trang X\u00e1c minh
  const EV = {
    'code-sent': 'G\u1eedi m\u00e3 x\u00e1c nh\u1eadn', 'code-unknown': 'Y\u00eau c\u1ea7u m\u00e3 cho th\u00f4ng tin kh\u00f4ng c\u00f3 trong h\u1ec7 th\u1ed1ng', 'code-already': 'Y\u00eau c\u1ea7u k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n \u0111\u00e3 k\u00edch ho\u1ea1t', 'code-inactive': 'Y\u00eau c\u1ea7u k\u00edch ho\u1ea1t c\u1ee7a SV kh\u00f4ng c\u00f2n \u0111ang h\u1ecdc', 'code-no-channel': 'Kh\u00f4ng c\u00f3 k\u00eanh li\u00ean h\u1ec7 \u0111\u1ec3 g\u1eedi m\u00e3',
    'code-wrong': 'Nh\u1eadp sai m\u00e3 x\u00e1c nh\u1eadn', 'code-locked': 'H\u1ee7y m\u00e3 do nh\u1eadp sai nhi\u1ec1u l\u1ea7n', 'code-ok': 'Nh\u1eadp \u0111\u00fang m\u00e3 x\u00e1c nh\u1eadn', activated: 'K\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n', 'legacy-relinked': 'Li\u00ean k\u1ebft l\u1ea1i t\u00e0i kho\u1ea3n c\u0169',
    'password-reset': '\u0110\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u', 'password-changed': '\u0110\u1ed5i m\u1eadt kh\u1ea9u', 'admin-password-changed': '\u0110\u1ed5i m\u1eadt kh\u1ea9u qu\u1ea3n tr\u1ecb', 'admin-password-fail': 'Sai m\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i khi \u0111\u1ed5i m\u1eadt kh\u1ea9u qu\u1ea3n tr\u1ecb', 'admin-reset-sent': 'C\u00e1n b\u1ed9 g\u1eedi m\u00e3 \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u',
    'login-ok': '\u0110\u0103ng nh\u1eadp th\u00e0nh c\u00f4ng', 'login-fail': '\u0110\u0103ng nh\u1eadp sai', lock: 'T\u1ea1m kh\u00f3a do sai nhi\u1ec1u l\u1ea7n', unlock: 'C\u00e1n b\u1ed9 m\u1edf kh\u00f3a t\u00e0i kho\u1ea3n', 'rate-limit': 'Ch\u1eb7n do g\u1eedi qu\u00e1 nhi\u1ec1u y\u00eau c\u1ea7u',
    'hold-approved': 'Gi\u1eef ch\u1ed7, ch\u1edd \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng', 'hold-cancelled': 'H\u1ee7y gi\u1eef ch\u1ed7', 'checkin-ok': '\u0110\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng kh\u1edbp', 'checkin-fail': '\u0110\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng kh\u00f4ng kh\u1edbp',
    'roster-seed': 'Kh\u1edfi t\u1ea1o danh s\u00e1ch chu\u1ea9n', 'roster-import': 'Nh\u1eadp danh s\u00e1ch chu\u1ea9n', 'roster-channel-changed': '\u0110\u1ed5i k\u00eanh li\u00ean h\u1ec7 c\u1ee7a t\u00e0i kho\u1ea3n \u0111\u00e3 k\u00edch ho\u1ea1t', 'roster-inactive-resident': 'SV \u0111ang \u1edf chuy\u1ec3n sang kh\u00f4ng c\u00f2n \u0111ang h\u1ecdc', 'adopt-roster': 'C\u1eadp nh\u1eadt t\u00e0i kho\u1ea3n theo ngu\u1ed3n tr\u01b0\u1eddng',
  };
  const EV_BAD = ['code-locked', 'login-fail', 'lock', 'rate-limit', 'checkin-fail', 'code-unknown', 'roster-inactive-resident', 'admin-password-fail'];
  const GROUPS = { '': 'T\u1ea5t c\u1ea3 s\u1ef1 ki\u1ec7n', act: 'K\u00edch ho\u1ea1t & m\u00e3 x\u00e1c nh\u1eadn', login: '\u0110\u0103ng nh\u1eadp & m\u1eadt kh\u1ea9u', checkin: 'Gi\u1eef ch\u1ed7 & nh\u1eadn ph\u00f2ng', roster: 'Danh s\u00e1ch chu\u1ea9n' };
  const inGroup = (t, g) => !g || (g === 'act' ? /^code-|^activated$|^legacy-relinked$/.test(t) : g === 'login' ? /^login-|^lock$|^unlock$|password|^admin-|^rate-limit$/.test(t) : g === 'checkin' ? /^hold-|^checkin-/.test(t) : /^roster-|^adopt-roster$/.test(t));
  const evDetail = (e) => [e.purpose ? (e.purpose === 'reset' ? '\u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u' : e.purpose === 'activate' ? 'k\u00edch ho\u1ea1t' : '') : '', e.channel ? (e.channel === 'sms' ? 'SMS' : 'email') + (e.to ? ' ' + e.to : '') : '', e.scope ? 'theo ' + e.scope : '', e.app ? 'h\u1ed3 s\u01a1 ' + e.app : '', e.deadline ? 'h\u1ea1n ' + dmy(e.deadline) : '', e.cccdLast4 ? 'CCCD \u2022\u2022\u2022\u2022 ' + e.cccdLast4 : '', e.batch ? '\u0111\u1ee3t ' + e.batch : '', e.count ? e.count + ' b\u1ea3n ghi' : '', e.reasons ? e.reasons.join(' ') : '', e.reason || '', e.study ? 't\u00ecnh tr\u1ea1ng ' + (window.XMCore.STUDY[e.study] || e.study) : '', e.before && e.after ? '\u201c' + e.before + '\u201d \u2192 \u201c' + e.after + '\u201d' : ''].filter(Boolean).join(' \u00b7 ');
  const LV = { cao: ['\u01afu ti\u00ean cao', 'red'], tb: ['C\u1ea7n x\u1eed l\u00fd', 'orange'], thap: ['Theo d\u00f5i', 'gray'] };
  const TABS = [['queue', 'C\u1ea7n x\u00e1c minh', 'list-checks'], ['checkin', '\u0110\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng', 'scan-face'], ['roster', 'Danh s\u00e1ch chu\u1ea9n', 'database'], ['log', 'Nh\u1eadt k\u00fd', 'history']];

  P['ql-xac-minh'] = {
    role: 'admin', title: 'X\u00e1c minh sinh vi\u00ean',
    render: () => {
      const st = App.state('xm', { tab: 'queue', q: '', rq: '', grp: '', ck: '' });
      const d = XM.ensureState();
      const recs = d.roster.records; const nRec = Object.keys(recs).length;
      const nLinked = K.db.students.filter((s) => s.verify && s.verify.account && s.verify.account.status === 'linked').length;
      const pend = K.db.students.filter((s) => s.verify && s.verify.identity && s.verify.identity.status === 'pending');
      const queue = XM.queue();
      const kpi = [['database', 'Danh s\u00e1ch chu\u1ea9n', nRec + ' sinh vi\u00ean', '\u0110\u1ee3t m\u1edbi nh\u1ea5t ' + (d.roster.batches[0] ? d.roster.batches[0].id + ' \u00b7 ' + dmy(d.roster.batches[0].effective) : '\u2014')], ['user-check', '\u0110\u00e3 k\u00edch ho\u1ea1t', nLinked + ' t\u00e0i kho\u1ea3n', 'Qua email tr\u01b0\u1eddng ho\u1eb7c SMS h\u1ed3 s\u01a1'], ['scan-face', 'Ch\u1edd nh\u1eadn ph\u00f2ng', pend.length + ' sinh vi\u00ean', pend.filter((s) => XM.status(s.id).identity.overdue).length + ' qu\u00e1 h\u1ea1n'], ['shield-alert', 'C\u1ea7n x\u1eed l\u00fd', queue.length + ' m\u1ee5c', queue.filter((x) => x.level === 'cao').length + ' \u01b0u ti\u00ean cao']];
      let body = '';
      if (st.tab === 'queue') {
        body = queue.length ? `<div class="xm-queue">${queue.map((x, i) => `<div class="card xm-q ${x.level}"><div class="xm-q-h">${xb(LV[x.level][0], LV[x.level][1])}<b>${esc(x.title)}</b></div><div class="xm-q-who">${av((K.student(x.sid) || {}).avatar, 40)}<span><b>${esc(sname(x.sid))}</b><small>${esc(x.sid)}${x.app ? ' \u00b7 ' + esc(x.app) : ''}</small></span></div><ul>${x.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><div class="row xm-q-a" style="flex-wrap:wrap">${qActions(x, i)}</div></div>`).join('')}</div>`
          : `<div class="card pad empty14">${ic('circle-check')}<p>Kh\u00f4ng c\u00f3 m\u1ee5c n\u00e0o c\u1ea7n x\u1eed l\u00fd.</p></div>`;
      } else if (st.tab === 'checkin') {
        const q = st.ck.trim().toLowerCase();
        let list = pend.slice();
        if (q) list = K.db.students.filter((s) => s.id.toLowerCase().includes(q) || window.XMCore.stripAccents(s.name).includes(window.XMCore.stripAccents(q))).slice(0, 30);
        body = `<div class="card pad"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:12px"><div><h2 style="font-size:21px">Qu\u1ea7y \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng</h2><p class="muted small" style="margin-top:4px">Quy\u1ec1n c\u01b0 tr\u00fa ch\u1ec9 \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t sau khi c\u00e1n b\u1ed9 \u0111\u1ed1i chi\u1ebfu CCCD g\u1eafn chip v\u1edbi ng\u01b0\u1eddi th\u1eadt. \u0110\u0103ng k\u00fd tr\u1ef1c tuy\u1ebfn ch\u1ec9 l\u00e0 gi\u1eef ch\u1ed7.</p></div>
          <div class="iwrap" style="min-width:280px">${ic('search')}<input id="xm-ck" class="input" placeholder="T\u00ecm m\u00e3 SV ho\u1eb7c h\u1ecd t\u00ean \u0111\u1ec3 \u0111\u1ed1i chi\u1ebfu..." value="${esc(st.ck)}"></div></div>
          <div class="tbl-wrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Sinh vi\u00ean</th><th>Ch\u1ed7 gi\u1eef</th><th>H\u1ea1n \u0111\u1ed1i chi\u1ebfu</th><th>Tr\u1ea1ng th\u00e1i</th><th class="c">Thao t\u00e1c</th></tr></thead><tbody>${list.map((s) => { const idv = XM.status(s.id).identity; const dl = idv.deadline ? daysLeft(idv.deadline) : null; return `<tr><td><span class="who">${av(s.avatar, 44)}<span><b>${esc(s.name)}</b><small>${esc(s.id)}</small></span></span></td><td>${s.room ? esc(s.room) + ' \u00b7 Gi\u01b0\u1eddng ' + b2(s.bed) : '<span class="muted">\u2014</span>'}</td><td>${idv.deadline ? dmy(idv.deadline) + ' ' + (dl < 0 ? xb('Qu\u00e1 h\u1ea1n ' + -dl + ' ng\u00e0y', 'red') : xb('C\u00f2n ' + dl + ' ng\u00e0y', dl <= 1 ? 'orange' : 'blue')) : '<span class="muted">\u2014</span>'}</td><td>${idv.state === 'verified' ? xb('\u0110\u00e3 \u0111\u1ed1i chi\u1ebfu', 'green', 'circle-check') : idv.flag ? xb('Nghi v\u1ea5n', 'red', 'triangle-alert') : idv.state === 'pending' ? xb('Ch\u1edd \u0111\u1ed1i chi\u1ebfu', 'orange', 'clock') : xb('Ch\u01b0a gi\u1eef ch\u1ed7', 'gray')}</td><td class="c" style="white-space:nowrap">${idv.state !== 'verified' ? `<button class="btn btn-sm btn-red" data-ck="${esc(s.id)}">${ic('scan-face')}\u0110\u1ed1i chi\u1ebfu</button>` : ''}${idv.overdue && s.room ? ` <button class="btn btn-sm btn-outline-red" data-cancel="${esc(s.id)}">H\u1ee7y gi\u1eef ch\u1ed7</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">${q ? 'Kh\u00f4ng t\u00ecm th\u1ea5y sinh vi\u00ean.' : 'Kh\u00f4ng c\u00f3 sinh vi\u00ean n\u00e0o \u0111ang ch\u1edd nh\u1eadn ph\u00f2ng.'}</td></tr>`}</tbody></table></div></div>`;
      } else if (st.tab === 'roster') {
        const q = window.XMCore.stripAccents(st.rq.trim());
        const all = Object.values(recs);
        const found = q ? all.filter((r) => r.id.toLowerCase().includes(q) || window.XMCore.stripAccents(r.name).includes(q)) : all.slice(-12).reverse();
        body = `<div class="grid resp-1" style="grid-template-columns:1fr 1fr;gap:14px;align-items:start">
          <div class="card pad"><h2 style="font-size:21px">${ic('file-up')}Nh\u1eadp danh s\u00e1ch c\u1ee7a Ph\u00f2ng \u0110\u00e0o t\u1ea1o</h2><p class="muted small" style="margin-top:6px;line-height:1.6">T\u1ec7p CSV (UTF-8) c\u00f3 c\u00e1c c\u1ed9t: ma_sv, ho_ten, ngay_sinh, email, sdt, khoa, lop, khoa_hoc, tinh_trang, cccd. H\u1ec7 th\u1ed1ng ki\u1ec3m tra tr\u00f9ng, sai \u0111\u1ecbnh d\u1ea1ng v\u00e0 \u0111\u00e1nh d\u1ea5u thay \u0111\u1ed5i quan tr\u1ecdng tr\u01b0\u1edbc khi nh\u1eadp. T\u1ec7p c\u00f2n l\u1ed7i s\u1ebd kh\u00f4ng \u0111\u01b0\u1ee3c nh\u1eadp. S\u1ed1 CCCD ch\u1ec9 \u0111\u01b0\u1ee3c l\u01b0u d\u1ea1ng b\u0103m.</p>
            <div class="row" style="margin-top:12px;flex-wrap:wrap"><label class="btn btn-red" style="position:relative">${ic('file-up')}Ch\u1ecdn t\u1ec7p danh s\u00e1ch<input type="file" id="xr-file" accept=".csv,.txt,text/csv" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label><button class="btn btn-outline" id="xr-tpl">${ic('download')}T\u1ea3i t\u1ec7p m\u1eabu</button></div></div>
          <div class="card pad"><h2 style="font-size:21px">${ic('history')}C\u00e1c \u0111\u1ee3t \u0111\u00e3 nh\u1eadp</h2><div class="tbl-wrap" style="margin-top:10px"><table class="tbl compact"><thead><tr><th>\u0110\u1ee3t</th><th>\u0110\u01a1n v\u1ecb cung c\u1ea5p</th><th>Hi\u1ec7u l\u1ef1c</th><th class="c">S\u1ed1 SV</th><th>Nh\u1eadp l\u00fac</th></tr></thead><tbody>${d.roster.batches.map((bt) => `<tr title="${esc(bt.note || '')} \u00b7 M\u00e3 ki\u1ec3m tra ${esc(bt.checksum.slice(0, 16))}"><td><b>${esc(bt.id)}</b></td><td>${esc(bt.provider)}</td><td>${dmy(bt.effective)}</td><td class="c">${bt.count}${bt.changed ? ' <small class="muted">(' + bt.added + ' m\u1edbi, ' + bt.changed + ' \u0111\u1ed5i)</small>' : ''}</td><td>${esc(bt.importedAt)}<small class="muted" style="display:block">${esc(bt.by)}</small></td></tr>`).join('')}</tbody></table></div></div></div>
          <div class="card pad" style="margin-top:14px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:12px"><h2 style="font-size:21px">Tra c\u1ee9u danh s\u00e1ch chu\u1ea9n <small class="muted" style="font-weight:400">(${nRec} sinh vi\u00ean)</small></h2><div class="iwrap" style="min-width:300px">${ic('search')}<input id="xr-q" class="input" placeholder="T\u00ecm m\u00e3 SV ho\u1eb7c h\u1ecd t\u00ean..." value="${esc(st.rq)}"></div></div>
          <div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>M\u00e3 SV</th><th>H\u1ecd v\u00e0 t\u00ean</th><th>Khoa \u00b7 L\u1edbp</th><th>T\u00ecnh tr\u1ea1ng</th><th>K\u00eanh nh\u1eadn m\u00e3</th><th>CCCD</th><th>T\u00e0i kho\u1ea3n</th></tr></thead><tbody>${found.slice(0, 40).map((r) => { const s = K.student(r.id); const ch = XM.channelOf(r); const acc = XM.status(r.id).account.state; return `<tr><td><b>${esc(r.id)}</b></td><td>${esc(r.name)}</td><td>${esc([r.faculty, r.cls].filter(Boolean).join(' \u00b7 ') || '\u2014')}</td><td>${xb(window.XMCore.STUDY[r.studyStatus] || r.studyStatus, r.studyStatus === 'dang-hoc' ? 'green' : r.studyStatus === 'bao-luu' ? 'orange' : 'gray')}</td><td>${ch ? (ch.type === 'email' ? ic('mail') + ' ' + esc(window.XMCore.maskEmail(ch.to)) : ic('smartphone') + ' ' + esc(window.XMCore.maskPhone(ch.to))) : '<span class="xm-bad-t">Ch\u01b0a c\u00f3</span>'}</td><td>${r.cccdLast4 ? '\u2022\u2022\u2022\u2022 ' + esc(r.cccdLast4) : '\u2014'}</td><td>${acc === 'linked' ? xb('\u0110\u00e3 k\u00edch ho\u1ea1t', 'green') : s ? xb('Ch\u01b0a li\u00ean k\u1ebft', 'orange') : xb('Ch\u01b0a k\u00edch ho\u1ea1t', 'gray')}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:20px">Kh\u00f4ng t\u00ecm th\u1ea5y.</td></tr>'}</tbody></table></div>${found.length > 40 ? `<p class="muted small" style="margin-top:8px">Hi\u1ec3n th\u1ecb 40 / ${found.length} k\u1ebft qu\u1ea3. Nh\u1eadp th\u00eam \u0111\u1ec3 thu h\u1eb9p.</p>` : ''}</div>`;
      } else {
        const logs = d.xmLog.filter((e) => inGroup(e.type, st.grp)).slice(0, 200);
        body = `<div class="card pad"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:12px"><div><h2 style="font-size:21px">Nh\u1eadt k\u00fd x\u00e1c minh</h2><p class="muted small" style="margin-top:4px">Ghi l\u1ea1i m\u1ecdi l\u1ea7n g\u1eedi m\u00e3, \u0111\u0103ng nh\u1eadp, nh\u1eadn ph\u00f2ng v\u00e0 nh\u1eadp danh s\u00e1ch. Kh\u00f4ng ghi m\u1eadt kh\u1ea9u, m\u00e3 x\u00e1c nh\u1eadn hay s\u1ed1 CCCD \u0111\u1ea7y \u0111\u1ee7.</p></div><div style="width:260px">${sel('xm-grp', Object.entries(GROUPS), st.grp)}</div></div>
          <div class="tbl-wrap" style="margin-top:12px"><table class="tbl compact"><thead><tr><th>Th\u1eddi gian</th><th>S\u1ef1 ki\u1ec7n</th><th>\u0110\u1ed1i t\u01b0\u1ee3ng</th><th>Th\u1ef1c hi\u1ec7n</th><th>Chi ti\u1ebft</th></tr></thead><tbody>${logs.map((e) => `<tr><td style="white-space:nowrap">${esc(e.at)}</td><td>${EV_BAD.includes(e.type) ? `<span class="xm-bad-t">${esc(EV[e.type] || e.type)}</span>` : esc(EV[e.type] || e.type)}</td><td>${e.target ? esc(e.target) : '<span class="muted">\u2014</span>'}</td><td>${esc(e.by || '')}</td><td class="small">${esc(evDetail(e))}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:20px">Ch\u01b0a c\u00f3 s\u1ef1 ki\u1ec7n.</td></tr>'}</tbody></table></div><p class="muted small" style="margin-top:8px">Hi\u1ec3n th\u1ecb ${logs.length} s\u1ef1 ki\u1ec7n g\u1ea7n nh\u1ea5t.</p></div>`;
      }
      return V4.adminShell({ active: 'ql-xac-minh', search: 'T\u00ecm sinh vi\u00ean, ph\u00f2ng, h\u1ed3 s\u01a1...' }, `
        <div><h1 style="font-size:34px;font-weight:800">X\u00e1c minh sinh vi\u00ean</h1><p class="desc" style="font-size:17px;color:#4a5a7e;margin-top:4px">Danh t\u00ednh l\u1ea5y t\u1eeb danh s\u00e1ch c\u1ee7a tr\u01b0\u1eddng, t\u00e0i kho\u1ea3n k\u00edch ho\u1ea1t qua k\u00eanh ch\u00ednh th\u1ee9c, ng\u01b0\u1eddi nh\u1eadn ph\u00f2ng \u0111\u01b0\u1ee3c \u0111\u1ed1i chi\u1ebfu CCCD t\u1ea1i qu\u1ea7y.</p></div>
        <div class="xm-kpi">${kpi.map(([i, t, v, s]) => `<div class="card"><span class="amen-ic blue">${ic(i)}</span><span><small>${t}</small><b>${v}</b><em>${s}</em></span></div>`).join('')}</div>
        <div class="card" style="display:inline-flex;gap:4px;padding:8px 10px;align-self:flex-start;flex-wrap:wrap">${TABS.map(([k, t, i]) => `<button class="pill ${st.tab === k ? 'on' : ''}" data-xtab="${k}" style="border:0;height:42px;font-size:15.5px;${st.tab === k ? '' : 'background:transparent'}">${ic(i)}${t}${k === 'queue' && queue.length ? ' (' + queue.length + ')' : k === 'checkin' && pend.length ? ' (' + pend.length + ')' : ''}</button>`).join('')}</div>
        ${body}`);
    },
    mount: (root) => {
      const st = App.st.xm;
      root.querySelectorAll('[data-xtab]').forEach((b) => b.onclick = () => { st.tab = b.dataset.xtab; App.refresh(); });
      const on = (sel2, ev, fn) => { const el = root.querySelector(sel2); if (el) el[ev] = fn; };
      on('#xm-ck', 'onchange', (e) => { st.ck = e.target.value; App.refresh(); });
      on('#xr-q', 'onchange', (e) => { st.rq = e.target.value; App.refresh(); });
      on('#xm-grp', 'onchange', (e) => { st.grp = e.target.value; App.refresh(); });
      root.querySelectorAll('[data-ck]').forEach((b) => b.onclick = () => App.xmCheckinModal(b.dataset.ck, (c) => afterCheckin(c)));
      root.querySelectorAll('[data-cancel]').forEach((b) => b.onclick = () => cancelHold(b.dataset.cancel));
      root.querySelectorAll('[data-qa]').forEach((b) => b.onclick = () => queueAction(b.dataset.qa, b.dataset.sid, b.dataset.app));
      on('#xr-tpl', 'onclick', () => App.downloadCSV('mau-danh-sach-sinh-vien.csv', [['ma_sv', 'ho_ten', 'ngay_sinh', 'email', 'sdt', 'khoa', 'lop', 'khoa_hoc', 'tinh_trang', 'cccd'], ['SV260501', 'Phan Th\u1ecb H\u1ed3ng', '12/03/2008', 'sv260501@st.dhna.edu.vn', '0911000501', 'Kinh t\u1ebf', 'KT K26A', '2026 \u2013 2030', '\u0110ang h\u1ecdc', '040308111222'], ['SV260502', 'L\u00f2 V\u0103n P\u00e1o', '01/01/2008', '', '0911000502', 'N\u00f4ng L\u00e2m Ng\u01b0', 'NLN K26A', '2026 \u2013 2030', '\u0110ang h\u1ecdc', '']]));
      on('#xr-file', 'onchange', (e) => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 5 * 1024 * 1024) { e.target.value = ''; return App.toast('T\u1ec7p l\u1edbn h\u01a1n 5MB. H\u00e3y chia nh\u1ecf danh s\u00e1ch.', 'err'); }
        const rd = new FileReader();
        rd.onload = () => {
          const text = String(rd.result);
          if ((text.match(/\ufffd/g) || []).length > 3) { e.target.value = ''; return App.toast('T\u1ec7p kh\u00f4ng ph\u1ea3i UTF-8. Trong Excel, ch\u1ecdn L\u01b0u th\u00e0nh \u201cCSV UTF-8\u201d.', 'err'); }
          rosterPreview(XM.previewRoster(text), f.name); e.target.value = '';
        };
        rd.onerror = () => App.toast('Kh\u00f4ng \u0111\u1ecdc \u0111\u01b0\u1ee3c t\u1ec7p.', 'err');
        rd.readAsText(f, 'utf-8');
      });
    },
  };
  function qActions(x) {
    const btn = (a, t, i, cls) => `<button class="btn btn-sm ${cls || 'btn-outline'}" data-qa="${a}" data-sid="${esc(x.sid)}" data-app="${esc(x.app || '')}">${ic(i)}${t}</button>`;
    const out = [];
    if (x.kind === 'app') out.push(btn('app', 'M\u1edf h\u1ed3 s\u01a1', 'file-text', 'btn-red'));
    if (x.kind === 'app' && XM.status(x.sid).roster.state === 'mismatch') out.push(btn('adopt', 'C\u1eadp nh\u1eadt theo ngu\u1ed3n tr\u01b0\u1eddng', 'refresh-cw'));
    if (x.kind === 'checkin') out.push(btn('ck', '\u0110\u1ed1i chi\u1ebfu', 'scan-face', 'btn-red'));
    if (x.kind === 'lock') out.push(btn('unlock', 'M\u1edf kh\u00f3a', 'lock-open'));
    if (x.kind === 'code' || x.kind === 'resident' || x.kind === 'legacy' || x.kind === 'lock') out.push(btn('sv', 'Xem sinh vi\u00ean', 'user-round'));
    return out.join('');
  }
  function queueAction(a, sid, app) {
    if (a === 'app') { App.st.apps = Object.assign(App.st.apps || {}, { tab: (K.db.applications.find((y) => y.id === app) || {}).status || 'cho-duyet', sel: app, q: '', khu: '', type: '' }); return App.go('ql-ho-so'); }
    if (a === 'adopt') return App.confirm('C\u1eadp nh\u1eadt theo ngu\u1ed3n tr\u01b0\u1eddng', 'Thay h\u1ecd t\u00ean, khoa, l\u1edbp tr\u00ean t\u00e0i kho\u1ea3n <b>' + esc(sid) + '</b> b\u1eb1ng th\u00f4ng tin trong danh s\u00e1ch chu\u1ea9n? Ch\u1ec9 l\u00e0m khi \u0111\u00e3 x\u00e1c nh\u1eadn v\u1edbi Ph\u00f2ng \u0110\u00e0o t\u1ea1o.', 'C\u1eadp nh\u1eadt', () => { const r = XM.adoptRoster(sid, 'Qu\u1ea3n tr\u1ecb vi\u00ean'); App.toast(r.ok ? '\u0110\u00e3 c\u1eadp nh\u1eadt theo ngu\u1ed3n tr\u01b0\u1eddng' : r.message, r.ok ? 'ok' : 'err'); App.refresh(); });
    if (a === 'ck') return App.xmCheckinModal(sid, (c) => afterCheckin(c));
    if (a === 'unlock') return App.confirm('M\u1edf kh\u00f3a t\u00e0i kho\u1ea3n', 'M\u1edf kh\u00f3a t\u00e0i kho\u1ea3n <b>' + esc(sid) + '</b>? Ch\u1ec9 l\u00e0m khi \u0111\u00e3 li\u00ean h\u1ec7 \u0111\u01b0\u1ee3c sinh vi\u00ean qua k\u00eanh ch\u00ednh th\u1ee9c.', 'M\u1edf kh\u00f3a', () => { const r = XM.unlockStudent(sid, 'Qu\u1ea3n tr\u1ecb vi\u00ean'); App.toast(r.ok ? '\u0110\u00e3 m\u1edf kh\u00f3a t\u00e0i kho\u1ea3n ' + sid : r.message, r.ok ? 'ok' : 'err'); App.refresh(); });
    if (a === 'sv' && K.student(sid)) { App.st.students = Object.assign(App.st.students || {}, { q: sid, sel: sid, khu: '', status: '', page: 1, open: true }); return App.go('ql-sinh-vien'); }
    App.toast('Sinh vi\u00ean ch\u01b0a c\u00f3 t\u00e0i kho\u1ea3n tr\u00ean h\u1ec7 th\u1ed1ng.', 'err');
  }
  function afterCheckin(c) {
    if (c && c.status === 'cho-ban-giao') return App.confirm('L\u1eadp bi\u00ean b\u1ea3n b\u00e0n giao', '\u0110\u1ed1i chi\u1ebfu \u0111\u00e3 kh\u1edbp. M\u1edf h\u1ee3p \u0111\u1ed3ng <b>' + esc(c.id) + '</b> \u0111\u1ec3 l\u1eadp bi\u00ean b\u1ea3n b\u00e0n giao t\u00e0i s\u1ea3n v\u00e0 k\u00edch ho\u1ea1t quy\u1ec1n c\u01b0 tr\u00fa?', 'M\u1edf h\u1ee3p \u0111\u1ed3ng', () => { App.st.contracts = Object.assign(App.st.contracts || {}, { tab: 'cho-ban-giao', sel: c.id, q: '', pg: 1 }); App.go('ql-hop-dong'); });
    App.refresh();
  }
  function cancelHold(sid) {
    const s = K.student(sid); if (!s || !s.room) return;
    App.confirm('H\u1ee7y gi\u1eef ch\u1ed7', 'Sinh vi\u00ean <b>' + esc(s.name) + '</b> qu\u00e1 h\u1ea1n \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng. H\u1ee7y gi\u1eef ch\u1ed7 gi\u01b0\u1eddng ' + b2(s.bed) + ' ph\u00f2ng ' + esc(s.room) + ' v\u00e0 gi\u1ea3i ph\u00f3ng gi\u01b0\u1eddng? Sinh vi\u00ean s\u1ebd nh\u1eadn th\u00f4ng b\u00e1o.', 'H\u1ee7y gi\u1eef ch\u1ed7', () => {
      const room = s.room, bed = s.bed;
      App.checkoutStudent(s);
      XM.cancelHold(sid, 'Qu\u00e1 h\u1ea1n \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng', 'Qu\u1ea3n tr\u1ecb vi\u00ean');
      const app = (K.db.applications || []).filter((a) => a.student === sid && a.status === 'da-duyet').pop();
      if (app) app.history.push({ t: 'H\u1ee7y gi\u1eef ch\u1ed7', d: K.now(), s: 'Qu\u00e1 h\u1ea1n \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng, gi\u01b0\u1eddng ' + b2(bed) + ' ph\u00f2ng ' + room + ' \u0111\u00e3 \u0111\u01b0\u1ee3c gi\u1ea3i ph\u00f3ng.' });
      notify(sid, 'Ch\u1ed7 gi\u1eef \u0111\u00e3 b\u1ecb h\u1ee7y', 'B\u1ea1n kh\u00f4ng \u0111\u1ebfn \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng tr\u01b0\u1edbc h\u1ea1n n\u00ean ch\u1ed7 gi\u1eef t\u1ea1i gi\u01b0\u1eddng ' + b2(bed) + ' ph\u00f2ng ' + room + ' \u0111\u00e3 \u0111\u01b0\u1ee3c h\u1ee7y. Li\u00ean h\u1ec7 Ban qu\u1ea3n l\u00fd n\u1ebfu c\u1ea7n \u0111\u0103ng k\u00fd l\u1ea1i.');
      K.save(); App.refresh();
    }, true);
  }
  function rosterPreview(p, fileName) {
    const D = p.diff || { added: [], changed: [], same: 0, missing: 0 };
    const risky = D.changed.filter((c) => c.risky).length;
    const chips = [['H\u1ee3p l\u1ec7', p.valid.length, 'green'], ['L\u1ed7i', p.errors.length, p.errors.length ? 'red' : 'gray'], ['Th\u00eam m\u1edbi', D.added.length, 'blue'], ['Thay \u0111\u1ed5i', D.changed.length + (risky ? ' (' + risky + ' quan tr\u1ecdng)' : ''), risky ? 'orange' : 'blue'], ['Kh\u00f4ng \u0111\u1ed5i', D.same, 'gray'], ['Kh\u00f4ng c\u00f3 trong t\u1ec7p (gi\u1eef nguy\u00ean)', D.missing || 0, 'gray']];
    const canApply = !p.errors.length && p.valid.length;
    App.modal({ title: 'Ki\u1ec3m tra t\u1ec7p ' + esc(fileName || ''), wide: true,
      body: `<div class="xm-chips">${chips.map(([t, n, c]) => `<span class="badge b-${c}">${t}: <b>${n}</b></span>`).join('')}</div>
        ${p.errors.length ? `<div class="xm-res bad" style="margin-top:12px">${ic('circle-alert')}<div><b>T\u1ec7p c\u00f2n ${p.errors.length} l\u1ed7i, ch\u01b0a th\u1ec3 nh\u1eadp. S\u1eeda t\u1ec7p r\u1ed3i ch\u1ecdn l\u1ea1i.</b><ul>${p.errors.slice(0, 30).map((x) => `<li>${esc(x.msg)}</li>`).join('')}${p.errors.length > 30 ? `<li>\u2026 v\u00e0 ${p.errors.length - 30} l\u1ed7i kh\u00e1c.</li>` : ''}</ul></div></div>` : ''}
        ${p.warnings.length ? `<div class="xm-warn" style="margin-top:12px">${ic('triangle-alert')}<span>${p.warnings.map(esc).join('<br>')}</span></div>` : ''}
        ${D.changed.length ? `<h3 style="font-size:17px;margin-top:14px">Thay \u0111\u1ed5i so v\u1edbi danh s\u00e1ch hi\u1ec7n c\u00f3</h3><div class="tbl-wrap" style="max-height:34vh;overflow:auto;margin-top:6px"><table class="tbl compact"><thead><tr><th>M\u00e3 SV</th><th>H\u1ecd t\u00ean</th><th>Thay \u0111\u1ed5i</th></tr></thead><tbody>${D.changed.slice(0, 60).map((c) => `<tr><td><b>${esc(c.id)}</b>${c.risky ? '<br>' + xb('Quan tr\u1ecdng', 'orange') : ''}</td><td>${esc(c.name)}</td><td class="small">${c.fields.map((f) => `<div${f.risky ? ' class="xm-bad-t"' : ''}>${esc(f.label)}: ${esc(f.old)} \u2192 <b>${esc(f.new)}</b></div>`).join('')}</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${canApply ? `<div class="grid g2" style="gap:12px;margin-top:14px"><div class="field"><label for="xr-prov">\u0110\u01a1n v\u1ecb / ng\u01b0\u1eddi cung c\u1ea5p danh s\u00e1ch <span class="req">*</span></label><input id="xr-prov" class="input" value="Ph\u00f2ng \u0110\u00e0o t\u1ea1o" maxlength="120"></div><div class="field"><label for="xr-eff">Ng\u00e0y hi\u1ec7u l\u1ef1c <span class="req">*</span></label><input id="xr-eff" type="date" class="input" value="${window.XMCore.isoDate(Date.now())}"></div></div>
          <div class="field" style="margin-top:12px"><label for="xr-note">C\u0103n c\u1ee9 / ghi ch\u00fa ${risky ? '<span class="req">*</span>' : ''}</label><textarea id="xr-note" class="textarea" maxlength="500" placeholder="V\u00ed d\u1ee5: C\u00f4ng v\u0103n 123/P\u0110T ng\u00e0y 30/11/2026${risky ? ' (b\u1eaft bu\u1ed9c v\u00ec c\u00f3 thay \u0111\u1ed5i quan tr\u1ecdng)' : ''}"></textarea></div>` : ''}`,
      foot: `<button class="btn btn-outline" data-x>${canApply ? 'H\u1ee7y' : '\u0110\u00f3ng'}</button>${canApply ? `<button class="btn btn-red" data-ok>${ic('database')}Nh\u1eadp ${p.valid.length} sinh vi\u00ean</button>` : ''}`,
      onMount: (el, close) => {
        const ok = el.querySelector('[data-ok]');
        if (ok) ok.onclick = () => {
          const r = XM.applyRoster(p, { provider: el.querySelector('#xr-prov').value, effective: el.querySelector('#xr-eff').value, note: el.querySelector('#xr-note').value, by: 'Qu\u1ea3n tr\u1ecb vi\u00ean', fileName });
          if (!r.ok) return App.toast(r.message, 'err');
          close(); App.toast('\u0110\u00e3 nh\u1eadp \u0111\u1ee3t ' + r.batch.id + ': ' + r.batch.added + ' m\u1edbi, ' + r.batch.changed + ' thay \u0111\u1ed5i.'); App.refresh();
        };
      } });
  }

  // nh\u00e3n tr\u1ea1ng th\u00e1i x\u00e1c minh ng\u1eafn cho danh s\u00e1ch sinh vi\u00ean
  App.xmBadges = (sid) => {
    const st = XM.status(sid);
    const out = [];
    if (st.account.state !== 'linked') out.push(xb(st.account.state === 'legacy' ? 'T\u00e0i kho\u1ea3n ch\u01b0a li\u00ean k\u1ebft' : 'Ch\u01b0a k\u00edch ho\u1ea1t', 'orange', 'user-x'));
    if (st.roster.state !== 'matched') out.push(xb(st.roster.state === 'inactive' ? st.roster.studyLabel : st.roster.state === 'mismatch' ? 'Kh\u00e1c ngu\u1ed3n tr\u01b0\u1eddng' : 'Kh\u00f4ng c\u00f3 trong DS tr\u01b0\u1eddng', 'red', 'database'));
    if (st.identity.state === 'pending') out.push(xb(st.identity.overdue ? 'Qu\u00e1 h\u1ea1n nh\u1eadn ph\u00f2ng' : 'Ch\u1edd \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng', st.identity.overdue ? 'red' : 'orange', 'scan-face'));
    if (st.identity.state === 'verified') out.push(xb('\u0110\u00e3 \u0111\u1ed1i chi\u1ebfu CCCD', 'green', 'scan-face'));
    return out.join(' ');
  };
})();
