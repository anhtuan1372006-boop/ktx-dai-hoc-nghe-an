/* v15 – Xác minh sinh viên: giao diện.
   - Bỏ form "tạo tài khoản" tự khai. Sinh viên chỉ kích hoạt tài khoản có sẵn trong danh sách chuẩn của trường,
     bằng mã gửi tới email trường / số điện thoại trong hồ sơ (dang-ky, quen-mat-khau, hop-thu-demo).
   - Ban quản lý: trang "Xác minh" (ql-xac-minh) gồm hàng đợi cần xử lý, quầy đối chiếu nhận phòng,
     danh sách chuẩn (nhập tệp của Phòng Đào tạo) và nhật ký.
   - Chốt chặn: không duyệt hồ sơ / phân giường khi chưa đủ căn cứ; không lập biên bản bàn giao (kích hoạt
     quyền cư trú) khi chưa đối chiếu CCCD với người thật. */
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
    actor: () => { const s = K.db.session; return s && s.role === 'admin' ? 'Quản trị viên' : (s && s.id) || 'Khách'; },
  }));
  const ensure = () => { XM.ensureState(); const p = XM.migrate(); XM.seedDemo(); return p; };
  ensure().catch(() => { /* mật khẩu cũ chưa băm được sẽ được băm khi đăng nhập */ });
  const origReset = K.reset; K.reset = () => { origReset(); ensure().catch(() => {}); };

  // phiên đăng nhập không còn hợp lệ (đổi mật khẩu, đặt lại, kích hoạt lại) thì đăng xuất
  const origRender = App.render;
  App.render = (tok) => {
    const s = K.db.session;
    if (s && !XM.sessionValid(s)) { K.db.session = null; K.save(); }
    return origRender(tok);
  };

  // ---------------------------------------------------------------- tiện ích giao diện
  const xb = (txt, color, icon) => `<span class="badge b-${color}">${icon ? ic(icon) : ''}${txt}</span>`;
  const busy = (btn, on) => {
    if (!btn) return;
    if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.innerHTML = ic('loader-circle', 'xm-spin') + 'Đang xử lý...'; App.icons(btn); }
    else { btn.disabled = false; if (btn.dataset.html) { btn.innerHTML = btn.dataset.html; App.icons(btn); } }
  };
  const errBox = (root, id) => { const el = root.querySelector(id); return { show: (m) => { if (el) { el.textContent = m; el.hidden = false; } }, hide: () => { if (el) el.hidden = true; } }; };
  const sname = (sid) => (K.student(sid) || (XM.rosterOf(sid) || { name: sid })).name;
  const daysLeft = (iso) => Math.round((new Date(iso + 'T00:00:00') - new Date(window.XMCore.isoDate(Date.now()) + 'T00:00:00')) / 864e5);
  const notify = (sid, title, body) => { if (V4 && V4.notify) V4.notify(sid, title, body); };

  // bốn kết quả xác minh hiển thị cho cả sinh viên và cán bộ
  const ACC = { 'email-truong': 'qua email trường', 'sms-truong': 'qua SMS tới số trong hồ sơ', 'du-lieu-mau': '(dữ liệu mẫu)' };
  const METHOD = { 'cccd-chip': 'CCCD gắn chip', vneid: 'Định danh điện tử VNeID mức 2', 'ho-chieu': 'Hộ chiếu (sinh viên quốc tế)', 'du-lieu-mau': 'Dữ liệu mẫu' };
  function rows(st, forStaff) {
    const a = st.account, r = st.roster, d = st.identity;
    const acc = a.state === 'linked' ? ['ok', 'Đã kích hoạt ' + (ACC[a.method] || ''), a.at ? 'Lúc ' + a.at + (a.to ? ' · ' + a.to : '') : '']
      : a.state === 'legacy' ? ['bad', 'Tài khoản cũ chưa liên kết', 'Tạo khi hệ thống còn cho tự khai thông tin. Cần kích hoạt lại qua email trường.']
        : ['wait', 'Chưa kích hoạt', 'Sinh viên chưa nhận mã qua kênh chính thức của trường.'];
    const ros = r.state === 'matched' ? ['ok', 'Khớp danh sách chuẩn', 'Đợt ' + r.rec.batch + ' · hiệu lực ' + dmy(r.rec.effective) + ' · ' + r.studyLabel]
      : r.state === 'inactive' ? ['bad', 'Tư cách SV: ' + r.studyLabel, 'Theo đợt ' + r.rec.batch + ' (hiệu lực ' + dmy(r.rec.effective) + ').']
        : r.state === 'mismatch' ? ['bad', 'Có dữ liệu khác nguồn trường', r.diffs.map((x) => x.label + ': tài khoản “' + x.mine + '”, nguồn trường “' + x.school + '”').join('; ')]
          : ['bad', 'Không có trong danh sách chuẩn', 'Mã sinh viên không có trong danh sách do Phòng Đào tạo cung cấp.'];
    const idv = d.state === 'verified' ? ['ok', 'Đã đối chiếu đúng người', (METHOD[d.method] || d.method || '') + (d.at ? ' · ' + d.at : '') + (d.cccdLast4 ? ' · CCCD •••• ' + d.cccdLast4 : '') + (forStaff && d.by ? ' · ' + d.by : '')]
      : d.state === 'pending' ? [d.overdue || d.flag ? 'bad' : 'wait', d.flag ? 'Đối chiếu không khớp nhiều lần' : d.overdue ? 'Quá hạn đối chiếu nhận phòng' : 'Chờ đối chiếu khi nhận phòng', d.deadline ? 'Hạn: ' + dmy(d.deadline) + (forStaff ? '' : '. Mang CCCD gắn chip (hoặc VNeID mức 2) đến quầy Ban quản lý tầng 1.') : '']
        : ['na', 'Chưa đến bước này', 'Thực hiện tại quầy khi nhận phòng.'];
    const eli = st.eligible ? ['ok', 'Đủ căn cứ xét lưu trú', 'Ban quản lý xét chỗ ở theo chính sách ký túc xá.'] : ['bad', 'Chưa đủ căn cứ xét lưu trú', st.reasons.join(' ')];
    return [['user-check', 'Quyền sử dụng tài khoản', acc], ['database', 'Khớp hồ sơ của trường', ros], ['scan-face', 'Xác nhận đúng người', idv], ['badge-check', 'Điều kiện xét lưu trú', eli]];
  }
  const STATE_IC = { ok: 'circle-check', bad: 'circle-alert', wait: 'clock', na: 'circle-dashed' };
  const statusGrid = (st, forStaff) => `<div class="xm-grid">${rows(st, forStaff).map(([i, t, [k, v, sub]]) => `<div class="xm-st ${k}"><span class="xm-ic">${ic(i)}</span><span><small>${t}</small><b>${ic(STATE_IC[k])}${esc(v)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}</span></div>`).join('')}</div>`;
  App.xmStatusCard = (sid, opts) => {
    opts = opts || {};
    const st = XM.status(sid);
    return `<div class="card pad xm-card-st"><div class="card-h"><h2 class="card-t" style="font-size:19px">${ic('shield-check')}${opts.title || 'Trạng thái xác minh'}</h2>${opts.extra || ''}</div>${statusGrid(st, opts.staff)}</div>`;
  };

  // ======================================================================= TRANG CÔNG KHAI
  const fsteps = (steps, cur) => `<div class="fsteps">${steps.map((s, i) => `<div class="${i + 1 === cur ? 'on' : ''}"><span class="stepnum ${i + 1 === cur ? 'on' : i + 1 < cur ? 'done' : ''}" style="width:42px;height:42px">${i + 1 < cur ? ic('check') : i + 1}</span>${s}</div>`).join('')}</div>`;
  const authPage = (o) => `<div class="auth-forgot xm-auth"><div class="art"></div>${App.brand(false)}<a href="#" class="back-link" data-go="trang-chu" style="top:36px;right:56px">${ic('arrow-left')}Về trang giới thiệu</a>
    <div class="forgot-card"><img src="${K.A('ic_shieldmail')}" class="blend" alt=""><h2>${o.title}</h2><p class="sub">${o.sub}</p>
      <form id="${o.id}" novalidate>${o.form}<button type="button" class="btn btn-soft btn-block" data-go="dang-nhap" style="height:58px;font-weight:600;color:var(--blue-700)">${o.back || 'Quay lại đăng nhập'}</button></form>
      ${fsteps(o.steps, o.step)}${o.after || ''}</div></div>`;
  const demoNote = (kind) => `<div class="xm-demo">${ic('flask-conical')}<span><b>Bản demo:</b> thư và tin nhắn không được gửi thật. Mở <a href="#" data-go="hop-thu-demo">Hộp thư mô phỏng</a> để xem mã. ${kind === 'activate'
    ? 'Có thể thử: <b>SV260401</b>, <b>SV260402</b>, <b>SV260406</b>, <b>SV260407</b> (email trường dạng sv260401@st.dhna.edu.vn), <b>SV260404</b> (chỉ có số điện thoại 0987260404), <b>SV260403</b> (đã thôi học), <b>SV260408</b> (bảo lưu: kích hoạt được nhưng chưa được xét lưu trú).'
    : 'Tài khoản mẫu: <b>SV260001</b> (email trường sv260001@st.dhna.edu.vn).'}</span></div>`;
  const pwFields = (prefix) => `<div class="field"><label for="${prefix}-pw" style="font-size:18px">Mật khẩu mới</label><div class="iwrap">${ic('lock-keyhole')}<input id="${prefix}-pw" type="password" class="input" autocomplete="new-password" placeholder="Tối thiểu ${XM.minLen()} ký tự" maxlength="128"><button type="button" class="eye" aria-label="Hiện mật khẩu">${ic('eye')}</button></div><small class="muted" style="font-size:13.5px">Không dùng mật khẩu phổ biến (12345678, password…), không chứa mã sinh viên.</small></div>
    <div class="field"><label for="${prefix}-pw2" style="font-size:18px">Nhập lại mật khẩu</label><div class="iwrap">${ic('lock-keyhole')}<input id="${prefix}-pw2" type="password" class="input" autocomplete="new-password" maxlength="128"></div></div>`;

  // quy trình 3 bước dùng chung cho kích hoạt và đặt lại mật khẩu
  function codeFlow(cfg) {
    return {
      title: cfg.title,
      render: () => {
        const st = App.state(cfg.key, { step: 1, input: '', msg: '', ticket: null, cd: 0 });
        let form;
        if (st.step === 1) form = `<div class="field"><label for="xf-in" style="font-size:18px">${cfg.inputLabel}</label><div class="iwrap">${ic(cfg.inputIcon)}<input id="xf-in" class="input" placeholder="${cfg.placeholder}" autocomplete="username" value="${esc(st.input)}" maxlength="80"></div></div>
          ${cfg.why}<p class="err" id="xf-err" hidden></p><button class="btn btn-red btn-block">${cfg.sendText} ${ic('arrow-right')}</button>`;
        else if (st.step === 2) form = `<div class="xm-info">${ic('mail-check')}<span>${esc(st.msg)}</span></div>
          <div class="field"><label for="xf-code" style="font-size:18px">Mã xác nhận</label><div class="iwrap">${ic('key-round')}<input id="xf-code" class="input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="Nhập mã gồm 6 chữ số"></div><small class="muted" style="font-size:13.5px">Mã có hiệu lực 10 phút. Nhập sai 5 lần, mã sẽ bị hủy.</small></div>
          <p class="err" id="xf-err" hidden></p><button class="btn btn-red btn-block">Xác nhận mã ${ic('arrow-right')}</button>
          <div class="xm-row"><button type="button" class="link" id="xf-resend">Gửi lại mã</button><button type="button" class="link" id="xf-change">${cfg.changeText}</button></div>`;
        else form = `<div class="xm-info ok">${ic('circle-check')}<span>Mã đúng. ${cfg.pwIntro(st)}</span></div>${pwFields('xf')}<p class="err" id="xf-err" hidden></p><button class="btn btn-red btn-block">${cfg.doneText} ${ic('arrow-right')}</button>`;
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
          resend.disabled = left > 0; resend.textContent = left > 0 ? 'Gửi lại mã sau ' + left + ' giây' : 'Gửi lại mã';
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
            if (p1 !== p2) return err.show('Mật khẩu nhập lại không khớp.');
            st.busy = true; busy(submitBtn(), true);
            let r;
            try { r = await cfg.complete(st.ticket, p1); } catch (ex) { r = { ok: false, message: 'Không xử lý được yêu cầu: ' + ex.message }; } finally { st.busy = false; }
            if (!r.ok) {
              if (r.error === 'ticket' || r.error === 'already') { App.st[cfg.key] = null; App.toast(r.message, 'err'); return App.go(r.error === 'already' ? 'dang-nhap' : cfg.route); }
              busy(submitBtn(), false); return err.show(r.message);
            }
            App.st[cfg.key] = null;
            cfg.onDone(r);
          }
        };
        if (resend) resend.onclick = () => { if (st.cd > Date.now()) return; const r = send(st.input); if (!r.ok) return err.show(r.message); App.toast('Đã gửi lại yêu cầu. Kiểm tra thư mới nhất.'); App.refresh(); };
        const ch = root.querySelector('#xf-change'); if (ch) ch.onclick = () => { st.step = 1; st.msg = ''; App.refresh(); };
        const first = root.querySelector('#xf-in, #xf-code, #xf-pw'); if (first) first.focus({ preventScroll: true });
      },
    };
  }

  P['dang-ky'] = codeFlow({
    key: 'act', purpose: 'activate', route: 'dang-ky', title: 'Kích hoạt tài khoản', heading: 'Kích hoạt tài khoản',
    sub: ['Bước đầu tiên để đăng ký lưu trú: kích hoạt tài khoản sinh viên đã có trong danh sách của trường.', 'Nhập mã xác nhận đã gửi tới email trường hoặc số điện thoại trong hồ sơ của bạn.', 'Tạo mật khẩu để đăng nhập cổng ký túc xá.'],
    steps: ['Nhập mã sinh viên', 'Nhập mã xác nhận', 'Đặt mật khẩu'],
    inputLabel: 'Mã sinh viên', inputIcon: 'graduation-cap', placeholder: 'Ví dụ: SV260401', sendText: 'Gửi mã kích hoạt', changeText: 'Nhập mã sinh viên khác',
    why: `<div class="xm-why">${ic('shield-check')}<span><b>Vì sao không có ô nhập email?</b> Để không ai mạo danh được bạn, mã kích hoạt chỉ được gửi tới email trường hoặc số điện thoại trong hồ sơ nhập học do nhà trường quản lý. Tân sinh viên chưa có mã sinh viên, hoặc không nhận được mã sau 5 phút, vui lòng liên hệ Ban quản lý: <b>${esc(K.db.general.hotline)}</b>.</span></div>`,
    pwIntro: (st) => 'Đặt mật khẩu cho tài khoản <b>' + esc(st.sid || st.input) + '</b>.',
    doneText: 'Hoàn tất kích hoạt',
    complete: (ticket, pw) => XM.completeActivation(ticket, pw),
    onDone: (r) => {
      K.db.session = Object.assign({}, r.session, { temp: true });
      try { sessionStorage.setItem('ktx-alive', '1'); } catch (e) { /* ignore */ }
      K.save();
      App.toast('Kích hoạt thành công. Chào mừng bạn đến với cổng ký túc xá!');
      const next = App.pendingRoute; App.pendingRoute = null;
      App.go(next && next.startsWith('sv-') ? next : 'sv-tong-quan');
    },
  });
  P['quen-mat-khau'] = codeFlow({
    key: 'forgot', purpose: 'reset', route: 'quen-mat-khau', title: 'Khôi phục mật khẩu', heading: 'Quên mật khẩu?',
    sub: ['Nhập mã sinh viên hoặc email. Mã đặt lại chỉ được gửi tới email trường hoặc số điện thoại trong hồ sơ của bạn.', 'Nhập mã xác nhận đã gửi tới email trường hoặc số điện thoại trong hồ sơ.', 'Tạo mật khẩu mới cho tài khoản của bạn.'],
    steps: ['Nhập tài khoản', 'Nhập mã xác nhận', 'Đặt mật khẩu mới'],
    inputLabel: 'Mã sinh viên hoặc email', inputIcon: 'mail', placeholder: 'Ví dụ: SV260001', sendText: 'Gửi mã đặt lại', changeText: 'Nhập tài khoản khác',
    why: '',
    pwIntro: () => 'Đặt mật khẩu mới. Sau khi đổi, mọi phiên đăng nhập cũ sẽ bị đăng xuất.',
    doneText: 'Đặt mật khẩu mới',
    complete: (ticket, pw) => XM.completeReset(ticket, pw),
    onDone: (r) => { App.st.login = { role: 'student', id: r.sid }; App.toast('Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.'); App.go('dang-nhap'); },
  });

  // hộp thư mô phỏng: thay cho email / SMS thật trong bản demo
  P['hop-thu-demo'] = {
    title: 'Hộp thư mô phỏng',
    render: () => {
      const st = App.state('mbox', { addr: '' });
      const list = st.addr ? XM.inbox(st.addr) : [];
      const item = (m) => `<article class="xm-mail ${m.code ? 'has-code' : ''}"><header><span class="xm-ch">${ic(m.channel === 'sms' ? 'smartphone' : 'mail')}${m.channel === 'sms' ? 'SMS' : 'Email'}</span><b>${esc(m.subject)}</b><small>${esc(m.at)}</small></header><p>${esc(m.body)}</p>${m.code ? `<div class="xm-code"><span>${esc(m.code)}</span><button type="button" class="btn btn-sm btn-outline" data-copy="${esc(m.code)}">${ic('copy')}Sao chép</button></div>` : ''}</article>`;
      return `${App.pubHeader('hop-thu-demo')}<section class="pbanner"><img class="art" src="${K.A('bn_giaitrinh')}" alt=""><div class="pbanner-in">${App.crumb([['Trang chủ', 'trang-chu'], 'Hộp thư mô phỏng'])}<h1>Hộp thư mô phỏng</h1><p>Bản demo không gửi email hay SMS thật. Thư gửi tới email trường và tin nhắn tới số điện thoại trong hồ sơ được lưu tại đây.</p></div></section>
        <div class="gpage"><div class="grid resp-1" style="grid-template-columns:400px 1fr;gap:18px;align-items:start">
          <form class="card pad" id="mb-f" novalidate><h3 class="card-t" style="font-size:20px">${ic('inbox')}Mở hộp thư</h3>
            <div class="field" style="margin-top:14px"><label for="mb-addr">Email hoặc số điện thoại <span class="req">*</span></label><div class="iwrap">${ic('at-sign')}<input id="mb-addr" class="input" placeholder="sv260401@st.dhna.edu.vn" value="${esc(st.addr)}"></div></div>
            <p class="err" id="mb-err" hidden></p><button class="btn btn-red btn-block" style="margin-top:14px">${ic('mail-open')}Mở hộp thư</button>
            <div class="xm-warn" style="margin-top:14px">${ic('triangle-alert')}<span>Trang này chỉ có trong bản demo. Khi vận hành thật, mã được gửi qua email/SMS và chỉ chủ hộp thư mới đọc được. Không bao giờ cung cấp mã cho người khác.</span></div>
            <p class="muted small" style="margin-top:10px">Địa chỉ email trường có dạng <b>mã sinh viên viết thường</b>@st.dhna.edu.vn.</p></form>
          <div class="card pad">${st.addr ? `<h3 class="card-t" style="font-size:20px">${ic('mail')}${esc(st.addr)} <small class="muted" style="font-weight:400">(${list.length} thư)</small></h3><div class="xm-mails">${list.map(item).join('') || '<div class="empty14">' + ic('inbox') + '<p>Hộp thư trống.</p></div>'}</div>${list.length ? '<button class="btn btn-outline" id="mb-reload" style="margin-top:12px">' + ic('refresh-cw') + 'Tải lại</button>' : ''}`
        : `<div class="empty14">${ic('inbox')}<p>Nhập email hoặc số điện thoại để xem thư.</p></div>`}</div></div></div>${App.pubFooter()}`;
    },
    mount: (root) => {
      const st = App.st.mbox;
      App.bindPubNav(root); if (App.bindFooter) App.bindFooter(root);
      root.querySelector('#mb-f').onsubmit = (e) => {
        e.preventDefault(); const a = root.querySelector('#mb-addr').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a) && !/^0\d{9}$/.test(a.replace(/[\s.]/g, ''))) return errBox(root, '#mb-err').show('Nhập email hoặc số điện thoại 10 chữ số.');
        st.addr = a; App.refresh();
      };
      const rl = root.querySelector('#mb-reload'); if (rl) rl.onclick = () => App.refresh();
      root.querySelectorAll('[data-copy]').forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); App.toast('Đã sao chép mã'); } catch (e) { App.toast('Không sao chép được. Hãy chọn và sao chép thủ công.', 'err'); } });
    },
  };

  // ======================================================================= SINH VIÊN
  // chặn đăng ký lưu trú khi chưa đủ căn cứ
  const regPage = P['sv-dang-ky-luu-tru'];
  const gate = (u, g) => App.shell({ role: 'student', active: 'sv-ho-so', logo: 'inline', notif: 'dot', search: 'Tìm dịch vụ, thông báo, hướng dẫn...', foot: 'illus', sbw: 262 }, `${App.phead({ cls: 'compact', crumb: [['Trang chủ', 'sv-tong-quan'], ['Lưu trú', 'sv-ho-so'], 'Đăng ký lưu trú'], title: 'Đăng ký lưu trú', desc: 'Hồ sơ của bạn cần đủ căn cứ trước khi gửi đăng ký.' })}
    <div class="card pad xm-gate"><span class="amen-ic red">${ic('shield-alert')}</span><div><h2 style="font-size:22px">Chưa thể gửi đăng ký lưu trú</h2><ul>${g.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="row" style="flex-wrap:wrap;margin-top:14px">${g.status.account.state !== 'linked' ? `<button class="btn btn-red" data-xm-relink>${ic('mail-check')}Kích hoạt lại qua email trường</button>` : ''}${g.status.roster.state === 'mismatch' || g.status.roster.state === 'inactive' || g.status.roster.state === 'not-found' ? `<button class="btn btn-outline" data-go="sv-ho-tro">${ic('message-square')}Gửi yêu cầu điều chỉnh</button>` : ''}<button class="btn btn-outline" data-go="sv-tong-quan">Về trang tổng quan</button></div></div></div>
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
      // kiểm tra lại ngay lúc gửi (trạng thái có thể đổi khi trang đang mở)
      const send = root.querySelector('#r-send');
      if (send && send.onclick) { const orig = send.onclick; send.onclick = (e) => { const g = XM.canApply(u.id); if (!g.ok) { App.toast(g.reasons[0], 'err'); return App.refresh(); } return orig.call(send, e); }; }
    },
  };
  // thẻ trạng thái xác minh trong trang hồ sơ lưu trú
  const hs = P['sv-ho-so']; const hsRender = hs.render;
  hs.render = (p) => {
    const html = hsRender(p); const u = K.me(); const nav = V4 && V4.stayNav ? V4.stayNav('sv-ho-so') : '';
    if (!u || !nav || !html.includes(nav)) return html;
    return html.replace(nav, nav + App.xmStatusCard(u.id));
  };

  // ======================================================================= BAN QUẢN LÝ
  const addNav = (nav, after, item) => { if (!nav || nav.some((x) => x[0] === item[0])) return; const i = nav.findIndex((x) => x[0] === after); nav.splice(i < 0 ? nav.length - 1 : i + 1, 0, item); };
  addNav(App.QL_NAV, 'ql-sinh-vien', ['ql-xac-minh', 'Xác minh', 'badge-check']);

  // chặn phân giường cho người chưa đủ căn cứ; sau khi phân giường mới thì chuyển sang chờ đối chiếu nhận phòng
  const origAssign = App.assignBed;
  App.assignBed = (s, code, bed, term, transferId, moveIn) => {
    const sameBed = !!(s && s.room === code && Number(s.bed) === Number(bed) && s.status === 'dang-o');
    if (s && !sameBed) {
      const g = XM.canApply(s.id);
      if (!g.ok) { App.toast('Chưa thể phân giường cho ' + s.name + ': ' + g.reasons[0], 'err'); return false; }
    }
    const ok = origAssign(s, code, bed, term, transferId, moveIn);
    if (ok && s && !sameBed && !XM.identityOk(s.id)) {
      const app = (K.db.applications || []).filter((a) => a.student === s.id && a.status === 'da-duyet').pop();
      const idv = XM.markApproved(s.id, { id: app && app.id, moveIn: moveIn || (app && app.moveIn) });
      if (app && !app.history.some((h) => h.t === 'Chờ đối chiếu nhận phòng')) app.history.push({ t: 'Chờ đối chiếu nhận phòng', d: K.now(), s: 'Mang CCCD gắn chip đến quầy Ban quản lý trước ' + dmy(idv.deadline) + ' để nhận phòng.' });
      notify(s.id, 'Mang CCCD đến nhận phòng trước ' + dmy(idv.deadline), 'Chỗ ở của bạn tại giường ' + b2(bed) + ' phòng ' + code + ' đang được giữ. Vui lòng mang CCCD gắn chip (hoặc tài khoản VNeID mức 2) đến quầy Ban quản lý tầng 1 trước ngày ' + dmy(idv.deadline) + ' để cán bộ đối chiếu và bàn giao phòng. Quá hạn, chỗ giữ có thể bị hủy.');
      K.save();
    }
    return ok;
  };

  // bảng kết quả xác minh trong trang duyệt hồ sơ
  App.xmAppPanel = (a) => {
    if (!a || a.kind === 'checkout') return '';
    const st = XM.status(a.student);
    return `<div class="card xm-panel"><div class="card-h" style="padding:0 0 10px"><h3 style="font-size:19px">${ic('shield-check')}Kết quả xác minh</h3>${st.eligible ? xb('Đủ căn cứ', 'green', 'circle-check') : xb('Chưa đủ căn cứ', 'red', 'circle-alert')}</div>${statusGrid(st, true)}
      ${st.roster.state === 'mismatch' ? `<div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" data-xm-adopt="${esc(a.student)}">${ic('refresh-cw')}Cập nhật tài khoản theo nguồn trường</button><small class="muted">Chỉ làm khi đã xác nhận với Phòng Đào tạo.</small></div>` : ''}</div>`;
  };
  App.xmBlocked = (a, reasons) => App.modal({ title: 'Chưa thể duyệt hồ sơ ' + esc(a.id), body: `<p style="margin-bottom:10px">Hồ sơ của <b>${esc(sname(a.student))}</b> (${esc(a.student)}) chưa đủ căn cứ:</p><ul class="xm-list">${reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p class="muted small" style="margin-top:10px">Có thể yêu cầu sinh viên bổ sung, chuyển Phòng Đào tạo xác nhận, hoặc từ chối hồ sơ kèm lý do.</p>`,
    foot: `<button class="btn btn-outline" data-x>Đóng</button><button class="btn btn-red" data-ok>${ic('badge-check')}Mở trang Xác minh</button>`, onMount: (el, close) => { el.querySelector('[data-ok]').onclick = () => { close(); App.st.xm = Object.assign(App.st.xm || {}, { tab: 'queue' }); App.go('ql-xac-minh'); }; } });
  const apMount = P['ql-ho-so'].mount;
  P['ql-ho-so'].mount = (root) => {
    apMount(root);
    root.querySelectorAll('[data-xm-adopt]').forEach((b) => b.onclick = () => App.confirm('Cập nhật theo nguồn trường', 'Thay họ tên, khoa, lớp trên tài khoản <b>' + esc(b.dataset.xmAdopt) + '</b> bằng thông tin trong danh sách chuẩn của trường? Thao tác được ghi nhật ký.', 'Cập nhật', () => { const r = XM.adoptRoster(b.dataset.xmAdopt, 'Quản trị viên'); App.toast(r.ok ? 'Đã cập nhật theo nguồn trường' : r.message, r.ok ? 'ok' : 'err'); App.refresh(); }));
  };

  // ----------------------------------------------------------- đối chiếu nhận phòng (dùng ở quầy và khi bàn giao)
  App.xmCheckinModal = (sid, onDone) => {
    const s = K.student(sid); const rec = XM.rosterOf(sid);
    if (!s) return App.toast('Không tìm thấy sinh viên ' + sid, 'err');
    const idv = (s.verify && s.verify.identity) || {};
    const c = (K.db.contracts || []).find((x) => x.student === sid && x.status !== 'ket-thuc');
    App.modal({ title: 'Đối chiếu nhận phòng · ' + esc(s.name), wide: true,
      body: `<div class="xm-ck-head">${av(s.avatar, 64)}<div><b>${esc(s.name)}</b><small>${esc(s.id)}${s.room ? ' · Phòng ' + esc(s.room) + ' · Giường ' + b2(s.bed) : ''}${idv.deadline ? ' · Hạn ' + dmy(idv.deadline) : ''}</small>${rec ? `<small>Nguồn trường: ${esc(rec.name)} · ${esc(window.XMCore.STUDY[rec.studyStatus] || rec.studyStatus)} · CCCD ${rec.cccdLast4 ? '•••• ' + esc(rec.cccdLast4) : 'chưa có'}</small>` : '<small class="xm-bad-t">Không có trong danh sách chuẩn</small>'}</div></div>
        <div class="xm-steps"><div><span>1</span>Đọc chip CCCD bằng đầu đọc NFC (hoặc quét QR tài khoản VNeID mức 2). Hệ thống kiểm tra chữ ký số của chip.</div><div><span>2</span>So khuôn mặt người đứng trước quầy với ảnh lưu trong chip, không dùng ảnh do sinh viên tự nộp.</div><div><span>3</span>Hệ thống so số CCCD, họ tên, ngày sinh với hồ sơ của trường.</div></div>
        <div class="xm-demo" style="margin:12px 0">${ic('flask-conical')}<span><b>Bản demo:</b> chưa nối đầu đọc thật. <button type="button" class="link" data-chip="self">Mô phỏng chip của chính sinh viên</button> · <button type="button" class="link" data-chip="other">Mô phỏng CCCD của người khác</button></span></div>
        <div class="grid g3" style="gap:12px"><div class="field"><label for="ck-cccd">Số CCCD (đọc từ chip)</label><input id="ck-cccd" class="input" inputmode="numeric" maxlength="12" autocomplete="off"></div><div class="field"><label for="ck-name">Họ và tên (đọc từ chip)</label><input id="ck-name" class="input" autocomplete="off"></div><div class="field"><label for="ck-dob">Ngày sinh (đọc từ chip)</label><input id="ck-dob" type="date" class="input"></div></div>
        <div class="field" style="margin-top:12px"><label for="ck-method">Phương thức</label>${sel('ck-method', [['cccd-chip', 'CCCD gắn chip (đầu đọc NFC)'], ['vneid', 'Tài khoản định danh điện tử VNeID mức 2'], ['ho-chieu', 'Hộ chiếu (sinh viên quốc tế)']], 'cccd-chip')}</div>
        <label class="check" style="margin-top:12px;display:flex"><input type="checkbox" id="ck-chip">Chip đọc được và chữ ký số của chip hợp lệ</label>
        <label class="check" style="margin-top:8px;display:flex"><input type="checkbox" id="ck-face">Tôi đã so khuôn mặt người nhận phòng với ảnh trong chip và thấy khớp</label>
        <div id="ck-res" style="margin-top:12px"></div>`,
      foot: `<button class="btn btn-outline" data-x>Hủy</button><button class="btn btn-red" data-ok>${ic('scan-face')}Xác nhận đối chiếu</button>`,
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
          const r = XM.checkIn(sid, { cccd: q('#ck-cccd').value, name: q('#ck-name').value, dob: q('#ck-dob').value, method: q('#ck-method').value, chipOk: q('#ck-chip').checked, faceOk: q('#ck-face').checked }, 'Quản trị viên');
          if (r.ok) {
            close();
            App.toast(r.already ? 'Sinh viên đã được đối chiếu trước đó.' : 'Đối chiếu khớp. Đã xác nhận đúng người nhận phòng.');
            if (!r.already) notify(sid, 'Đã xác nhận nhận phòng', 'Ban quản lý đã đối chiếu CCCD của bạn tại quầy. Hãy hoàn tất biên bản bàn giao tài sản với cán bộ.');
            K.save();
            return onDone ? onDone(c) : App.refresh();
          }
          q('#ck-res').innerHTML = `<div class="xm-res bad">${ic('circle-alert')}<div><b>${r.error === 'mismatch' ? 'Không khớp, chưa giao phòng' : 'Chưa đủ thông tin'}</b><ul>${r.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${r.flagged ? '<p>Hồ sơ đã được gắn cờ nghi vấn và chuyển vào hàng đợi cần xác minh.</p>' : ''}</div></div>`;
          App.icons(q('#ck-res'));
        };
      } });
  };
  // không lập biên bản bàn giao (kích hoạt quyền cư trú) khi chưa đối chiếu
  App.xmBeforeHandover = (c, proceed) => {
    if (!c || c.status !== 'cho-ban-giao' || !K.student(c.student) || XM.identityOk(c.student)) return proceed();
    App.toast('Cần đối chiếu CCCD của người nhận phòng trước khi lập biên bản bàn giao.', 'err');
    App.xmCheckinModal(c.student, () => proceed());
  };

  // ----------------------------------------------------------- trang Xác minh
  const EV = {
    'code-sent': 'Gửi mã xác nhận', 'code-unknown': 'Yêu cầu mã cho thông tin không có trong hệ thống', 'code-already': 'Yêu cầu kích hoạt tài khoản đã kích hoạt', 'code-inactive': 'Yêu cầu kích hoạt của SV không còn đang học', 'code-no-channel': 'Không có kênh liên hệ để gửi mã',
    'code-wrong': 'Nhập sai mã xác nhận', 'code-locked': 'Hủy mã do nhập sai nhiều lần', 'code-ok': 'Nhập đúng mã xác nhận', activated: 'Kích hoạt tài khoản', 'legacy-relinked': 'Liên kết lại tài khoản cũ',
    'password-reset': 'Đặt lại mật khẩu', 'password-changed': 'Đổi mật khẩu', 'admin-password-changed': 'Đổi mật khẩu quản trị', 'admin-password-fail': 'Sai mật khẩu hiện tại khi đổi mật khẩu quản trị', 'admin-reset-sent': 'Cán bộ gửi mã đặt lại mật khẩu',
    'login-ok': 'Đăng nhập thành công', 'login-fail': 'Đăng nhập sai', lock: 'Tạm khóa do sai nhiều lần', unlock: 'Cán bộ mở khóa tài khoản', 'rate-limit': 'Chặn do gửi quá nhiều yêu cầu',
    'hold-approved': 'Giữ chỗ, chờ đối chiếu nhận phòng', 'hold-cancelled': 'Hủy giữ chỗ', 'checkin-ok': 'Đối chiếu nhận phòng khớp', 'checkin-fail': 'Đối chiếu nhận phòng không khớp',
    'roster-seed': 'Khởi tạo danh sách chuẩn', 'roster-import': 'Nhập danh sách chuẩn', 'roster-channel-changed': 'Đổi kênh liên hệ của tài khoản đã kích hoạt', 'roster-inactive-resident': 'SV đang ở chuyển sang không còn đang học', 'adopt-roster': 'Cập nhật tài khoản theo nguồn trường',
  };
  const EV_BAD = ['code-locked', 'login-fail', 'lock', 'rate-limit', 'checkin-fail', 'code-unknown', 'roster-inactive-resident', 'admin-password-fail'];
  const GROUPS = { '': 'Tất cả sự kiện', act: 'Kích hoạt & mã xác nhận', login: 'Đăng nhập & mật khẩu', checkin: 'Giữ chỗ & nhận phòng', roster: 'Danh sách chuẩn' };
  const inGroup = (t, g) => !g || (g === 'act' ? /^code-|^activated$|^legacy-relinked$/.test(t) : g === 'login' ? /^login-|^lock$|^unlock$|password|^admin-|^rate-limit$/.test(t) : g === 'checkin' ? /^hold-|^checkin-/.test(t) : /^roster-|^adopt-roster$/.test(t));
  const evDetail = (e) => [e.purpose ? (e.purpose === 'reset' ? 'đặt lại mật khẩu' : e.purpose === 'activate' ? 'kích hoạt' : '') : '', e.channel ? (e.channel === 'sms' ? 'SMS' : 'email') + (e.to ? ' ' + e.to : '') : '', e.scope ? 'theo ' + e.scope : '', e.app ? 'hồ sơ ' + e.app : '', e.deadline ? 'hạn ' + dmy(e.deadline) : '', e.cccdLast4 ? 'CCCD •••• ' + e.cccdLast4 : '', e.batch ? 'đợt ' + e.batch : '', e.count ? e.count + ' bản ghi' : '', e.reasons ? e.reasons.join(' ') : '', e.reason || '', e.study ? 'tình trạng ' + (window.XMCore.STUDY[e.study] || e.study) : '', e.before && e.after ? '“' + e.before + '” → “' + e.after + '”' : ''].filter(Boolean).join(' · ');
  const LV = { cao: ['Ưu tiên cao', 'red'], tb: ['Cần xử lý', 'orange'], thap: ['Theo dõi', 'gray'] };
  const TABS = [['queue', 'Cần xác minh', 'list-checks'], ['checkin', 'Đối chiếu nhận phòng', 'scan-face'], ['roster', 'Danh sách chuẩn', 'database'], ['log', 'Nhật ký', 'history']];

  P['ql-xac-minh'] = {
    role: 'admin', title: 'Xác minh sinh viên',
    render: () => {
      const st = App.state('xm', { tab: 'queue', q: '', rq: '', grp: '', ck: '' });
      const d = XM.ensureState();
      const recs = d.roster.records; const nRec = Object.keys(recs).length;
      const nLinked = K.db.students.filter((s) => s.verify && s.verify.account && s.verify.account.status === 'linked').length;
      const pend = K.db.students.filter((s) => s.verify && s.verify.identity && s.verify.identity.status === 'pending');
      const queue = XM.queue();
      const kpi = [['database', 'Danh sách chuẩn', nRec + ' sinh viên', 'Đợt mới nhất ' + (d.roster.batches[0] ? d.roster.batches[0].id + ' · ' + dmy(d.roster.batches[0].effective) : '—')], ['user-check', 'Đã kích hoạt', nLinked + ' tài khoản', 'Qua email trường hoặc SMS hồ sơ'], ['scan-face', 'Chờ nhận phòng', pend.length + ' sinh viên', pend.filter((s) => XM.status(s.id).identity.overdue).length + ' quá hạn'], ['shield-alert', 'Cần xử lý', queue.length + ' mục', queue.filter((x) => x.level === 'cao').length + ' ưu tiên cao']];
      let body = '';
      if (st.tab === 'queue') {
        body = queue.length ? `<div class="xm-queue">${queue.map((x, i) => `<div class="card xm-q ${x.level}"><div class="xm-q-h">${xb(LV[x.level][0], LV[x.level][1])}<b>${esc(x.title)}</b></div><div class="xm-q-who">${av((K.student(x.sid) || {}).avatar, 40)}<span><b>${esc(sname(x.sid))}</b><small>${esc(x.sid)}${x.app ? ' · ' + esc(x.app) : ''}</small></span></div><ul>${x.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><div class="row xm-q-a" style="flex-wrap:wrap">${qActions(x, i)}</div></div>`).join('')}</div>`
          : `<div class="card pad empty14">${ic('circle-check')}<p>Không có mục nào cần xử lý.</p></div>`;
      } else if (st.tab === 'checkin') {
        const q = st.ck.trim().toLowerCase();
        let list = pend.slice();
        if (q) list = K.db.students.filter((s) => s.id.toLowerCase().includes(q) || window.XMCore.stripAccents(s.name).includes(window.XMCore.stripAccents(q))).slice(0, 30);
        body = `<div class="card pad"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:12px"><div><h2 style="font-size:21px">Quầy đối chiếu nhận phòng</h2><p class="muted small" style="margin-top:4px">Quyền cư trú chỉ được kích hoạt sau khi cán bộ đối chiếu CCCD gắn chip với người thật. Đăng ký trực tuyến chỉ là giữ chỗ.</p></div>
          <div class="iwrap" style="min-width:280px">${ic('search')}<input id="xm-ck" class="input" placeholder="Tìm mã SV hoặc họ tên để đối chiếu..." value="${esc(st.ck)}"></div></div>
          <div class="tbl-wrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Sinh viên</th><th>Chỗ giữ</th><th>Hạn đối chiếu</th><th>Trạng thái</th><th class="c">Thao tác</th></tr></thead><tbody>${list.map((s) => { const idv = XM.status(s.id).identity; const dl = idv.deadline ? daysLeft(idv.deadline) : null; return `<tr><td><span class="who">${av(s.avatar, 44)}<span><b>${esc(s.name)}</b><small>${esc(s.id)}</small></span></span></td><td>${s.room ? esc(s.room) + ' · Giường ' + b2(s.bed) : '<span class="muted">—</span>'}</td><td>${idv.deadline ? dmy(idv.deadline) + ' ' + (dl < 0 ? xb('Quá hạn ' + -dl + ' ngày', 'red') : xb('Còn ' + dl + ' ngày', dl <= 1 ? 'orange' : 'blue')) : '<span class="muted">—</span>'}</td><td>${idv.state === 'verified' ? xb('Đã đối chiếu', 'green', 'circle-check') : idv.flag ? xb('Nghi vấn', 'red', 'triangle-alert') : idv.state === 'pending' ? xb('Chờ đối chiếu', 'orange', 'clock') : xb('Chưa giữ chỗ', 'gray')}</td><td class="c" style="white-space:nowrap">${idv.state !== 'verified' ? `<button class="btn btn-sm btn-red" data-ck="${esc(s.id)}">${ic('scan-face')}Đối chiếu</button>` : ''}${idv.overdue && s.room ? ` <button class="btn btn-sm btn-outline-red" data-cancel="${esc(s.id)}">Hủy giữ chỗ</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">${q ? 'Không tìm thấy sinh viên.' : 'Không có sinh viên nào đang chờ nhận phòng.'}</td></tr>`}</tbody></table></div></div>`;
      } else if (st.tab === 'roster') {
        const q = window.XMCore.stripAccents(st.rq.trim());
        const all = Object.values(recs);
        const found = q ? all.filter((r) => r.id.toLowerCase().includes(q) || window.XMCore.stripAccents(r.name).includes(q)) : all.slice(-12).reverse();
        body = `<div class="grid resp-1" style="grid-template-columns:1fr 1fr;gap:14px;align-items:start">
          <div class="card pad"><h2 style="font-size:21px">${ic('file-up')}Nhập danh sách của Phòng Đào tạo</h2><p class="muted small" style="margin-top:6px;line-height:1.6">Tệp CSV (UTF-8) có các cột: ma_sv, ho_ten, ngay_sinh, email, sdt, khoa, lop, khoa_hoc, tinh_trang, cccd. Hệ thống kiểm tra trùng, sai định dạng và đánh dấu thay đổi quan trọng trước khi nhập. Tệp còn lỗi sẽ không được nhập. Số CCCD chỉ được lưu dạng băm.</p>
            <div class="row" style="margin-top:12px;flex-wrap:wrap"><label class="btn btn-red" style="position:relative">${ic('file-up')}Chọn tệp danh sách<input type="file" id="xr-file" accept=".csv,.txt,text/csv" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label><button class="btn btn-outline" id="xr-tpl">${ic('download')}Tải tệp mẫu</button></div></div>
          <div class="card pad"><h2 style="font-size:21px">${ic('history')}Các đợt đã nhập</h2><div class="tbl-wrap" style="margin-top:10px"><table class="tbl compact"><thead><tr><th>Đợt</th><th>Đơn vị cung cấp</th><th>Hiệu lực</th><th class="c">Số SV</th><th>Nhập lúc</th></tr></thead><tbody>${d.roster.batches.map((bt) => `<tr title="${esc(bt.note || '')} · Mã kiểm tra ${esc(bt.checksum.slice(0, 16))}"><td><b>${esc(bt.id)}</b></td><td>${esc(bt.provider)}</td><td>${dmy(bt.effective)}</td><td class="c">${bt.count}${bt.changed ? ' <small class="muted">(' + bt.added + ' mới, ' + bt.changed + ' đổi)</small>' : ''}</td><td>${esc(bt.importedAt)}<small class="muted" style="display:block">${esc(bt.by)}</small></td></tr>`).join('')}</tbody></table></div></div></div>
          <div class="card pad" style="margin-top:14px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:12px"><h2 style="font-size:21px">Tra cứu danh sách chuẩn <small class="muted" style="font-weight:400">(${nRec} sinh viên)</small></h2><div class="iwrap" style="min-width:300px">${ic('search')}<input id="xr-q" class="input" placeholder="Tìm mã SV hoặc họ tên..." value="${esc(st.rq)}"></div></div>
          <div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Mã SV</th><th>Họ và tên</th><th>Khoa · Lớp</th><th>Tình trạng</th><th>Kênh nhận mã</th><th>CCCD</th><th>Tài khoản</th></tr></thead><tbody>${found.slice(0, 40).map((r) => { const s = K.student(r.id); const ch = XM.channelOf(r); const acc = XM.status(r.id).account.state; return `<tr><td><b>${esc(r.id)}</b></td><td>${esc(r.name)}</td><td>${esc([r.faculty, r.cls].filter(Boolean).join(' · ') || '—')}</td><td>${xb(window.XMCore.STUDY[r.studyStatus] || r.studyStatus, r.studyStatus === 'dang-hoc' ? 'green' : r.studyStatus === 'bao-luu' ? 'orange' : 'gray')}</td><td>${ch ? (ch.type === 'email' ? ic('mail') + ' ' + esc(window.XMCore.maskEmail(ch.to)) : ic('smartphone') + ' ' + esc(window.XMCore.maskPhone(ch.to))) : '<span class="xm-bad-t">Chưa có</span>'}</td><td>${r.cccdLast4 ? '•••• ' + esc(r.cccdLast4) : '—'}</td><td>${acc === 'linked' ? xb('Đã kích hoạt', 'green') : s ? xb('Chưa liên kết', 'orange') : xb('Chưa kích hoạt', 'gray')}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:20px">Không tìm thấy.</td></tr>'}</tbody></table></div>${found.length > 40 ? `<p class="muted small" style="margin-top:8px">Hiển thị 40 / ${found.length} kết quả. Nhập thêm để thu hẹp.</p>` : ''}</div>`;
      } else {
        const logs = d.xmLog.filter((e) => inGroup(e.type, st.grp)).slice(0, 200);
        body = `<div class="card pad"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:12px"><div><h2 style="font-size:21px">Nhật ký xác minh</h2><p class="muted small" style="margin-top:4px">Ghi lại mọi lần gửi mã, đăng nhập, nhận phòng và nhập danh sách. Không ghi mật khẩu, mã xác nhận hay số CCCD đầy đủ.</p></div><div style="width:260px">${sel('xm-grp', Object.entries(GROUPS), st.grp)}</div></div>
          <div class="tbl-wrap" style="margin-top:12px"><table class="tbl compact"><thead><tr><th>Thời gian</th><th>Sự kiện</th><th>Đối tượng</th><th>Thực hiện</th><th>Chi tiết</th></tr></thead><tbody>${logs.map((e) => `<tr><td style="white-space:nowrap">${esc(e.at)}</td><td>${EV_BAD.includes(e.type) ? `<span class="xm-bad-t">${esc(EV[e.type] || e.type)}</span>` : esc(EV[e.type] || e.type)}</td><td>${e.target ? esc(e.target) : '<span class="muted">—</span>'}</td><td>${esc(e.by || '')}</td><td class="small">${esc(evDetail(e))}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:20px">Chưa có sự kiện.</td></tr>'}</tbody></table></div><p class="muted small" style="margin-top:8px">Hiển thị ${logs.length} sự kiện gần nhất.</p></div>`;
      }
      return V4.adminShell({ active: 'ql-xac-minh', search: 'Tìm sinh viên, phòng, hồ sơ...' }, `
        <div><h1 style="font-size:34px;font-weight:800">Xác minh sinh viên</h1><p class="desc" style="font-size:17px;color:#4a5a7e;margin-top:4px">Danh tính lấy từ danh sách của trường, tài khoản kích hoạt qua kênh chính thức, người nhận phòng được đối chiếu CCCD tại quầy.</p></div>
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
      on('#xr-tpl', 'onclick', () => App.downloadCSV('mau-danh-sach-sinh-vien.csv', [['ma_sv', 'ho_ten', 'ngay_sinh', 'email', 'sdt', 'khoa', 'lop', 'khoa_hoc', 'tinh_trang', 'cccd'], ['SV260501', 'Phan Thị Hồng', '12/03/2008', 'sv260501@st.dhna.edu.vn', '0911000501', 'Kinh tế', 'KT K26A', '2026 – 2030', 'Đang học', '040308111222'], ['SV260502', 'Lò Văn Páo', '01/01/2008', '', '0911000502', 'Nông Lâm Ngư', 'NLN K26A', '2026 – 2030', 'Đang học', '']]));
      on('#xr-file', 'onchange', (e) => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 5 * 1024 * 1024) { e.target.value = ''; return App.toast('Tệp lớn hơn 5MB. Hãy chia nhỏ danh sách.', 'err'); }
        const rd = new FileReader();
        rd.onload = () => {
          const text = String(rd.result);
          if ((text.match(/�/g) || []).length > 3) { e.target.value = ''; return App.toast('Tệp không phải UTF-8. Trong Excel, chọn Lưu thành “CSV UTF-8”.', 'err'); }
          rosterPreview(XM.previewRoster(text), f.name); e.target.value = '';
        };
        rd.onerror = () => App.toast('Không đọc được tệp.', 'err');
        rd.readAsText(f, 'utf-8');
      });
    },
  };
  function qActions(x) {
    const btn = (a, t, i, cls) => `<button class="btn btn-sm ${cls || 'btn-outline'}" data-qa="${a}" data-sid="${esc(x.sid)}" data-app="${esc(x.app || '')}">${ic(i)}${t}</button>`;
    const out = [];
    if (x.kind === 'app') out.push(btn('app', 'Mở hồ sơ', 'file-text', 'btn-red'));
    if (x.kind === 'app' && XM.status(x.sid).roster.state === 'mismatch') out.push(btn('adopt', 'Cập nhật theo nguồn trường', 'refresh-cw'));
    if (x.kind === 'checkin') out.push(btn('ck', 'Đối chiếu', 'scan-face', 'btn-red'));
    if (x.kind === 'lock') out.push(btn('unlock', 'Mở khóa', 'lock-open'));
    if (x.kind === 'code' || x.kind === 'resident' || x.kind === 'legacy' || x.kind === 'lock') out.push(btn('sv', 'Xem sinh viên', 'user-round'));
    return out.join('');
  }
  function queueAction(a, sid, app) {
    if (a === 'app') { App.st.apps = Object.assign(App.st.apps || {}, { tab: (K.db.applications.find((y) => y.id === app) || {}).status || 'cho-duyet', sel: app, q: '', khu: '', type: '' }); return App.go('ql-ho-so'); }
    if (a === 'adopt') return App.confirm('Cập nhật theo nguồn trường', 'Thay họ tên, khoa, lớp trên tài khoản <b>' + esc(sid) + '</b> bằng thông tin trong danh sách chuẩn? Chỉ làm khi đã xác nhận với Phòng Đào tạo.', 'Cập nhật', () => { const r = XM.adoptRoster(sid, 'Quản trị viên'); App.toast(r.ok ? 'Đã cập nhật theo nguồn trường' : r.message, r.ok ? 'ok' : 'err'); App.refresh(); });
    if (a === 'ck') return App.xmCheckinModal(sid, (c) => afterCheckin(c));
    if (a === 'unlock') return App.confirm('Mở khóa tài khoản', 'Mở khóa tài khoản <b>' + esc(sid) + '</b>? Chỉ làm khi đã liên hệ được sinh viên qua kênh chính thức.', 'Mở khóa', () => { const r = XM.unlockStudent(sid, 'Quản trị viên'); App.toast(r.ok ? 'Đã mở khóa tài khoản ' + sid : r.message, r.ok ? 'ok' : 'err'); App.refresh(); });
    if (a === 'sv' && K.student(sid)) { App.st.students = Object.assign(App.st.students || {}, { q: sid, sel: sid, khu: '', status: '', page: 1, open: true }); return App.go('ql-sinh-vien'); }
    App.toast('Sinh viên chưa có tài khoản trên hệ thống.', 'err');
  }
  function afterCheckin(c) {
    if (c && c.status === 'cho-ban-giao') return App.confirm('Lập biên bản bàn giao', 'Đối chiếu đã khớp. Mở hợp đồng <b>' + esc(c.id) + '</b> để lập biên bản bàn giao tài sản và kích hoạt quyền cư trú?', 'Mở hợp đồng', () => { App.st.contracts = Object.assign(App.st.contracts || {}, { tab: 'cho-ban-giao', sel: c.id, q: '', pg: 1 }); App.go('ql-hop-dong'); });
    App.refresh();
  }
  function cancelHold(sid) {
    const s = K.student(sid); if (!s || !s.room) return;
    App.confirm('Hủy giữ chỗ', 'Sinh viên <b>' + esc(s.name) + '</b> quá hạn đối chiếu nhận phòng. Hủy giữ chỗ giường ' + b2(s.bed) + ' phòng ' + esc(s.room) + ' và giải phóng giường? Sinh viên sẽ nhận thông báo.', 'Hủy giữ chỗ', () => {
      const room = s.room, bed = s.bed;
      App.checkoutStudent(s);
      XM.cancelHold(sid, 'Quá hạn đối chiếu nhận phòng', 'Quản trị viên');
      const app = (K.db.applications || []).filter((a) => a.student === sid && a.status === 'da-duyet').pop();
      if (app) app.history.push({ t: 'Hủy giữ chỗ', d: K.now(), s: 'Quá hạn đối chiếu nhận phòng, giường ' + b2(bed) + ' phòng ' + room + ' đã được giải phóng.' });
      notify(sid, 'Chỗ giữ đã bị hủy', 'Bạn không đến đối chiếu nhận phòng trước hạn nên chỗ giữ tại giường ' + b2(bed) + ' phòng ' + room + ' đã được hủy. Liên hệ Ban quản lý nếu cần đăng ký lại.');
      K.save(); App.refresh();
    }, true);
  }
  function rosterPreview(p, fileName) {
    const D = p.diff || { added: [], changed: [], same: 0, missing: 0 };
    const risky = D.changed.filter((c) => c.risky).length;
    const chips = [['Hợp lệ', p.valid.length, 'green'], ['Lỗi', p.errors.length, p.errors.length ? 'red' : 'gray'], ['Thêm mới', D.added.length, 'blue'], ['Thay đổi', D.changed.length + (risky ? ' (' + risky + ' quan trọng)' : ''), risky ? 'orange' : 'blue'], ['Không đổi', D.same, 'gray'], ['Không có trong tệp (giữ nguyên)', D.missing || 0, 'gray']];
    const canApply = !p.errors.length && p.valid.length;
    App.modal({ title: 'Kiểm tra tệp ' + esc(fileName || ''), wide: true,
      body: `<div class="xm-chips">${chips.map(([t, n, c]) => `<span class="badge b-${c}">${t}: <b>${n}</b></span>`).join('')}</div>
        ${p.errors.length ? `<div class="xm-res bad" style="margin-top:12px">${ic('circle-alert')}<div><b>Tệp còn ${p.errors.length} lỗi, chưa thể nhập. Sửa tệp rồi chọn lại.</b><ul>${p.errors.slice(0, 30).map((x) => `<li>${esc(x.msg)}</li>`).join('')}${p.errors.length > 30 ? `<li>… và ${p.errors.length - 30} lỗi khác.</li>` : ''}</ul></div></div>` : ''}
        ${p.warnings.length ? `<div class="xm-warn" style="margin-top:12px">${ic('triangle-alert')}<span>${p.warnings.map(esc).join('<br>')}</span></div>` : ''}
        ${D.changed.length ? `<h3 style="font-size:17px;margin-top:14px">Thay đổi so với danh sách hiện có</h3><div class="tbl-wrap" style="max-height:34vh;overflow:auto;margin-top:6px"><table class="tbl compact"><thead><tr><th>Mã SV</th><th>Họ tên</th><th>Thay đổi</th></tr></thead><tbody>${D.changed.slice(0, 60).map((c) => `<tr><td><b>${esc(c.id)}</b>${c.risky ? '<br>' + xb('Quan trọng', 'orange') : ''}</td><td>${esc(c.name)}</td><td class="small">${c.fields.map((f) => `<div${f.risky ? ' class="xm-bad-t"' : ''}>${esc(f.label)}: ${esc(f.old)} → <b>${esc(f.new)}</b></div>`).join('')}</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${canApply ? `<div class="grid g2" style="gap:12px;margin-top:14px"><div class="field"><label for="xr-prov">Đơn vị / người cung cấp danh sách <span class="req">*</span></label><input id="xr-prov" class="input" value="Phòng Đào tạo" maxlength="120"></div><div class="field"><label for="xr-eff">Ngày hiệu lực <span class="req">*</span></label><input id="xr-eff" type="date" class="input" value="${window.XMCore.isoDate(Date.now())}"></div></div>
          <div class="field" style="margin-top:12px"><label for="xr-note">Căn cứ / ghi chú ${risky ? '<span class="req">*</span>' : ''}</label><textarea id="xr-note" class="textarea" maxlength="500" placeholder="Ví dụ: Công văn 123/PĐT ngày 30/11/2026${risky ? ' (bắt buộc vì có thay đổi quan trọng)' : ''}"></textarea></div>` : ''}`,
      foot: `<button class="btn btn-outline" data-x>${canApply ? 'Hủy' : 'Đóng'}</button>${canApply ? `<button class="btn btn-red" data-ok>${ic('database')}Nhập ${p.valid.length} sinh viên</button>` : ''}`,
      onMount: (el, close) => {
        const ok = el.querySelector('[data-ok]');
        if (ok) ok.onclick = () => {
          const r = XM.applyRoster(p, { provider: el.querySelector('#xr-prov').value, effective: el.querySelector('#xr-eff').value, note: el.querySelector('#xr-note').value, by: 'Quản trị viên', fileName });
          if (!r.ok) return App.toast(r.message, 'err');
          close(); App.toast('Đã nhập đợt ' + r.batch.id + ': ' + r.batch.added + ' mới, ' + r.batch.changed + ' thay đổi.'); App.refresh();
        };
      } });
  }

  // nhãn trạng thái xác minh ngắn cho danh sách sinh viên
  App.xmBadges = (sid) => {
    const st = XM.status(sid);
    const out = [];
    if (st.account.state !== 'linked') out.push(xb(st.account.state === 'legacy' ? 'Tài khoản chưa liên kết' : 'Chưa kích hoạt', 'orange', 'user-x'));
    if (st.roster.state !== 'matched') out.push(xb(st.roster.state === 'inactive' ? st.roster.studyLabel : st.roster.state === 'mismatch' ? 'Khác nguồn trường' : 'Không có trong DS trường', 'red', 'database'));
    if (st.identity.state === 'pending') out.push(xb(st.identity.overdue ? 'Quá hạn nhận phòng' : 'Chờ đối chiếu nhận phòng', st.identity.overdue ? 'red' : 'orange', 'scan-face'));
    if (st.identity.state === 'verified') out.push(xb('Đã đối chiếu CCCD', 'green', 'scan-face'));
    return out.join(' ');
  };
})();
