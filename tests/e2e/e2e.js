/* Kiểm thử toàn luồng trên giao diện thật (chạy trong trình duyệt).
   Cách chạy: tại thư mục gốc của dự án, chạy  python -m http.server 8765 --bind 127.0.0.1
   rồi mở http://127.0.0.1:8765/tests/e2e/  — kết quả hiện bên trái, ứng dụng chạy trong khung bên phải.
   Mỗi kịch bản bắt đầu từ dữ liệu mẫu sạch: bộ kiểm thử xóa dữ liệu "ktx-*" trong bộ nhớ trình duyệt của trang này. */
(function () {
  'use strict';
  // ?app=dist để kiểm thử bản đóng gói (ktx-dist, bản đăng lên GitHub Pages); mặc định kiểm thử mã nguồn ktx-website
  const APP_URL = new URLSearchParams(location.search).get('app') === 'dist' ? '../../ktx-dist/index.html' : '../../ktx-website/index.html';
  document.title += APP_URL.includes('dist') ? ' (bản đóng gói)' : ' (mã nguồn)';
  const frame = document.getElementById('app');
  const logEl = document.getElementById('log');
  const sumEl = document.getElementById('sum');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let w = null; // cửa sổ của ứng dụng trong iframe

  // ---------------------------------------------------------------- tiện ích
  function clearStore() {
    Object.keys(localStorage).filter((k) => k.startsWith('ktx')).forEach((k) => localStorage.removeItem(k));
    Object.keys(sessionStorage).filter((k) => k.startsWith('ktx')).forEach((k) => sessionStorage.removeItem(k));
  }
  function load(hash, query, before) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Ứng dụng không tải được trong 20 giây')), 20000);
      frame.onload = async () => {
        clearTimeout(t);
        w = frame.contentWindow;
        try {
          // tắt hiệu ứng chuyển trang để kiểm thử chạy tuần tự, không đổi logic ứng dụng
          w.document.startViewTransition = null;
          w.__errors = [];
          w.addEventListener('error', (e) => w.__errors.push(String(e.message)));
          w.addEventListener('unhandledrejection', (e) => w.__errors.push(String(e.reason && e.reason.message || e.reason)));
          await until(() => w.App && w.KTX && w.App.XM && w.App.route, 8000, 'ứng dụng khởi động');
          resolve(w);
        } catch (e) { reject(e); }
      };
      if (before) before();
      frame.src = APP_URL + (query || '') + (query ? '&' : '?') + 't=' + Date.now() + '#' + (hash || 'trang-chu');
    });
  }
  const fresh = (hash, query) => load(hash, query, clearStore);
  async function until(fn, ms, what) {
    const end = Date.now() + (ms || 5000);
    for (;;) { let v; try { v = fn(); } catch (e) { v = false; } if (v) return v; if (Date.now() > end) throw new Error('Hết thời gian chờ: ' + (what || fn.toString().slice(0, 80))); await sleep(25); }
  }
  const $ = (sel) => w.document.querySelector(sel);
  const $$ = (sel) => [...w.document.querySelectorAll(sel)];
  const need = (sel) => { const el = $(sel); if (!el) throw new Error('Không thấy phần tử ' + sel + ' trên trang ' + w.App.route); return el; };
  const fill = (sel, v) => { const el = need(sel); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const submit = (sel) => need(sel).dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
  const click = (sel) => need(sel).click();
  const lastModal = () => $$('.modal-bg').pop();
  const inModal = (sel) => { const m = lastModal(); const el = m && m.querySelector(sel); if (!el) throw new Error('Không thấy ' + sel + ' trong hộp thoại'); return el; };
  const lastToast = () => { const t = $$('#toasts .toast span').pop(); return t ? t.textContent : ''; };
  const go = (tok) => w.App.render(tok);
  const db = () => w.KTX.db;
  const text = () => w.document.getElementById('app').textContent;
  const officialMail = (sid) => sid.toLowerCase() + '@st.dhna.edu.vn';
  const lastCode = (to) => { const m = db().mailbox.find((x) => x.to === to && x.code); return m && m.code; };
  async function login(role, id, pw) {
    w.App.st.login = { role }; go('dang-nhap');
    fill('#lg-id', id); fill('#lg-pw', pw); submit('#lg-form');
    await until(() => w.App.route !== 'dang-nhap' || !need('#lg-err').hidden, 8000, 'kết quả đăng nhập');
    return w.App.route !== 'dang-nhap';
  }
  const asAdmin = () => login('admin', 'admin', 'admin123');
  async function activate(sid, pw) {
    w.App.st.act = null; go('dang-ky');
    fill('#xf-in', sid); submit('#xf-form');
    await until(() => $('#xf-code'), 3000, 'bước nhập mã');
    fill('#xf-code', lastCode(officialMail(sid))); submit('#xf-form');
    await until(() => $('#xf-pw'), 3000, 'bước đặt mật khẩu');
    fill('#xf-pw', pw); fill('#xf-pw2', pw); submit('#xf-form');
    await until(() => w.App.route === 'sv-tong-quan', 8000, 'vào cổng sinh viên');
  }

  // ---------------------------------------------------------------- khung chạy
  const scenarios = [];
  const sc = (name, fn) => scenarios.push({ name, fn });
  function ok(cond, msg) { if (!cond) throw new Error(msg); current.checks.push(msg); }
  function eq(a, b, msg) { if (a !== b) throw new Error(msg + ' (nhận được: ' + JSON.stringify(a) + ', mong đợi: ' + JSON.stringify(b) + ')'); current.checks.push(msg); }
  let current = null;

  // ================================================================ KỊCH BẢN
  sc('Không còn cửa sau ?as=admin để vào trang quản lý', async () => {
    await fresh('ql-tong-quan', '?as=admin');
    eq(w.App.route, 'dang-nhap', 'Mở ?as=admin#ql-tong-quan bị chuyển về trang đăng nhập');
    eq(db().session, null, 'Không có phiên quản trị nào được tạo');
    await load('sv-tong-quan', '?as=student');
    eq(w.App.route, 'dang-nhap', 'Mở ?as=student cũng phải đăng nhập');
  });

  sc('Trang đăng ký không còn cho tự khai họ tên, email, số điện thoại', async () => {
    await fresh('dang-ky');
    ok(!!$('#xf-in'), 'Chỉ có ô nhập mã sinh viên');
    ok(!$('input[type=email]') && !$('#rg-name') && !$('#rg-mail') && !$('#rg-phone'), 'Không có ô họ tên, email, số điện thoại tự khai');
    ok(text().includes('Vì sao không có ô nhập email'), 'Có giải thích vì sao không cho nhập email');
  });

  sc('Kích hoạt tài khoản trọn luồng qua giao diện (SV260402)', async () => {
    await fresh('dang-ky');
    fill('#xf-in', 'sv 260402'); submit('#xf-form');
    await until(() => $('#xf-code'), 3000, 'bước 2');
    const msg = need('.xm-info').textContent;
    ok(msg.includes('Nếu mã sinh viên có trong danh sách'), 'Thông báo chung, không xác nhận mã SV có tồn tại');
    ok(need('#xf-resend').disabled, 'Nút gửi lại bị khóa 60 giây');
    // xem mã trong hộp thư mô phỏng
    const code = lastCode(officialMail('SV260402'));
    ok(/^\d{6}$/.test(code), 'Mã 6 chữ số được gửi tới email trường sv260402@st.dhna.edu.vn');
    ok(!text().includes(code), 'Mã KHÔNG hiển thị trên trang kích hoạt');
    const saved = Object.assign({}, w.App.st.act);
    go('hop-thu-demo'); fill('#mb-addr', officialMail('SV260402')); submit('#mb-f');
    ok(need('.xm-code span').textContent === code, 'Hộp thư mô phỏng của chủ email hiển thị đúng mã');
    w.App.st.act = saved; go('dang-ky');
    fill('#xf-code', code === '000000' ? '111111' : '000000'); submit('#xf-form');
    ok(!need('#xf-err').hidden && need('#xf-err').textContent.includes('không đúng'), 'Nhập sai mã bị báo lỗi');
    fill('#xf-code', code); submit('#xf-form');
    await until(() => $('#xf-pw'), 3000, 'bước 3');
    fill('#xf-pw', '12345678'); fill('#xf-pw2', '12345678'); submit('#xf-form');
    await until(() => !need('#xf-err').hidden, 5000, 'lỗi mật khẩu yếu');
    ok(need('#xf-err').textContent.includes('phổ biến'), 'Mật khẩu phổ biến bị từ chối');
    fill('#xf-pw', 'Ktx@NgheAn2026'); fill('#xf-pw2', 'Ktx@NgheAn2026x'); submit('#xf-form');
    ok(need('#xf-err').textContent.includes('không khớp'), 'Hai mật khẩu không khớp bị báo lỗi');
    fill('#xf-pw2', 'Ktx@NgheAn2026'); submit('#xf-form');
    await until(() => w.App.route === 'sv-tong-quan', 8000, 'vào cổng sinh viên');
    eq(db().session.id, 'SV260402', 'Đăng nhập vào đúng tài khoản SV260402');
    const s = w.KTX.student('SV260402');
    eq(s.name, 'Trần Đức Mạnh', 'Họ tên lấy từ danh sách của trường, không do người dùng nhập');
    eq(s.verify.account.status, 'linked', 'Tài khoản ở trạng thái đã liên kết kênh chính thức');
    ok(!JSON.stringify(localStorage).includes('Ktx@NgheAn2026'), 'Mật khẩu không nằm trong bộ nhớ trình duyệt dạng đọc được');
    w.App.logout();
    ok(await login('student', 'SV260402', 'Ktx@NgheAn2026'), 'Đăng nhập lại bằng mật khẩu vừa đặt');
  });

  sc('Kẻ gian nhập mã SV của người khác: mã chỉ tới hộp thư của chủ thật', async () => {
    await fresh('dang-ky');
    fill('#xf-in', 'SV260406'); submit('#xf-form');
    await until(() => $('#xf-code'));
    const realMsg = need('.xm-info').textContent;
    const to = db().mailbox.map((m) => m.to);
    ok(to.length === 1 && to[0] === officialMail('SV260406'), 'Chỉ đúng một thư, gửi tới email trường của chủ tài khoản');
    // mã SV bịa: giao diện phản hồi y hệt nhưng không có thư nào
    w.App.st.act = null; go('dang-ky'); fill('#xf-in', 'SV269999'); submit('#xf-form');
    await until(() => $('#xf-code'));
    eq(need('.xm-info').textContent, realMsg, 'Mã SV không tồn tại nhận cùng thông báo (không dò được ai có thật)');
    eq(db().mailbox.length, 1, 'Mã SV không tồn tại không phát sinh thư');
    // đoán mã 5 lần: mã bị hủy, ghi vào hàng đợi cần xác minh
    w.App.st.act = { step: 2, input: 'SV260406', msg: realMsg, ticket: null, cd: 0 }; go('dang-ky');
    const code = lastCode(officialMail('SV260406'));
    for (let i = 0; i < 5; i++) { fill('#xf-code', String((+code + 1 + i) % 1000000).padStart(6, '0')); submit('#xf-form'); }
    fill('#xf-code', code); submit('#xf-form');
    ok(!$('#xf-pw'), 'Sau 5 lần sai, nhập đúng mã cũng không qua được');
    ok(w.App.XM.queue().some((x) => x.kind === 'code' && x.sid === 'SV260406'), 'Ban quản lý thấy cảnh báo “mã bị hủy do nhập sai nhiều lần”');
  });

  sc('Sinh viên thôi học không nhận được mã; hồ sơ chỉ có SĐT nhận SMS', async () => {
    await fresh('dang-ky');
    fill('#xf-in', 'SV260403'); submit('#xf-form'); await until(() => $('#xf-code'));
    const m = db().mailbox[0];
    ok(m && m.purpose === 'notice' && !m.code, 'SV260403 (thôi học) chỉ nhận thư báo, không có mã');
    w.App.st.act = null; go('dang-ky'); fill('#xf-in', 'SV260404'); submit('#xf-form'); await until(() => $('#xf-code'));
    const sms = db().mailbox[0];
    ok(sms.channel === 'sms' && sms.to === '0987260404' && /^\d{6}$/.test(sms.code), 'SV260404 nhận mã qua SMS tới số trong hồ sơ');
  });

  sc('Đăng nhập sai 5 lần bị khóa 15 phút, kể cả khi nhập đúng sau đó', async () => {
    await fresh('dang-nhap');
    for (let i = 0; i < 5; i++) ok(!(await login('student', 'SV260002', 'sai-mat-khau-' + i)), 'Lần sai thứ ' + (i + 1) + ' bị từ chối');
    ok(!(await login('student', 'SV260002', '12345678')), 'Mật khẩu đúng cũng bị chặn khi đang khóa');
    ok(need('#lg-err').textContent.includes('tạm khóa'), 'Thông báo tài khoản tạm khóa');
    ok(await login('student', 'SV260001', '12345678'), 'Tài khoản khác không bị ảnh hưởng');
    eq(await login('student', 'SV269999', 'x').then(() => need('#lg-err').textContent), 'Mã sinh viên/email hoặc mật khẩu không đúng.', 'Tài khoản không tồn tại nhận cùng thông báo lỗi');
  });

  sc('Quên mật khẩu: mã không hiện trên màn hình, chỉ tới kênh của trường', async () => {
    await fresh('quen-mat-khau');
    fill('#xf-in', 'tuananh@example.com'); submit('#xf-form'); await until(() => $('#xf-code'));
    const m = db().mailbox[0];
    eq(m.to, officialMail('SV260001'), 'Nhập email cá nhân nhưng mã vẫn gửi tới email trường');
    ok(!text().includes(m.code), 'Mã không hiển thị trên trang');
    fill('#xf-code', m.code); submit('#xf-form'); await until(() => $('#xf-pw'));
    fill('#xf-pw', 'MoiHoan@Toan26'); fill('#xf-pw2', 'MoiHoan@Toan26'); submit('#xf-form');
    await until(() => w.App.route === 'dang-nhap', 8000, 'quay về đăng nhập');
    ok(!(await login('student', 'SV260001', '12345678')), 'Mật khẩu cũ không còn dùng được');
    ok(await login('student', 'SV260001', 'MoiHoan@Toan26'), 'Mật khẩu mới đăng nhập được');
  });

  sc('Sinh viên bảo lưu và tài khoản cũ chưa liên kết bị chặn ở bước đăng ký lưu trú', async () => {
    await fresh('dang-nhap');
    ok(await login('student', 'SV260023', '12345678'), 'SV260023 (bảo lưu) đăng nhập được');
    go('sv-dang-ky-luu-tru');
    ok(!!$('.xm-gate') && !$('#r-send') && !$('#rg2'), 'Trang đăng ký lưu trú hiện thông báo chặn, không có form gửi');
    ok(text().includes('Bảo lưu'), 'Nêu rõ lý do: tư cách sinh viên Bảo lưu');
    w.App.logout();
    ok(await login('student', 'SV260045', '12345678'), 'SV260045 (tài khoản cũ) đăng nhập được');
    go('sv-dang-ky-luu-tru');
    ok(!!$('[data-xm-relink]'), 'Có nút “Kích hoạt lại qua email trường”');
    ok(text().includes('không có trong danh sách chuẩn'), 'Nêu lý do không có trong danh sách của trường');
    w.App.logout();
    ok(await login('student', 'SV260012', '12345678'), 'SV260012 (đủ căn cứ) đăng nhập được');
    go('sv-dang-ky-luu-tru');
    ok(!$('.xm-gate') && !!$('#rg2'), 'Sinh viên đủ căn cứ thấy form đăng ký bình thường');
  });

  sc('Phiên giả hoặc phiên cũ bị đăng xuất', async () => {
    await fresh('dang-nhap');
    ok(await login('student', 'SV260001', '12345678'), 'Đăng nhập SV260001');
    db().session = { role: 'student', id: 'SV269999' }; go('sv-tong-quan');
    eq(w.App.route, 'dang-nhap', 'Phiên với mã SV không tồn tại bị đăng xuất');
    eq(db().session, null, 'Phiên bị xóa');
    db().session = { role: 'student', id: 'SV260401' }; go('sv-tong-quan');
    eq(w.App.route, 'dang-nhap', 'Phiên của mã SV chưa kích hoạt bị đăng xuất');
    ok(await login('student', 'SV260001', '12345678'), 'Đăng nhập lại');
    const stale = Object.assign({}, db().session);
    w.App.st.account = { tab: 'security' }; go('sv-tai-khoan');
    fill('#pw-o', '12345678'); fill('#pw-n', 'DoiMatKhau@26'); fill('#pw-n2', 'DoiMatKhau@26'); submit('#pw-f');
    await until(() => w.KTX.student('SV260001').authVer === 2, 8000, 'đổi mật khẩu');
    go('sv-tong-quan');
    eq(w.App.route, 'sv-tong-quan', 'Đổi mật khẩu xong phiên hiện tại vẫn dùng được');
    db().session = stale; go('sv-tong-quan');
    eq(w.App.route, 'dang-nhap', 'Phiên cũ (trước khi đổi mật khẩu) bị đăng xuất');
  });

  sc('Trang tài khoản: không tự sửa họ tên, khoa, lớp', async () => {
    await fresh('dang-nhap');
    await login('student', 'SV260001', '12345678');
    w.App.st.account = { tab: 'profile' }; go('sv-tai-khoan');
    ok(need('#ac-name').readOnly && need('#ac-fac').readOnly && need('#ac-cls').readOnly, 'Họ tên, khoa, lớp chỉ đọc');
    const before = w.KTX.student('SV260001').name;
    need('#ac-name').value = 'Tên Giả Mạo'; fill('#ac-en', 'Nguyễn Văn Bình'); fill('#ac-er', 'Bố'); fill('#ac-ep', '0912345678'); submit('#ac-f');
    eq(w.KTX.student('SV260001').name, before, 'Sửa ô họ tên bằng công cụ trình duyệt cũng không đổi được họ tên');
  });

  sc('Ban quản lý: không duyệt được hồ sơ chưa đủ căn cứ', async () => {
    await fresh('dang-nhap');
    ok(await asAdmin(), 'Đăng nhập quản trị bằng mật khẩu đã băm');
    w.App.st.apps = { tab: 'cho-duyet', q: '', khu: '', type: '', sel: 'HS2026-0031' }; go('ql-ho-so');
    ok(!!$('.xm-panel'), 'Trang duyệt hồ sơ có bảng “Kết quả xác minh”');
    click('#ap-ok');
    ok(inModal('h3').textContent.includes('Chưa thể duyệt'), 'Bấm Duyệt hiện hộp thoại chặn');
    eq(db().applications.find((a) => a.id === 'HS2026-0031').status, 'cho-duyet', 'Hồ sơ vẫn ở trạng thái chờ duyệt');
    const s = w.KTX.student('SV260023');
    eq(w.App.assignBed(s, 'A304', 1), false, 'Phân giường thủ công cho sinh viên chưa đủ căn cứ cũng bị chặn');
    eq(s.room, null, 'Sinh viên không được xếp giường');
  });

  sc('Ban quản lý: duyệt → giữ chỗ → bắt buộc đối chiếu CCCD → bàn giao', async () => {
    await fresh('dang-nhap');
    await asAdmin();
    w.App.st.apps = { tab: 'cho-duyet', q: '', khu: '', type: '', sel: 'HS2026-0028' }; go('ql-ho-so');
    click('#ap-ok'); inModal('[data-ok]').click();
    const s = w.KTX.student('SV260012');
    ok(s.room === 'B204' && s.verify.identity.status === 'pending', 'Duyệt xong: giữ giường B204, trạng thái chờ đối chiếu nhận phòng');
    ok(db().notifications.some((n) => n.to === 'SV260012' && n.title.includes('Mang CCCD')), 'Sinh viên nhận thông báo mang CCCD đến nhận phòng');
    const c = db().contracts.find((x) => x.student === 'SV260012' && x.status !== 'ket-thuc');
    eq(c.status, 'cho-ban-giao', 'Hợp đồng ở trạng thái chờ bàn giao');
    w.App.st.contracts = { tab: 'cho-ban-giao', q: '', term: '', sel: c.id, pg: 1 }; go('ql-hop-dong');
    click('#ct-hand');
    ok(inModal('h3').textContent.includes('Đối chiếu nhận phòng'), 'Lập biên bản bàn giao bị chuyển sang đối chiếu CCCD trước');
    inModal('[data-chip="other"]').click(); inModal('#ck-face').checked = true; inModal('[data-ok]').click();
    ok(inModal('#ck-res').textContent.includes('Số CCCD không khớp'), 'CCCD của người khác bị từ chối');
    eq(c.status, 'cho-ban-giao', 'Hợp đồng chưa được kích hoạt');
    inModal('[data-chip="self"]').click(); inModal('#ck-face').checked = false; inModal('[data-ok]').click();
    ok(inModal('#ck-res').textContent.includes('khuôn mặt'), 'Chưa so khuôn mặt thì chưa xác nhận');
    inModal('#ck-face').checked = true; inModal('[data-ok]').click();
    ok(inModal('h3').textContent.includes('Biên bản bàn giao'), 'Đối chiếu khớp thì mới mở biên bản bàn giao');
    inModal('[data-ok]').click();
    eq(c.status, 'hieu-luc', 'Bàn giao xong, hợp đồng có hiệu lực');
    eq(s.verify.identity.status, 'verified', 'Sinh viên ở trạng thái đã đối chiếu đúng người');
    ok(!JSON.stringify(localStorage).includes(w.XMCore.demoIdentity('SV260012').cccd), 'Số CCCD đầy đủ không bị lưu lại');
  });

  sc('Quầy đối chiếu: quá hạn nhận phòng thì hủy giữ chỗ, giải phóng giường', async () => {
    await fresh('dang-nhap');
    await asAdmin();
    const s = w.KTX.student('SV260014');
    s.verify.identity.deadline = '2026-01-01';
    w.App.st.xm = { tab: 'checkin', q: '', rq: '', grp: '', ck: '' }; go('ql-xac-minh');
    ok(text().includes('Quá hạn'), 'Danh sách hiển thị “Quá hạn”');
    const room = s.room, bed = s.bed;
    click('[data-cancel="SV260014"]'); inModal('[data-ok]').click();
    ok(s.room === null && s.status === 'da-tra', 'Giữ chỗ bị hủy, sinh viên không còn giường');
    ok(w.KTX.bedMap(room).find((b) => b.bed === bed).free, 'Giường ' + room + '-' + bed + ' được giải phóng');
    ok(db().notifications.some((n) => n.to === 'SV260014' && n.title.includes('hủy')), 'Sinh viên nhận thông báo hủy giữ chỗ');
  });

  sc('Nhập danh sách chuẩn: tệp lỗi bị chặn, thay đổi quan trọng cần ghi căn cứ', async () => {
    await fresh('dang-nhap');
    await asAdmin();
    w.App.st.xm = { tab: 'roster', q: '', rq: '', grp: '', ck: '' }; go('ql-xac-minh');
    const upload = async (name, csv) => {
      const dt = new w.DataTransfer(); dt.items.add(new w.File([csv], name, { type: 'text/csv' }));
      const inp = need('#xr-file'); inp.files = dt.files; inp.dispatchEvent(new w.Event('change'));
      await until(() => lastModal() && lastModal().querySelector('.xm-chips'), 4000, 'hộp thoại kiểm tra tệp');
    };
    await upload('loi.csv', 'ma_sv,ho_ten,ngay_sinh\nSV26050,Sai Mã,01/01/2008\nSV260900,Ngày Sai,31/02/2008');
    ok(!lastModal().querySelector('[data-ok]'), 'Tệp có lỗi: không có nút nhập');
    ok(lastModal().textContent.includes('Dòng 2') && lastModal().textContent.includes('Dòng 3'), 'Báo đúng dòng lỗi');
    lastModal().querySelector('[data-x]').click();
    await upload('ok.csv', 'ma_sv,ho_ten,ngay_sinh,email,tinh_trang\nSV260023,Lê Phương,05/05/2008,sv260023@st.dhna.edu.vn,Đang học\nSV260950,Đinh Thị Mới,01/02/2008,sv260950@st.dhna.edu.vn,Đang học');
    inModal('[data-ok]').click();
    ok(lastToast().includes('căn cứ'), 'Có thay đổi quan trọng mà chưa ghi căn cứ thì không cho nhập');
    inModal('#xr-note').value = 'Quyết định 45/QĐ-ĐHNA cho phép trở lại học';
    inModal('[data-ok]').click();
    ok(lastToast().includes('DS-0002'), 'Nhập thành công đợt DS-0002');
    ok(w.App.XM.canApply('SV260023').ok, 'SV260023 đủ căn cứ sau khi trường cập nhật tình trạng');
    ok(!!w.App.XM.rosterOf('SV260950'), 'Sinh viên mới có trong danh sách chuẩn, chờ tự kích hoạt');
    eq(w.KTX.student('SV260950') || null, null, 'Không tự tạo tài khoản cho sinh viên mới (phải tự kích hoạt)');
  });

  sc('Cán bộ không tạo tài khoản kèm mật khẩu mặc định, không đặt mật khẩu hộ', async () => {
    await fresh('dang-nhap');
    await asAdmin();
    go('ql-sinh-vien');
    click('#sv-add');
    ok(!lastModal().querySelector('#e-id') && lastModal().textContent.includes('danh sách sinh viên do Phòng Đào tạo'), '“Thêm sinh viên” hướng dẫn nhập danh sách chuẩn thay vì tạo tài khoản');
    lastModal().querySelector('[data-x]').click();
    w.App.st.students = { q: 'SV260002', khu: '', status: '', sel: 'SV260002', page: 1, checked: [], open: true }; go('ql-sinh-vien');
    click('[data-more="SV260002"]'); inModal('[data-a="reset"]').click();
    ok(lastToast().includes('Đã gửi mã đặt lại'), 'Đặt lại mật khẩu = gửi mã tới kênh của trường');
    eq(db().mailbox[0].to, officialMail('SV260002'), 'Mã đi tới email trường của sinh viên');
    ok(!(await login('student', 'SV260002', 'anything')) && true, 'Không có mật khẩu mặc định nào được đặt');
  });

  sc('Đổi mật khẩu quản trị dùng băm; mật khẩu cũ hết hiệu lực', async () => {
    await fresh('dang-nhap');
    await asAdmin();
    w.App.st.settings = { tab: 'security', role: 'manager', scope: 'Tất cả tầng', draft: JSON.parse(JSON.stringify(db().roles)) }; go('ql-cai-dat');
    fill('#s-old', 'admin123'); fill('#s-new', 'QuanTri@KTX2026'); submit('#sec-f');
    await until(() => lastToast().includes('Đã đổi mật khẩu quản trị'), 8000, 'đổi mật khẩu quản trị');
    eq(db().adminPw, undefined, 'Không còn lưu mật khẩu quản trị dạng rõ');
    w.App.logout();
    ok(!(await asAdmin()), 'admin123 không còn đăng nhập được');
    ok(await login('admin', 'admin', 'QuanTri@KTX2026'), 'Mật khẩu mới đăng nhập được');
  });

  sc('Tra cứu hồ sơ công khai: sai 5 lần thì khóa', async () => {
    await fresh('tra-cuu');
    for (let i = 0; i < 5; i++) { fill('#tc-id', 'SV260012'); fill('#tc-ph', String(1000 + i)); submit('#tc-f'); }
    fill('#tc-id', 'SV260012'); fill('#tc-ph', '0034'); submit('#tc-f');
    ok(need('#tc-err').textContent.includes('quá nhiều lần'), 'Sau 5 lần sai, nhập đúng cũng bị chặn tạm thời');
    ok(!$('.tc-res'), 'Không hiện kết quả');
  });

  sc('Danh sách màn hình không còn tự đăng nhập quản trị', async () => {
    await fresh('so-do');
    const btn = $$('[data-scr]').find((b) => +b.dataset.scr === 21);
    btn.click();
    eq(w.App.route, 'dang-nhap', 'Bấm màn hình quản lý phải đăng nhập');
    eq(db().session, null, 'Không có phiên nào được tạo tự động');
  });

  sc('Chuyển dữ liệu phiên bản cũ: mật khẩu rõ được băm, đăng nhập vẫn được', async () => {
    await fresh('trang-chu');
    const old = JSON.parse(JSON.stringify(db()));
    ['roster', 'xmTokens', 'xmRate', 'mailbox', 'xmLog', 'adminAuth'].forEach((k) => delete old[k]);
    old.students.forEach((s) => { delete s.auth; delete s.verify; delete s.authVer; s.password = '12345678'; });
    old.students.find((s) => s.id === 'SV260003').password = 'MatKhauCu@2025';
    old.adminPw = 'QuanTriCu@2025';
    old.session = null;
    await load('trang-chu', '', () => { clearStore(); localStorage.setItem('ktx-dhna-v3', JSON.stringify(old)); });
    await until(() => !db().students.some((s) => s.password != null) && !db().adminPw, 8000, 'chuyển đổi mật khẩu cũ');
    ok(!localStorage.getItem('ktx-dhna-v3').includes('MatKhauCu@2025'), 'Không còn mật khẩu rõ trong bộ nhớ');
    ok(await login('student', 'SV260003', 'MatKhauCu@2025'), 'Sinh viên đăng nhập bằng mật khẩu cũ');
    w.App.logout();
    ok(await login('admin', 'admin', 'QuanTriCu@2025'), 'Quản trị đăng nhập bằng mật khẩu cũ');
    ok(Object.keys(w.App.XM.ensureState().roster.records).length > 300, 'Danh sách chuẩn được khởi tạo');
  });

  sc('Mọi trang hiển thị không lỗi với mọi vai trò (sáng và tối)', async () => {
    await fresh('trang-chu');
    const keys = Object.keys(w.App.pages).filter((k) => !['phong-detail', 'sv-thanh-toan', 'sv-yeu-cau', 'ql-phan-giuong'].includes(k)).concat(['phong-A302', 'sv-thanh-toan-HĐ1026-001', 'ql-phan-giuong-B204', 'khong-co']);
    const roles = [null, ['student', 'SV260001'], ['student', 'SV260023'], ['student', 'SV260045'], ['admin']];
    let n = 0; const errs = [];
    for (const theme of ['light', 'dark']) {
      w.document.documentElement.dataset.theme = theme;
      for (const r of roles) for (const k of keys) {
        db().session = r ? (r[0] === 'admin' ? { role: 'admin', authVer: db().adminAuth.ver } : { role: 'student', id: r[1], authVer: w.KTX.student(r[1]).authVer }) : null;
        try { go(k); n++; } catch (e) { errs.push(theme + ' ' + (r ? r.join(':') : 'khách') + ' ' + k + ': ' + e.message); }
      }
      for (const tab of ['queue', 'checkin', 'roster', 'log']) { db().session = { role: 'admin', authVer: db().adminAuth.ver }; w.App.st.xm = { tab, q: '', rq: 'a', grp: '', ck: 'SV26' }; try { go('ql-xac-minh'); n++; } catch (e) { errs.push('ql-xac-minh ' + tab + ': ' + e.message); } }
    }
    w.document.documentElement.dataset.theme = 'light';
    eq(errs.join(' | '), '', 'Hiển thị ' + n + ' lượt trang không có lỗi');
    eq(w.__errors.join(' | '), '', 'Không có lỗi JavaScript nào trên trang');
  });

  // ================================================================ chạy
  async function run() {
    logEl.innerHTML = ''; let pass = 0, fail = 0;
    const t0 = Date.now();
    for (const s of scenarios) {
      const box = document.createElement('div'); box.className = 'sc';
      box.innerHTML = '<b class="run">… ' + s.name + '</b>'; logEl.appendChild(box);
      current = { checks: [] };
      try {
        await s.fn();
        if (w && w.__errors && w.__errors.length) throw new Error('Lỗi JavaScript trên trang: ' + w.__errors.join(' | '));
        pass++; box.innerHTML = '<b class="ok">✔ ' + s.name + '</b><ul>' + current.checks.map((c) => '<li>' + c + '</li>').join('') + '</ul>';
      } catch (e) {
        fail++; box.innerHTML = '<b class="bad">✘ ' + s.name + '</b><ul>' + current.checks.map((c) => '<li class="ok">' + c + '</li>').join('') + '<li class="bad">' + String(e.message).replace(/</g, '&lt;') + '</li></ul>';
      }
      sumEl.textContent = pass + ' đạt · ' + fail + ' lỗi / ' + scenarios.length + ' kịch bản';
    }
    sumEl.textContent = (fail ? '✘ ' : '✔ ') + pass + ' đạt · ' + fail + ' lỗi / ' + scenarios.length + ' kịch bản · ' + Math.round((Date.now() - t0) / 1000) + ' giây';
    window.__e2e = { pass, fail, total: scenarios.length, details: [...logEl.querySelectorAll('.sc')].map((x) => x.innerText) };
    clearStore();
  }
  document.getElementById('again').onclick = run;
  run();
})();
