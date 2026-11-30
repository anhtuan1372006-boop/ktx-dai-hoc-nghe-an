/* v15 – Lõi xác minh sinh viên (không phụ thuộc giao diện, kiểm thử được bằng Node).

   Nguyên tắc:
   1. Người dùng không tự khai danh tính. Danh tính đến từ "danh sách chuẩn" do nhà trường cung cấp.
   2. Tài khoản chỉ được kích hoạt bằng mã gửi tới kênh liên hệ có sẵn trong danh sách chuẩn
      (email trường hoặc số điện thoại trong hồ sơ), không gửi tới kênh người đăng ký tự nhập.
   3. Đăng ký phòng trực tuyến chỉ là giữ chỗ. Quyền cư trú chỉ kích hoạt khi cán bộ đối chiếu
      CCCD gắn chip với người thật tại quầy nhận phòng.
   4. Mọi thao tác xác minh được ghi nhật ký; mã xác nhận, mật khẩu và số CCCD không bao giờ
      được lưu dạng đọc được (chỉ lưu giá trị băm).

   Bản chạy trên GitHub Pages lưu dữ liệu trong trình duyệt, nên các quy tắc ở đây mô phỏng đúng
   logic mà máy chủ phải thực hiện. Khi có máy chủ, chuyển nguyên các hàm này sang phía máy chủ. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.XMCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  // ------------------------------------------------------------------ SHA-256 (đồng bộ, thuần JS)
  const KS = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const W = new Uint32Array(64);
  const ror = (x, n) => (x >>> n) | (x << (32 - n));
  // nén một khối 64 byte (bytes[off..off+63]) vào trạng thái h (mảng 8 số 32 bit)
  function compress(h, bytes, off) {
    for (let t = 0; t < 16; t++) { const i = off + t * 4; W[t] = (bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]; }
    for (let t = 16; t < 64; t++) {
      const x = W[t - 15], y = W[t - 2];
      W[t] = (W[t - 16] + (ror(x, 7) ^ ror(x, 18) ^ (x >>> 3)) + W[t - 7] + (ror(y, 17) ^ ror(y, 19) ^ (y >>> 10))) | 0;
    }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
    for (let t = 0; t < 64; t++) {
      const t1 = (k + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + KS[t] + W[t]) | 0;
      const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + k) | 0;
  }
  // băm toàn bộ dữ liệu, có thể bắt đầu từ một trạng thái đã nén sẵn prefixLen byte (dùng cho HMAC)
  function sha256Bytes(bytes, state, prefixLen) {
    const h = state ? state.slice() : H0.slice();
    const len = bytes.length, total = len + (prefixLen || 0);
    const n = ((len + 9 + 63) >> 6) << 6;
    const m = new Uint8Array(n); m.set(bytes); m[len] = 0x80;
    const bits = total * 8, hi = Math.floor(bits / 4294967296), lo = bits >>> 0;
    m[n - 8] = hi >>> 24; m[n - 7] = (hi >>> 16) & 255; m[n - 6] = (hi >>> 8) & 255; m[n - 5] = hi & 255;
    m[n - 4] = lo >>> 24; m[n - 3] = (lo >>> 16) & 255; m[n - 2] = (lo >>> 8) & 255; m[n - 1] = lo & 255;
    for (let off = 0; off < n; off += 64) compress(h, m, off);
    const out = new Uint8Array(32);
    for (let i = 0; i < 8; i++) { out[i * 4] = h[i] >>> 24; out[i * 4 + 1] = (h[i] >>> 16) & 255; out[i * 4 + 2] = (h[i] >>> 8) & 255; out[i * 4 + 3] = h[i] & 255; }
    return out;
  }
  const utf8 = (s) => new TextEncoder().encode(String(s));
  const toHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  const fromHex = (s) => { const out = new Uint8Array(s.length / 2); for (let i = 0; i < out.length; i++) out[i] = parseInt(s.substr(i * 2, 2), 16); return out; };
  const sha256Hex = (s) => toHex(sha256Bytes(utf8(s)));

  // PBKDF2-HMAC-SHA256 thuần JS: chỉ dùng khi trình duyệt không có crypto.subtle (trang mở qua http
  // không phải localhost). Trạng thái ipad/opad được nén trước nên mỗi vòng lặp chỉ tốn 2 lần nén.
  function pbkdf2Fallback(pwBytes, salt, iter, dkLen) {
    let key = pwBytes;
    if (key.length > 64) key = sha256Bytes(key);
    const ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (let i = 0; i < 64; i++) { const k = key[i] || 0; ipad[i] = k ^ 0x36; opad[i] = k ^ 0x5c; }
    const ist = H0.slice(); compress(ist, ipad, 0);
    const ost = H0.slice(); compress(ost, opad, 0);
    const hmac = (msg) => sha256Bytes(sha256Bytes(msg, ist, 64), ost, 64);
    const blocks = Math.ceil(dkLen / 32), out = new Uint8Array(blocks * 32);
    for (let bi = 1; bi <= blocks; bi++) {
      const s1 = new Uint8Array(salt.length + 4); s1.set(salt); s1[salt.length] = bi >>> 24; s1[salt.length + 1] = (bi >>> 16) & 255; s1[salt.length + 2] = (bi >>> 8) & 255; s1[salt.length + 3] = bi & 255;
      let u = hmac(s1); const t = u.slice();
      for (let i = 1; i < iter; i++) { u = hmac(u); for (let j = 0; j < 32; j++) t[j] ^= u[j]; }
      out.set(t, (bi - 1) * 32);
    }
    return out.slice(0, dkLen);
  }
  async function pbkdf2Hex(password, saltHex, iter, cryptoImpl) {
    const c = cryptoImpl || (typeof crypto !== 'undefined' ? crypto : null);
    const pw = utf8(password), salt = fromHex(saltHex);
    if (c && c.subtle && typeof c.subtle.importKey === 'function') {
      try {
        const key = await c.subtle.importKey('raw', pw, 'PBKDF2', false, ['deriveBits']);
        const bits = await c.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
        return toHex(new Uint8Array(bits));
      } catch (e) { /* rơi xuống bản thuần JS */ }
    }
    return toHex(pbkdf2Fallback(pw, salt, iter, 32));
  }
  // so sánh hai chuỗi có độ dài cố định mà không dừng sớm (tránh đo thời gian để đoán)
  function ctEq(a, b) {
    a = String(a == null ? '' : a); b = String(b == null ? '' : b);
    let r = a.length ^ b.length;
    for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return r === 0;
  }

  // ------------------------------------------------------------------ chuẩn hóa dữ liệu
  const ID_RE = /^SV\d{6}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^0\d{9}$/;
  const normId = (s) => String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase();
  const normPhone = (s) => String(s == null ? '' : s).replace(/[\s.\-()]/g, '');
  const normName = (s) => String(s == null ? '' : s).normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
  const stripAccents = (s) => normName(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const pad2 = (n) => String(n).padStart(2, '0');
  const isoDate = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  const dmyTime = (ms) => { const d = new Date(ms); return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const dmy = (iso) => (iso ? String(iso).split('-').reverse().join('/') : '');
  const addDaysIso = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoDate(d.getTime()); };
  // nhận dd/mm/yyyy, d/m/yyyy, yyyy-mm-dd; trả về yyyy-mm-dd hoặc '' nếu không phải ngày có thật
  function parseDate(s) {
    s = String(s == null ? '' : s).trim();
    let y, m, d;
    let x = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (x) { y = +x[1]; m = +x[2]; d = +x[3]; } else if ((x = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) { d = +x[1]; m = +x[2]; y = +x[3]; } else return '';
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return '';
    return y + '-' + pad2(m) + '-' + pad2(d);
  }
  const maskEmail = (e) => { const [u, dom] = String(e).split('@'); if (!dom) return '***'; return (u.length <= 2 ? u[0] + '*' : u[0] + '*'.repeat(Math.min(6, u.length - 2)) + u.slice(-1)) + '@' + dom; };
  const maskPhone = (p) => { p = normPhone(p); return p.length >= 7 ? p.slice(0, 3) + '****' + p.slice(-3) : '***'; };
  const cccdHash = (cccd) => sha256Hex('cccd|' + String(cccd).replace(/\D/g, ''));

  const STUDY = { 'dang-hoc': 'Đang học', 'bao-luu': 'Bảo lưu', 'thoi-hoc': 'Thôi học', 'tot-nghiep': 'Đã tốt nghiệp' };
  function parseStudy(v) {
    const k = stripAccents(v).replace(/[^a-z]/g, '');
    if (!k) return '';
    if (['danghoc', 'hoc', 'conhoc'].includes(k)) return 'dang-hoc';
    if (['baoluu', 'tamngung', 'tamdunghoc'].includes(k)) return 'bao-luu';
    if (['thoihoc', 'buocthoihoc', 'nghihoc', 'thoi'].includes(k)) return 'thoi-hoc';
    if (['totnghiep', 'datotnghiep'].includes(k)) return 'tot-nghiep';
    return null;
  }

  // ------------------------------------------------------------------ CSV
  function parseCsv(text) {
    text = String(text == null ? '' : text).replace(/^﻿/, '');
    const first = (text.split(/\r?\n/).find((l) => l.trim()) || '');
    const count = (ch) => { let n = 0, q = false; for (const c of first) { if (c === '"') q = !q; else if (c === ch && !q) n++; } return n; };
    const delim = [',', ';', '\t'].map((c) => [c, count(c)]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cell = '', q = false, line = 1, rowLine = 1;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else { if (c === '\n') line++; cell += c; }
      } else if (c === '"' && cell === '') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some((x) => x.trim() !== '')) rows.push({ line: rowLine, cells: row });
        row = []; line++; rowLine = line;
      } else cell += c;
    }
    row.push(cell);
    if (row.some((x) => x.trim() !== '')) rows.push({ line: rowLine, cells: row });
    return { delim, rows };
  }
  const COLS = ['id', 'name', 'dob', 'email', 'phone', 'faculty', 'cls', 'course', 'study', 'cccd'];
  const HEAD = {
    id: ['masv', 'mssv', 'masinhvien', 'ma', 'studentid'], name: ['hoten', 'hovaten', 'ten', 'name'], dob: ['ngaysinh', 'dob', 'sinhngay'],
    email: ['email', 'emailtruong', 'thudientu'], phone: ['sdt', 'sodienthoai', 'dienthoai', 'phone'], faculty: ['khoa', 'khoavien'],
    cls: ['lop', 'class'], course: ['khoahoc', 'nienkhoa'], study: ['tinhtrang', 'trangthai', 'tinhtranghoc', 'tinhtranghoctap'], cccd: ['cccd', 'socccd', 'socancuoc', 'cancuoc', 'socancuoccongdan'],
  };
  const LABEL = { id: 'Mã SV', name: 'Họ và tên', dob: 'Ngày sinh', email: 'Email trường', phone: 'Số điện thoại', faculty: 'Khoa', cls: 'Lớp', course: 'Khóa học', study: 'Tình trạng học', cccd: 'Số CCCD' };

  // ------------------------------------------------------------------ dữ liệu mẫu
  const NAMED_SEED = ['SV260001', 'SV260002', 'SV260003', 'SV260004', 'SV260010', 'SV260011', 'SV260014', 'SV260012', 'SV260018', 'SV260021', 'SV260033', 'SV260023', 'SV260031', 'SV260045'];
  // [mã SV, họ tên, giới tính, khoa, lớp, tình trạng, có email trường, có SĐT]
  const FRESH = [
    ['SV260401', 'Nguyễn Thị Thu Hà', 'nu', 'Kinh tế', 'KT K26A', 'dang-hoc', 1, 1],
    ['SV260402', 'Trần Đức Mạnh', 'nam', 'Công nghệ thông tin', 'CNTT K26B', 'dang-hoc', 1, 1],
    ['SV260403', 'Lê Văn Tùng', 'nam', 'Sư phạm', 'SP K26A', 'thoi-hoc', 1, 1],
    ['SV260404', 'Phạm Ngọc Ánh', 'nu', 'Ngoại ngữ', 'NN K26A', 'dang-hoc', 0, 1],
    ['SV260405', 'Hồ Minh Quân', 'nam', 'Kinh tế', 'KT K26B', 'dang-hoc', 0, 0],
    ['SV260406', 'Đặng Thùy Linh', 'nu', 'Kế toán – Tài chính', 'KTTC K26A', 'dang-hoc', 1, 1],
    ['SV260407', 'Võ Quang Khải', 'nam', 'Công nghệ thông tin', 'CNTT K26A', 'dang-hoc', 1, 1],
    ['SV260408', 'Bùi Thị Mai', 'nu', 'Du lịch – Khách sạn', 'DL K26A', 'bao-luu', 1, 1],
  ];
  // danh tính mô phỏng trong chip CCCD (xác định từ mã SV để bản demo luôn cho cùng kết quả)
  function demoIdentity(id, gender) {
    const h = sha256Hex('ktx-demo-id|' + id);
    const num = (i, len) => parseInt(h.slice(i, i + len), 16);
    const m = /^SV(\d{2})/.exec(String(id)); const yy = m ? +m[1] : 26;
    const year = 2000 + yy - 18, month = 1 + (num(0, 4) % 12), day = 1 + (num(4, 4) % 28);
    const female = gender ? gender === 'nu' : num(8, 2) % 2 === 1;
    const cccd = '040' + ((year >= 2000 ? 2 : 0) + (female ? 1 : 0)) + pad2(year % 100) + String(num(10, 8) % 1000000).padStart(6, '0');
    return { cccd, dob: year + '-' + pad2(month) + '-' + pad2(day), female };
  }

  const DEFAULTS = {
    codeTtlMs: 10 * 60e3, ticketTtlMs: 15 * 60e3, maxCodeAttempts: 5, resendCooldownMs: 60e3, maxSendsPerHour: 5,
    maxDeviceRequestsPerHour: 20, maxDeviceVerifyPer15m: 30, lockMs: 15 * 60e3, pbkdf2Iter: 120000, checkinDays: 7,
    checkinMaxFails: 3, lookupMaxFails: 5, lookupWindowMs: 15 * 60e3, logMax: 3000, mailMax: 400,
  };
  // băm sẵn của mật khẩu dùng thử (12345678 cho sinh viên mẫu, admin123 cho quản trị) để không lưu mật khẩu rõ
  const DEMO_AUTH = { v: 1, algo: 'PBKDF2-SHA256', iter: 120000, salt: '6b74782d64656d6f2d73762d32303236', hash: 'f1e25e5454b6eb51e8f1430c3df330669c9d6979dae3ef8b0f354ec51e21f2da', demo: true };
  const ADMIN_DEMO_AUTH = { v: 1, algo: 'PBKDF2-SHA256', iter: 120000, salt: '6b74782d64656d6f2d61646d696e2d31', hash: 'cad56fbf4607576297d93e8673588774341b7c54abb83511f5cf8d612b9db5fc', demo: true, ver: 1 };
  const DUMMY_SALT = '00112233445566778899aabbccddeeff';
  const COMMON_PW = ['12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', '12341234', '11223344', 'password', 'password1', 'matkhau', 'matkhau1', 'matkhau123', 'abc12345', 'abcd1234', 'qwerty123', 'qwertyui', 'iloveyou', 'admin123', 'admin1234', 'sinhvien', 'sinhvien1', 'kytucxa1', 'ktx12345', 'nghean123', 'dhnghean'];

  // ================================================================== khởi tạo một phiên bản gắn với kho dữ liệu
  function create(deps) {
    const CFG = Object.assign({}, DEFAULTS, deps.config || {});
    const db = () => deps.db();
    const now = () => (deps.now ? deps.now() : Date.now());
    const save = () => { if (deps.save) deps.save(); };
    const cryptoImpl = deps.crypto || (typeof crypto !== 'undefined' ? crypto : null);
    const deviceId = () => (deps.deviceId ? deps.deviceId() : 'web');
    const actor = () => (deps.actor ? deps.actor() : 'Hệ thống');

    function randomBytes(n) {
      const b = new Uint8Array(n);
      if (cryptoImpl && cryptoImpl.getRandomValues) cryptoImpl.getRandomValues(b);
      else throw new Error('Trình duyệt không hỗ trợ sinh số ngẫu nhiên an toàn.');
      return b;
    }
    const randomHex = (n) => toHex(randomBytes(n));
    // mã 6 chữ số phân bố đều (loại bỏ phần dư để không lệch xác suất)
    function randomCode6() {
      for (;;) {
        const b = randomBytes(4); const x = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
        if (x < 4294000000) return String(x % 1000000).padStart(6, '0');
      }
    }

    function ensureState() {
      const d = db();
      if (!d.roster || typeof d.roster !== 'object') d.roster = { records: {}, batches: [] };
      d.roster.records = d.roster.records || {}; d.roster.batches = d.roster.batches || [];
      d.xmTokens = Array.isArray(d.xmTokens) ? d.xmTokens : [];
      d.xmRate = d.xmRate && typeof d.xmRate === 'object' ? d.xmRate : {};
      d.mailbox = Array.isArray(d.mailbox) ? d.mailbox : [];
      d.xmLog = Array.isArray(d.xmLog) ? d.xmLog : [];
      if (!d.adminAuth) d.adminAuth = Object.assign({}, ADMIN_DEMO_AUTH);
      return d;
    }
    const students = () => db().students || [];
    const student = (sid) => students().find((s) => s.id === sid) || null;
    const rosterOf = (sid) => ensureState().roster.records[normId(sid)] || null;
    const linked = (s) => !!(s && s.verify && s.verify.account && s.verify.account.status === 'linked');
    const hasPassword = (s) => !!(s && (s.auth || s.password != null));

    function audit(type, data) {
      const d = ensureState(); const t = now();
      const e = Object.assign({ id: randomHex(6), ts: t, at: dmyTime(t), type, by: actor() }, data || {});
      d.xmLog.unshift(e);
      if (d.xmLog.length > CFG.logMax) d.xmLog.length = CFG.logMax;
      return e;
    }
    function deliver(msg) {
      const d = ensureState(); const t = now();
      d.mailbox.unshift(Object.assign({ id: randomHex(8), ts: t, at: dmyTime(t) }, msg));
      if (d.mailbox.length > CFG.mailMax) d.mailbox.length = CFG.mailMax;
    }
    const channelOf = (rec) => (rec && rec.email && EMAIL_RE.test(rec.email) ? { type: 'email', to: rec.email.toLowerCase() } : rec && rec.phone && PHONE_RE.test(normPhone(rec.phone)) ? { type: 'sms', to: normPhone(rec.phone) } : null);
    const maskCh = (ch) => (ch.type === 'email' ? maskEmail(ch.to) : maskPhone(ch.to));

    // ---------------------------------------------------------------- giới hạn tần suất
    function rateHit(kind, key, windowMs, max) {
      const d = ensureState(); const t = now(); const k = kind + ':' + key;
      const r = d.xmRate[k] && Array.isArray(d.xmRate[k].hits) ? d.xmRate[k] : (d.xmRate[k] = { hits: [] });
      r.hits = r.hits.filter((x) => t - x < windowMs);
      if (r.hits.length >= max) return { ok: false, retryIn: Math.max(1, Math.ceil((windowMs - (t - r.hits[0])) / 1000)) };
      r.hits.push(t);
      return { ok: true };
    }
    function pruneRate() {
      const d = ensureState(); const t = now();
      Object.keys(d.xmRate).forEach((k) => {
        const r = d.xmRate[k];
        const fresh = (r.hits && r.hits.some((x) => t - x < 3600e3)) || (r.until && r.until > t) || (r.last && t - r.last < 3600e3) || (r.n && r.ts && t - r.ts < 24 * 3600e3);
        if (!fresh) delete d.xmRate[k];
      });
    }
    const lockLeft = (key) => { const r = key && ensureState().xmRate['lock:' + key]; return r && r.until > now() ? Math.ceil((r.until - now()) / 1000) : 0; };
    function failOnce(key, max) {
      if (!key) return;
      const d = ensureState(); const t = now(); const k = 'lock:' + key;
      const r = d.xmRate[k] || (d.xmRate[k] = { n: 0 });
      if (r.until && r.until <= t) { r.until = 0; r.n = 0; }
      r.n = (r.n || 0) + 1; r.ts = t;
      if (r.n >= max) { r.until = t + CFG.lockMs; r.n = 0; audit('lock', { target: key }); }
    }
    const clearFails = (key) => { if (key) delete ensureState().xmRate['lock:' + key]; };

    // ---------------------------------------------------------------- mật khẩu
    const minLen = () => Math.max(8, Math.min(20, +((db().security || {}).minLen) || 8));
    function checkPassword(pw, ctx) {
      ctx = ctx || {};
      const bad = (message) => ({ ok: false, error: 'policy', message });
      if (typeof pw !== 'string' || pw.length < minLen()) return bad('Mật khẩu cần tối thiểu ' + minLen() + ' ký tự.');
      if (pw.length > 128) return bad('Mật khẩu tối đa 128 ký tự.');
      if (/^(.)\1+$/.test(pw)) return bad('Mật khẩu không được chỉ lặp lại một ký tự.');
      if (COMMON_PW.includes(pw.toLowerCase())) return bad('Mật khẩu này quá phổ biến, rất dễ bị đoán. Hãy chọn mật khẩu khác.');
      if (/^(0123456789|1234567890|9876543210)/.test(pw) || '01234567890123456789'.includes(pw) || '98765432109876543210'.includes(pw)) return bad('Mật khẩu không được là dãy số liên tiếp.');
      if (ctx.id && pw.toLowerCase().includes(String(ctx.id).toLowerCase())) return bad('Mật khẩu không được chứa mã sinh viên.');
      if (ctx.name && stripAccents(ctx.name).replace(/\s/g, '').length >= 4 && stripAccents(pw).replace(/\s/g, '') === stripAccents(ctx.name).replace(/\s/g, '')) return bad('Mật khẩu không được trùng với họ tên.');
      return { ok: true };
    }
    async function makeAuth(pw) {
      const salt = randomHex(16);
      return { v: 1, algo: 'PBKDF2-SHA256', iter: CFG.pbkdf2Iter, salt, hash: await pbkdf2Hex(pw, salt, CFG.pbkdf2Iter, cryptoImpl) };
    }
    async function verifyAuth(auth, pw) {
      if (!auth || !auth.salt || !auth.hash) return false;
      return ctEq(await pbkdf2Hex(String(pw), auth.salt, auth.iter || CFG.pbkdf2Iter, cryptoImpl), auth.hash);
    }
    async function verifyStudentPw(s, pw) {
      if (s.auth) return verifyAuth(s.auth, pw);
      if (s.password != null) { // tài khoản từ phiên bản cũ còn lưu mật khẩu rõ: so sánh rồi băm lại ngay
        const ok = ctEq(String(s.password), String(pw));
        await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl);
        if (ok) { s.auth = await makeAuth(String(pw)); delete s.password; }
        return ok;
      }
      await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl);
      return false;
    }

    // ---------------------------------------------------------------- chuyển đổi dữ liệu cũ + dữ liệu mẫu
    // phần đồng bộ: thay mật khẩu mặc định bằng băm sẵn; trả về Promise băm các mật khẩu cũ khác
    function migrate() {
      const d = ensureState();
      const jobs = [];
      if (d.adminPw != null) {
        const pw = String(d.adminPw); delete d.adminPw;
        if (pw === 'admin123') d.adminAuth = Object.assign({}, ADMIN_DEMO_AUTH, { ver: (d.adminAuth && d.adminAuth.ver) || 1 });
        else jobs.push(makeAuth(pw).then((a) => { d.adminAuth = Object.assign(a, { ver: ((d.adminAuth && d.adminAuth.ver) || 1) + 1 }); }));
      }
      students().forEach((s) => {
        if (!s.authVer) s.authVer = 1;
        if (s.password != null && s.auth) { delete s.password; return; }
        if (s.password == null) return;
        if (String(s.password) === '12345678') { s.auth = Object.assign({}, DEMO_AUTH); delete s.password; return; }
        const pw = String(s.password);
        jobs.push(makeAuth(pw).then((a) => { if (s.password != null && String(s.password) === pw) { s.auth = a; delete s.password; } }));
      });
      save();
      return Promise.all(jobs).then(() => { save(); return jobs.length; });
    }

    function seedDemo() {
      const d = ensureState();
      if (d.roster.batches.length) return false;
      const t = now(); const effective = '2026-11-01'; const batchId = 'DS-0001';
      const contractOf = (sid) => (d.contracts || []).find((c) => c.student === sid && c.status !== 'ket-thuc');
      const rows = [];
      students().forEach((s) => {
        s.verify = s.verify || {};
        if (!(s.gen || NAMED_SEED.includes(s.id))) { // tài khoản tự tạo ở phiên bản cũ: chưa liên kết
          if (!s.verify.account) s.verify.account = { status: 'legacy' };
          return;
        }
        if (s.id === 'SV260045') { s.verify.account = { status: 'legacy' }; s.verify.identity = { status: 'none' }; return; } // minh họa: không có trong danh sách trường
        const idn = demoIdentity(s.id, s.gender);
        rows.push({ id: s.id, name: s.id === 'SV260031' ? 'Trần Văn Minh' : s.name, dob: idn.dob, email: s.id.toLowerCase() + '@st.dhna.edu.vn', phone: normPhone(s.phone || ''), faculty: s.faculty || '', cls: s.cls || '', course: s.course || '', study: s.id === 'SV260023' ? 'bao-luu' : 'dang-hoc', cccdHash: cccdHash(idn.cccd), cccdLast4: idn.cccd.slice(-4) });
        s.verify.account = { status: 'linked', method: 'du-lieu-mau', at: '01/09/2026 08:00' };
        const c = contractOf(s.id);
        if (s.status === 'dang-o' && c && c.status === 'cho-ban-giao') s.verify.identity = { status: 'pending', deadline: addDaysIso(isoDate(t), 3), since: dmyTime(t) };
        else if (s.status === 'dang-o') s.verify.identity = { status: 'verified', method: 'du-lieu-mau', at: (c && c.handover && c.handover.date) || '01/09/2026', by: 'Dữ liệu mẫu', cccdLast4: idn.cccd.slice(-4) };
        else s.verify.identity = { status: 'none' };
      });
      FRESH.forEach(([id, name, g, faculty, cls, study, hasMail, hasPhone]) => {
        const idn = demoIdentity(id, g);
        rows.push({ id, name, dob: idn.dob, email: hasMail ? id.toLowerCase() + '@st.dhna.edu.vn' : '', phone: hasPhone ? '0987' + id.slice(-6) : '', faculty, cls, course: '2026 – 2030', study, cccdHash: cccdHash(idn.cccd), cccdLast4: idn.cccd.slice(-4) });
      });
      rows.forEach((r) => { d.roster.records[r.id] = { id: r.id, name: r.name, dob: r.dob, email: r.email, phone: r.phone, faculty: r.faculty, cls: r.cls, course: r.course, studyStatus: r.study, cccdHash: r.cccdHash, cccdLast4: r.cccdLast4, batch: batchId, effective, source: 'Phòng Đào tạo', updatedAt: dmyTime(t), history: [] }; });
      d.roster.batches.unshift({ id: batchId, provider: 'Phòng Đào tạo (dữ liệu mẫu)', effective, importedAt: dmyTime(t), by: 'Hệ thống', count: rows.length, added: rows.length, changed: 0, checksum: sha256Hex(JSON.stringify(rows.map((r) => [r.id, r.name, r.dob, r.study]))), note: 'Danh sách mẫu cho bản demo, gồm ' + FRESH.length + ' sinh viên chưa kích hoạt tài khoản.' });
      audit('roster-seed', { by: 'Hệ thống', count: rows.length, batch: batchId });
      save();
      return true;
    }

    // ---------------------------------------------------------------- trạng thái xác minh
    function status(sid) {
      const s = student(sid); const rec = rosterOf(sid);
      const v = (s && s.verify) || {};
      const account = linked(s) ? Object.assign({ state: 'linked' }, v.account) : hasPassword(s) ? { state: 'legacy' } : { state: 'none' };
      let roster;
      if (!rec) roster = { state: 'not-found' };
      else {
        const diffs = [];
        if (s && normName(s.name) !== normName(rec.name)) diffs.push({ field: 'name', label: 'Họ và tên', mine: s.name, school: rec.name, accentOnly: stripAccents(s.name) === stripAccents(rec.name) });
        const state = rec.studyStatus !== 'dang-hoc' ? 'inactive' : diffs.length ? 'mismatch' : 'matched';
        roster = { state, rec, diffs, studyLabel: STUDY[rec.studyStatus] || rec.studyStatus };
      }
      const idv = v.identity || { status: 'none' };
      const identity = Object.assign({}, idv, { state: idv.status || 'none' });
      if (identity.state === 'pending' && idv.deadline && isoDate(now()) > idv.deadline) identity.overdue = true;
      const reasons = [];
      if (account.state === 'legacy') reasons.push('Tài khoản tạo ở hệ thống cũ, chưa liên kết với danh sách sinh viên của trường. Sinh viên cần kích hoạt lại qua email trường.');
      else if (account.state === 'none') reasons.push('Sinh viên chưa kích hoạt tài khoản qua kênh liên hệ chính thức của trường.');
      if (roster.state === 'not-found') reasons.push('Mã sinh viên không có trong danh sách chuẩn của trường.');
      else if (roster.state === 'inactive') reasons.push('Tư cách sinh viên theo nguồn trường: ' + roster.studyLabel + '. Chỉ sinh viên đang học được xét lưu trú.');
      else if (roster.state === 'mismatch') reasons.push('Thông tin trên tài khoản khác nguồn của trường (' + roster.diffs.map((x) => x.label).join(', ') + ').');
      return { sid, account, roster, identity, eligible: reasons.length === 0, reasons };
    }
    const canApply = (sid) => { const st = status(sid); return { ok: st.eligible, reasons: st.reasons, status: st }; };
    function canApprove(app) {
      if (!app) return { ok: false, reasons: ['Không tìm thấy hồ sơ.'] };
      if (app.kind === 'checkout') return { ok: true, reasons: [] }; // trả phòng không bao giờ bị chặn
      return canApply(app.student);
    }
    const identityOk = (sid) => { const s = student(sid); return !!(s && s.verify && s.verify.identity && s.verify.identity.status === 'verified'); };

    // cán bộ chấp nhận thông tin của trường khi tài khoản khác nguồn (ví dụ họ tên)
    function adoptRoster(sid, by) {
      const s = student(sid); const rec = rosterOf(sid);
      if (!s || !rec) return { ok: false, message: 'Không tìm thấy hồ sơ để cập nhật.' };
      const before = { name: s.name, faculty: s.faculty, cls: s.cls };
      s.name = rec.name; if (rec.faculty) s.faculty = rec.faculty; if (rec.cls) s.cls = rec.cls; if (rec.course) s.course = rec.course;
      audit('adopt-roster', { by: by || actor(), target: sid, before: before.name, after: rec.name });
      save();
      return { ok: true };
    }

    // ---------------------------------------------------------------- tìm tài khoản theo thông tin đăng nhập
    function findByLogin(raw) {
      raw = String(raw == null ? '' : raw).trim(); if (!raw) return null;
      const id = normId(raw);
      if (ID_RE.test(id)) return student(id);
      const e = raw.toLowerCase();
      const recs = ensureState().roster.records;
      // ưu tiên email trường trong danh sách chuẩn: tài khoản cũ tự khai không thể "giành" email trường của người khác
      const owner = Object.keys(recs).find((id) => recs[id].email && recs[id].email.toLowerCase() === e);
      if (owner) return student(owner);
      return students().find((s) => s.email && s.email.toLowerCase() === e) || null;
    }

    // ---------------------------------------------------------------- mã xác nhận (kích hoạt / đặt lại mật khẩu)
    const GENERIC = {
      activate: 'Nếu mã sinh viên có trong danh sách của trường, mã kích hoạt đã được gửi tới email trường (hoặc số điện thoại trong hồ sơ nhập học) của sinh viên đó. Mã có hiệu lực 10 phút.',
      reset: 'Nếu thông tin khớp với một tài khoản đã kích hoạt, mã đặt lại mật khẩu đã được gửi tới email trường (hoặc số điện thoại trong hồ sơ) của tài khoản đó. Mã có hiệu lực 10 phút.',
    };
    function issueToken(purpose, sid, ch, force) {
      const d = ensureState(); const t = now();
      // giới hạn theo từng sinh viên (dù nhập mã SV, email trường hay email cá nhân): không gửi thêm nhưng vẫn trả lời chung
      if (!force && !rateHit('sid-' + purpose, sid, 3600e3, CFG.maxSendsPerHour).ok) { audit('rate-limit', { purpose, scope: 'sinh viên', target: sid }); return false; }
      const code = randomCode6(); const id = randomHex(16);
      d.xmTokens.forEach((x) => { if (x.sid === sid && x.purpose === purpose && !x.usedAt && !x.revokedAt) x.revokedAt = t; });
      d.xmTokens = d.xmTokens.filter((x) => t - x.createdAt < 24 * 3600e3);
      d.xmTokens.push({ id, purpose, sid, codeHash: sha256Hex('code|' + id + '|' + code), createdAt: t, expiresAt: t + CFG.codeTtlMs, attempts: 0, channel: ch.type, to: maskCh(ch) });
      const title = purpose === 'activate' ? 'Mã kích hoạt tài khoản Ký túc xá' : 'Mã đặt lại mật khẩu Ký túc xá';
      deliver({ to: ch.to, channel: ch.type, purpose, subject: title, code,
        body: (purpose === 'activate' ? 'Mã kích hoạt tài khoản cổng Ký túc xá cho mã sinh viên ' + sid : 'Mã đặt lại mật khẩu tài khoản ' + sid) + ' là ' + code + '. Mã có hiệu lực 10 phút và chỉ dùng được một lần. Không chia sẻ mã này cho bất kỳ ai, kể cả người tự xưng là cán bộ Ký túc xá.' });
      audit('code-sent', { purpose, target: sid, channel: ch.type, to: maskCh(ch) });
      return true;
    }
    function requestCode(purpose, input) {
      if (purpose !== 'activate' && purpose !== 'reset') throw new Error('purpose');
      const d = ensureState(); const t = now();
      const raw = String(input == null ? '' : input).trim();
      let sid = null;
      if (purpose === 'activate') {
        sid = normId(raw);
        if (!ID_RE.test(sid)) return { ok: false, error: 'format', message: 'Mã sinh viên gồm “SV” và 6 chữ số, ví dụ SV260401.' };
      } else if (!ID_RE.test(normId(raw)) && !EMAIL_RE.test(raw)) return { ok: false, error: 'format', message: 'Nhập mã sinh viên (SV và 6 chữ số) hoặc email.' };
      pruneRate();
      const key = purpose + ':' + (sid || (ID_RE.test(normId(raw)) ? normId(raw) : raw.toLowerCase()));
      const dev = rateHit('dev-' + purpose, deviceId(), 3600e3, CFG.maxDeviceRequestsPerHour);
      if (!dev.ok) { audit('rate-limit', { purpose, scope: 'thiết bị' }); save(); return { ok: false, error: 'rate', retryIn: dev.retryIn, message: 'Thiết bị này đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ' + Math.ceil(dev.retryIn / 60) + ' phút.' }; }
      const cd = d.xmRate['cd:' + key];
      if (cd && t - cd.last < CFG.resendCooldownMs) { save(); const w = Math.ceil((CFG.resendCooldownMs - (t - cd.last)) / 1000); return { ok: true, throttled: true, retryIn: w, message: GENERIC[purpose] + ' Bạn có thể yêu cầu gửi lại sau ' + w + ' giây.' }; }
      const hour = rateHit('hour', key, 3600e3, CFG.maxSendsPerHour);
      if (!hour.ok) { audit('rate-limit', { purpose, scope: 'mã sinh viên', target: sid || null }); save(); return { ok: false, error: 'rate', retryIn: hour.retryIn, message: 'Đã gửi quá nhiều mã cho thông tin này trong 1 giờ. Vui lòng thử lại sau ' + Math.ceil(hour.retryIn / 60) + ' phút.' }; }
      d.xmRate['cd:' + key] = { last: t };
      if (purpose === 'activate') {
        const rec = rosterOf(sid); const s = student(sid);
        if (!rec) audit('code-unknown', { purpose, target: sid });
        else if (linked(s)) {
          const ch = channelOf(rec);
          if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'Tài khoản Ký túc xá đã được kích hoạt', body: 'Có người vừa yêu cầu kích hoạt tài khoản cổng Ký túc xá với mã sinh viên ' + sid + '. Tài khoản này đã được kích hoạt trước đó nên không có mã mới. Nếu bạn quên mật khẩu, hãy dùng chức năng Quên mật khẩu. Nếu không phải bạn yêu cầu, hãy báo Ban quản lý Ký túc xá.' });
          audit('code-already', { purpose, target: sid });
        } else if (rec.studyStatus === 'thoi-hoc' || rec.studyStatus === 'tot-nghiep') {
          const ch = channelOf(rec);
          if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'Không thể kích hoạt tài khoản Ký túc xá', body: 'Theo danh sách của trường, mã sinh viên ' + sid + ' có tình trạng "' + STUDY[rec.studyStatus] + '" nên không thể kích hoạt tài khoản Ký túc xá. Nếu thông tin chưa đúng, vui lòng liên hệ Phòng Đào tạo.' });
          audit('code-inactive', { purpose, target: sid, study: rec.studyStatus });
        } else {
          const ch = channelOf(rec);
          if (ch) issueToken('activate', sid, ch); else audit('code-no-channel', { purpose, target: sid });
        }
      } else {
        const s = findByLogin(raw); const rec = s && rosterOf(s.id);
        if (!s || !hasPassword(s)) audit('code-unknown', { purpose, target: s ? s.id : null });
        else if (!rec || !channelOf(rec)) audit('code-no-channel', { purpose, target: s.id });
        else issueToken('reset', s.id, channelOf(rec));
      }
      save();
      return { ok: true, message: GENERIC[purpose] };
    }
    const BADCODE = 'Mã xác nhận không đúng hoặc đã hết hạn. Kiểm tra thư mới nhất, hoặc yêu cầu gửi mã mới.';
    function verifyCode(purpose, input, code) {
      const d = ensureState(); const t = now();
      code = String(code == null ? '' : code).replace(/\s/g, '');
      if (!/^\d{6}$/.test(code)) return { ok: false, error: 'format', message: 'Mã xác nhận gồm 6 chữ số.' };
      const dev = rateHit('verify-dev', deviceId(), 15 * 60e3, CFG.maxDeviceVerifyPer15m);
      if (!dev.ok) { audit('rate-limit', { purpose, scope: 'nhập mã' }); save(); return { ok: false, error: 'rate', retryIn: dev.retryIn, message: 'Bạn đã nhập mã quá nhiều lần. Vui lòng thử lại sau ' + Math.ceil(dev.retryIn / 60) + ' phút.' }; }
      const s = purpose === 'activate' ? { id: normId(input) } : findByLogin(input);
      const sid = s && s.id;
      const tok = sid && d.xmTokens.filter((x) => x.sid === sid && x.purpose === purpose && !x.usedAt && !x.revokedAt).pop();
      if (!tok || t > tok.expiresAt) { save(); return { ok: false, error: 'bad', message: BADCODE }; }
      tok.attempts++;
      if (!ctEq(tok.codeHash, sha256Hex('code|' + tok.id + '|' + code))) {
        if (tok.attempts >= CFG.maxCodeAttempts) { tok.revokedAt = t; audit('code-locked', { purpose, target: sid }); } else audit('code-wrong', { purpose, target: sid });
        save();
        return { ok: false, error: 'bad', message: BADCODE };
      }
      tok.verifiedAt = t; tok.ticket = randomHex(16); tok.ticketExp = t + CFG.ticketTtlMs;
      audit('code-ok', { purpose, target: sid });
      save();
      return { ok: true, ticket: tok.ticket, sid };
    }
    function takeTicket(purpose, ticket) {
      const t = now();
      const tok = ticket && ensureState().xmTokens.find((x) => x.purpose === purpose && x.ticket && ctEq(x.ticket, ticket));
      if (!tok || tok.usedAt || tok.revokedAt || t > tok.ticketExp) return null;
      return tok;
    }
    async function completeActivation(ticket, password) {
      const tok = takeTicket('activate', ticket);
      if (!tok) return { ok: false, error: 'ticket', message: 'Phiên kích hoạt đã hết hạn hoặc đã được dùng. Vui lòng làm lại từ đầu.' };
      const rec = rosterOf(tok.sid);
      if (!rec) return { ok: false, error: 'ticket', message: 'Không còn tìm thấy mã sinh viên trong danh sách của trường.' };
      const pol = checkPassword(password, { id: tok.sid, name: rec.name });
      if (!pol.ok) return pol;
      const auth = await makeAuth(password);
      // kiểm tra lại sau bước băm bất đồng bộ (trạng thái có thể đã đổi)
      if (!takeTicket('activate', ticket)) return { ok: false, error: 'ticket', message: 'Phiên kích hoạt đã hết hạn hoặc đã được dùng. Vui lòng làm lại từ đầu.' };
      const d = ensureState(); const t = now();
      let s = student(tok.sid);
      if (linked(s)) { tok.usedAt = t; save(); return { ok: false, error: 'already', message: 'Tài khoản đã được kích hoạt. Hãy đăng nhập hoặc dùng Quên mật khẩu.' }; }
      if (!s) {
        s = { id: rec.id, name: rec.name, email: rec.email || '', phone: rec.phone || '', faculty: rec.faculty || '', cls: rec.cls || '', course: rec.course || '', room: null, bed: null, status: 'moi', avatar: 'av_hoanganh', emergency: { name: '', relation: '', phone: '' } };
        d.students.push(s);
      } else {
        audit('legacy-relinked', { target: s.id, oldName: s.name, oldEmail: s.email ? maskEmail(s.email) : '' });
        s.legacy = { name: s.name, email: s.email, at: dmyTime(t) };
        s.name = rec.name; if (rec.faculty) s.faculty = rec.faculty; if (rec.cls) s.cls = rec.cls; if (rec.course) s.course = rec.course;
        if (rec.email) s.email = rec.email;
      }
      s.auth = auth; delete s.password; s.authVer = (s.authVer || 0) + 1;
      s.verify = Object.assign({}, s.verify, { account: { status: 'linked', method: tok.channel === 'sms' ? 'sms-truong' : 'email-truong', at: dmyTime(t), to: tok.to } });
      if (!s.verify.identity) s.verify.identity = { status: 'none' };
      tok.usedAt = t;
      clearFails('student:' + s.id);
      audit('activated', { target: s.id, channel: tok.channel, to: tok.to });
      save();
      return { ok: true, sid: s.id, session: { role: 'student', id: s.id, authVer: s.authVer } };
    }
    async function completeReset(ticket, password) {
      const tok = takeTicket('reset', ticket);
      if (!tok) return { ok: false, error: 'ticket', message: 'Phiên đặt lại mật khẩu đã hết hạn hoặc đã được dùng. Vui lòng làm lại từ đầu.' };
      const s = student(tok.sid);
      if (!s) return { ok: false, error: 'ticket', message: 'Không tìm thấy tài khoản.' };
      const pol = checkPassword(password, { id: s.id, name: s.name });
      if (!pol.ok) return pol;
      const auth = await makeAuth(password);
      if (!takeTicket('reset', ticket)) return { ok: false, error: 'ticket', message: 'Phiên đặt lại mật khẩu đã hết hạn hoặc đã được dùng. Vui lòng làm lại từ đầu.' };
      const t = now();
      s.auth = auth; delete s.password; s.authVer = (s.authVer || 1) + 1; tok.usedAt = t;
      clearFails('student:' + s.id);
      const ch = channelOf(rosterOf(s.id));
      if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'Mật khẩu Ký túc xá vừa được thay đổi', body: 'Mật khẩu tài khoản ' + s.id + ' vừa được đặt lại lúc ' + dmyTime(t) + '. Mọi phiên đăng nhập cũ đã bị đăng xuất. Nếu không phải bạn, hãy liên hệ Ban quản lý Ký túc xá ngay.' });
      audit('password-reset', { target: s.id });
      save();
      return { ok: true, sid: s.id };
    }

    // ---------------------------------------------------------------- đăng nhập
    async function login(role, idInput, pw) {
      const d = ensureState();
      const raw = String(idInput == null ? '' : idInput).trim();
      if (!raw || !pw) return { ok: false, error: 'empty', message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' };
      const lockAfter = Math.max(3, Math.min(10, +((d.security || {}).lockAfter) || 5));
      const inKey = role + '-in:' + (ID_RE.test(normId(raw)) ? normId(raw) : raw.toLowerCase());
      let acctKey = null, target = null;
      if (role === 'admin') { if (['admin', 'quanly@dhna.edu.vn'].includes(raw.toLowerCase())) { target = d.adminAuth; acctKey = 'admin:admin'; } }
      else { target = findByLogin(raw); acctKey = target ? 'student:' + target.id : null; }
      const left = Math.max(lockLeft(inKey), lockLeft(acctKey));
      if (left) return { ok: false, error: 'locked', retryIn: left, message: 'Đăng nhập sai quá nhiều lần. Tài khoản tạm khóa, vui lòng thử lại sau ' + Math.ceil(left / 60) + ' phút' + (role === 'student' ? ' hoặc dùng Quên mật khẩu.' : '.') };
      let ok;
      if (role === 'admin') ok = target ? await verifyAuth(target, pw) : (await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl), false);
      else ok = target ? await verifyStudentPw(target, pw) : (await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl), false);
      if (!ok) {
        failOnce(inKey, lockAfter); failOnce(acctKey, lockAfter);
        audit('login-fail', { role, target: role === 'admin' ? (target ? 'admin' : null) : (target ? target.id : null) });
        save();
        return { ok: false, error: 'bad', message: role === 'admin' ? 'Tên đăng nhập hoặc mật khẩu không đúng.' : 'Mã sinh viên/email hoặc mật khẩu không đúng.' };
      }
      clearFails(inKey); clearFails(acctKey);
      audit('login-ok', { role, target: role === 'admin' ? 'admin' : target.id, by: role === 'admin' ? 'Quản trị viên' : target.id });
      save();
      return { ok: true, session: role === 'admin' ? { role: 'admin', authVer: d.adminAuth.ver || 1 } : { role: 'student', id: target.id, authVer: target.authVer || 1 } };
    }
    function sessionValid(sess) {
      if (!sess || typeof sess !== 'object') return false;
      if (sess.role === 'admin') return (sess.authVer || 1) === ((ensureState().adminAuth || {}).ver || 1);
      if (sess.role !== 'student') return false;
      const s = student(sess.id);
      return !!s && hasPassword(s) && (sess.authVer || 1) === (s.authVer || 1);
    }
    async function changePassword(sid, oldPw, newPw) {
      const s = student(sid);
      if (!s) return { ok: false, message: 'Không tìm thấy tài khoản.' };
      const left = lockLeft('student:' + sid);
      if (left) return { ok: false, error: 'locked', message: 'Tài khoản đang tạm khóa do nhập sai nhiều lần. Thử lại sau ' + Math.ceil(left / 60) + ' phút.' };
      if (!(await verifyStudentPw(s, oldPw))) { failOnce('student:' + sid, Math.max(3, Math.min(10, +((db().security || {}).lockAfter) || 5))); save(); return { ok: false, error: 'bad', message: 'Mật khẩu hiện tại không đúng.' }; }
      if (oldPw === newPw) return { ok: false, error: 'policy', message: 'Mật khẩu mới phải khác mật khẩu hiện tại.' };
      const pol = checkPassword(newPw, { id: s.id, name: s.name }); if (!pol.ok) return pol;
      s.auth = await makeAuth(newPw); delete s.password; s.authVer = (s.authVer || 1) + 1;
      const ch = channelOf(rosterOf(sid));
      if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'Mật khẩu Ký túc xá vừa được thay đổi', body: 'Mật khẩu tài khoản ' + sid + ' vừa được đổi lúc ' + dmyTime(now()) + '. Nếu không phải bạn, hãy dùng Quên mật khẩu và báo Ban quản lý Ký túc xá.' });
      audit('password-changed', { target: sid, by: sid });
      save();
      return { ok: true, authVer: s.authVer };
    }
    async function adminChangePassword(oldPw, newPw) {
      const d = ensureState();
      if (!(await verifyAuth(d.adminAuth, oldPw))) { audit('admin-password-fail', {}); save(); return { ok: false, message: 'Mật khẩu hiện tại không đúng.' }; }
      if (typeof newPw !== 'string' || newPw.length < Math.max(10, minLen())) return { ok: false, message: 'Mật khẩu quản trị cần tối thiểu ' + Math.max(10, minLen()) + ' ký tự.' };
      const pol = checkPassword(newPw, { id: 'admin' }); if (!pol.ok) return pol;
      d.adminAuth = Object.assign(await makeAuth(newPw), { ver: (d.adminAuth.ver || 1) + 1 });
      audit('admin-password-changed', { by: 'Quản trị viên' });
      save();
      return { ok: true, authVer: d.adminAuth.ver };
    }
    // cán bộ không đặt mật khẩu hộ: chỉ gửi mã đặt lại tới kênh chính thức và đăng xuất các phiên cũ
    function adminSendReset(sid) {
      const s = student(sid); const rec = rosterOf(sid);
      if (!s || !hasPassword(s)) return { ok: false, message: 'Sinh viên chưa kích hoạt tài khoản.' };
      const ch = channelOf(rec);
      if (!ch) return { ok: false, message: 'Danh sách của trường chưa có email hoặc số điện thoại của sinh viên này. Hãy hẹn sinh viên đến làm thủ tục trực tiếp.' };
      issueToken('reset', sid, ch, true);
      s.authVer = (s.authVer || 1) + 1;
      audit('admin-reset-sent', { target: sid, by: actor() });
      save();
      return { ok: true, to: maskCh(ch) };
    }

    // ---------------------------------------------------------------- giữ chỗ và đối chiếu nhận phòng
    function markApproved(sid, app, by) {
      const s = student(sid); if (!s) return null;
      s.verify = s.verify || {};
      if (!(s.verify.identity && s.verify.identity.status === 'verified')) {
        const today = isoDate(now());
        const base = app && /^\d{4}-\d{2}-\d{2}$/.test(app.moveIn || '') && app.moveIn > today ? app.moveIn : today;
        s.verify.identity = { status: 'pending', deadline: addDaysIso(base, CFG.checkinDays), since: dmyTime(now()) };
      }
      audit('hold-approved', { target: sid, app: app && app.id, deadline: s.verify.identity.deadline || '', by: by || actor() });
      save();
      return s.verify.identity;
    }
    function checkIn(sid, input, by) {
      input = input || {};
      const s = student(sid); const rec = rosterOf(sid);
      if (!s) return { ok: false, error: 'input', reasons: ['Không tìm thấy sinh viên.'] };
      if (!rec) return { ok: false, error: 'input', reasons: ['Sinh viên không có trong danh sách chuẩn của trường nên không thể đối chiếu. Chuyển Phòng Đào tạo xác nhận.'] };
      s.verify = s.verify || {};
      if (s.verify.identity && s.verify.identity.status === 'verified') return { ok: true, already: true };
      const cccd = String(input.cccd == null ? '' : input.cccd).replace(/\s/g, '');
      const name = String(input.name == null ? '' : input.name);
      const dob = parseDate(input.dob);
      if (!/^\d{12}$/.test(cccd)) return { ok: false, error: 'input', reasons: ['Số CCCD gồm đúng 12 chữ số.'] };
      if (!normName(name)) return { ok: false, error: 'input', reasons: ['Nhập họ tên đọc được từ chip CCCD.'] };
      if (!dob) return { ok: false, error: 'input', reasons: ['Ngày sinh không hợp lệ.'] };
      const steps = [];
      if (!input.chipOk) steps.push('Chưa xác nhận chip CCCD đọc được và chữ ký số hợp lệ.');
      if (!input.faceOk) steps.push('Chưa xác nhận khuôn mặt người nhận phòng khớp ảnh lưu trong chip.');
      if (steps.length) return { ok: false, error: 'incomplete', reasons: steps };
      const problems = [], warnings = [];
      if (rec.cccdHash) { if (!ctEq(cccdHash(cccd), rec.cccdHash)) problems.push('Số CCCD không khớp với hồ sơ của trường.'); }
      else warnings.push('Danh sách của trường chưa có số CCCD, chỉ đối chiếu được họ tên và ngày sinh.');
      if (normName(name) !== normName(rec.name)) problems.push(stripAccents(name) === stripAccents(rec.name) ? 'Họ tên trên chip khác dấu so với hồ sơ của trường (' + rec.name + ').' : 'Họ tên trên chip không khớp với hồ sơ của trường.');
      if (rec.dob && dob !== rec.dob) problems.push('Ngày sinh trên chip không khớp với hồ sơ của trường.');
      if (rec.studyStatus !== 'dang-hoc') problems.push('Tư cách sinh viên theo nguồn trường: ' + (STUDY[rec.studyStatus] || rec.studyStatus) + '.');
      if (problems.length) {
        s.verify.checkinFails = (s.verify.checkinFails || 0) + 1;
        s.verify.identity = Object.assign({ status: 'pending' }, s.verify.identity, { lastFail: dmyTime(now()), lastReasons: problems });
        if (s.verify.checkinFails >= CFG.checkinMaxFails) s.verify.identity.flag = 'nghi-van';
        audit('checkin-fail', { target: sid, by: by || actor(), reasons: problems, cccdLast4: cccd.slice(-4) });
        save();
        return { ok: false, error: 'mismatch', reasons: problems, flagged: s.verify.identity.flag === 'nghi-van' };
      }
      s.verify.identity = { status: 'verified', method: input.method || 'cccd-chip', at: dmyTime(now()), by: by || actor(), cccdLast4: cccd.slice(-4), warnings };
      s.verify.checkinFails = 0;
      audit('checkin-ok', { target: sid, by: by || actor(), method: input.method || 'cccd-chip', cccdLast4: cccd.slice(-4) });
      save();
      return { ok: true, warnings };
    }
    // hủy giữ chỗ khi quá hạn nhận phòng (giao diện gọi trả phòng để giải phóng giường)
    function cancelHold(sid, reason, by) {
      const s = student(sid); if (!s) return { ok: false };
      s.verify = s.verify || {};
      s.verify.identity = { status: 'none', cancelled: dmyTime(now()), reason: reason || '' };
      audit('hold-cancelled', { target: sid, reason: reason || '', by: by || actor() });
      save();
      return { ok: true };
    }

    // ---------------------------------------------------------------- nhập danh sách chuẩn
    function previewRoster(text) {
      const d = ensureState();
      const { rows } = parseCsv(text);
      const errors = [], warnings = [], valid = [];
      if (!rows.length) return { errors: [{ line: 0, msg: 'Tệp không có dữ liệu.' }], warnings, valid, diff: { added: [], changed: [], same: 0 }, cols: [] };
      if (rows.length > 20001) return { errors: [{ line: 0, msg: 'Tệp có hơn 20.000 dòng, hãy chia nhỏ.' }], warnings, valid, diff: { added: [], changed: [], same: 0 }, cols: [] };
      // nhận diện dòng tiêu đề
      const keyOf = (h) => { const k = stripAccents(h).replace(/[^a-z0-9]/g, ''); return COLS.find((c) => HEAD[c].includes(k)) || null; };
      const headKeys = rows[0].cells.map(keyOf);
      let map, body;
      if (headKeys.includes('id')) { map = headKeys; body = rows.slice(1); }
      else if (ID_RE.test(normId(rows[0].cells[0]))) { map = COLS.slice(0, rows[0].cells.length); body = rows; warnings.push('Tệp không có dòng tiêu đề: đọc theo thứ tự cột ' + COLS.map((c) => LABEL[c]).join(', ') + '.'); }
      else return { errors: [{ line: rows[0].line, msg: 'Không nhận ra cột “Mã SV”. Dòng đầu cần là tiêu đề, ví dụ: ma_sv, ho_ten, ngay_sinh, email, sdt, khoa, lop, khoa_hoc, tinh_trang, cccd.' }], warnings, valid, diff: { added: [], changed: [], same: 0 }, cols: [] };
      const cols = COLS.filter((c) => map.includes(c));
      if (!cols.includes('name')) errors.push({ line: rows[0].line, msg: 'Thiếu cột “Họ và tên”.' });
      if (!cols.includes('study')) warnings.push('Tệp không có cột tình trạng học: mọi sinh viên trong tệp được coi là “Đang học”.');
      if (!cols.includes('email') && !cols.includes('phone')) warnings.push('Tệp không có email hoặc số điện thoại: sinh viên sẽ không nhận được mã kích hoạt.');
      if (!cols.includes('cccd')) warnings.push('Tệp không có số CCCD: khi nhận phòng chỉ đối chiếu được họ tên và ngày sinh.');
      if (errors.length) return { errors, warnings, valid, diff: { added: [], changed: [], same: 0 }, cols };
      const seen = new Map(), seenMail = new Map(), seenCccd = new Map();
      body.forEach(({ line, cells }) => {
        const v = {}; map.forEach((c, i) => { if (c) v[c] = String(cells[i] == null ? '' : cells[i]).trim(); });
        const errs = [];
        const id = normId(v.id);
        if (!ID_RE.test(id)) errs.push('mã SV “' + (v.id || '') + '” không đúng dạng SV + 6 chữ số');
        const name = String(v.name || '').normalize('NFC').replace(/\s+/g, ' ').trim();
        if (!name || name.length > 80 || /[0-9<>{}[\]@#$%^*=+|\\]/.test(name)) errs.push('họ tên trống hoặc có ký tự không hợp lệ');
        let dob = '';
        if (v.dob) { dob = parseDate(v.dob); const y = +dob.slice(0, 4); if (!dob || y < 1950 || y > 2015) errs.push('ngày sinh “' + v.dob + '” không hợp lệ'); }
        const email = (v.email || '').toLowerCase();
        if (email && !EMAIL_RE.test(email)) errs.push('email “' + v.email + '” không hợp lệ');
        const phone = normPhone(v.phone || '');
        if (phone && !PHONE_RE.test(phone)) errs.push('số điện thoại “' + v.phone + '” không hợp lệ');
        let study = 'dang-hoc';
        if (v.study) { study = parseStudy(v.study); if (!study) errs.push('tình trạng học “' + v.study + '” không nhận ra (dùng: Đang học, Bảo lưu, Thôi học, Đã tốt nghiệp)'); }
        const cccd = String(v.cccd || '').replace(/\s/g, '');
        if (cccd && !/^\d{12}$/.test(cccd)) errs.push('số CCCD phải gồm 12 chữ số');
        if (ID_RE.test(id)) { if (seen.has(id)) errs.push('mã SV trùng với dòng ' + seen.get(id)); else seen.set(id, line); }
        if (email) { if (seenMail.has(email) && seenMail.get(email)[0] !== id) errs.push('email trùng với dòng ' + seenMail.get(email)[1]); else seenMail.set(email, [id, line]); }
        if (cccd) { const h = cccdHash(cccd); if (seenCccd.has(h) && seenCccd.get(h)[0] !== id) errs.push('số CCCD trùng với dòng ' + seenCccd.get(h)[1]); else seenCccd.set(h, [id, line]); }
        if (errs.length) { errors.push({ line, msg: 'Dòng ' + line + ': ' + errs.join('; ') + '.' }); return; }
        // ô trống nghĩa là "không có thông tin mới": giữ giá trị đang có, không xóa (tránh vô tình xóa CCCD, email…)
        const has = cols.filter((c) => c === 'id' || c === 'name' || String(v[c] == null ? '' : v[c]).trim() !== '');
        valid.push({ id, name, dob, email, phone, faculty: (v.faculty || '').slice(0, 80), cls: (v.cls || '').slice(0, 40), course: (v.course || '').slice(0, 40), studyStatus: study, cccdHash: cccd ? cccdHash(cccd) : '', cccdLast4: cccd ? cccd.slice(-4) : '', has });
      });
      // so sánh với danh sách hiện có
      const added = [], changed = []; let same = 0;
      const FIELDS = ['name', 'dob', 'email', 'phone', 'faculty', 'cls', 'course', 'studyStatus', 'cccdHash'];
      const FL = { name: 'Họ và tên', dob: 'Ngày sinh', email: 'Email trường', phone: 'Số điện thoại', faculty: 'Khoa', cls: 'Lớp', course: 'Khóa học', studyStatus: 'Tình trạng học', cccdHash: 'Số CCCD' };
      const colOf = { name: 'name', dob: 'dob', email: 'email', phone: 'phone', faculty: 'faculty', cls: 'cls', course: 'course', studyStatus: 'study', cccdHash: 'cccd' };
      valid.forEach((r) => {
        const old = d.roster.records[r.id];
        if (!old) { added.push(r); return; }
        const s = student(r.id);
        const fields = FIELDS.filter((f) => r.has.includes(colOf[f]) && String(old[f] || '') !== String(r[f] || '')).map((f) => {
          const risky = ['name', 'dob', 'cccdHash'].includes(f) || ((f === 'email' || f === 'phone') && linked(s)) || (f === 'studyStatus' && old.studyStatus === 'dang-hoc' && s && s.status === 'dang-o');
          const show = (src) => (f === 'cccdHash' ? (src.cccdHash ? '•••• ' + (src.cccdLast4 || '') : '—') : f === 'studyStatus' ? STUDY[src[f]] || src[f] || '—' : f === 'dob' ? dmy(src[f]) || '—' : src[f] || '—');
          return { f, label: FL[f], old: show(old), new: show(r), risky };
        });
        if (fields.length) changed.push({ id: r.id, name: r.name, fields, risky: fields.some((x) => x.risky) });
        else same++;
      });
      const missing = Object.keys(d.roster.records).filter((id) => !seen.has(id)).length;
      return { errors, warnings, valid, cols, diff: { added, changed, same, missing } };
    }
    function applyRoster(preview, meta) {
      const d = ensureState(); const t = now();
      meta = meta || {};
      if (!preview || preview.errors.length) return { ok: false, message: 'Tệp còn lỗi. Hãy sửa tệp rồi kiểm tra lại trước khi nhập.' };
      if (!preview.valid.length) return { ok: false, message: 'Không có dòng hợp lệ để nhập.' };
      const provider = String(meta.provider || '').trim(); const effective = parseDate(meta.effective);
      if (provider.length < 3) return { ok: false, message: 'Nhập đơn vị hoặc người cung cấp danh sách.' };
      if (!effective) return { ok: false, message: 'Chọn ngày hiệu lực của danh sách.' };
      if (preview.diff.changed.some((c) => c.risky) && String(meta.note || '').trim().length < 10) return { ok: false, message: 'Danh sách có thay đổi quan trọng (họ tên, ngày sinh, CCCD, kênh liên hệ của tài khoản đã kích hoạt hoặc tình trạng học của sinh viên đang ở). Ghi rõ căn cứ thay đổi (tối thiểu 10 ký tự).' };
      const id = 'DS-' + String(d.roster.batches.length + 1).padStart(4, '0');
      let added = 0, changed = 0;
      preview.valid.forEach((r) => {
        const old = d.roster.records[r.id];
        const keep = (f, col) => (r.has.includes(col) ? r[f] : old ? old[f] : '');
        const next = { id: r.id, name: r.name, dob: keep('dob', 'dob'), email: keep('email', 'email'), phone: keep('phone', 'phone'), faculty: keep('faculty', 'faculty'), cls: keep('cls', 'cls'), course: keep('course', 'course'), studyStatus: r.has.includes('study') ? r.studyStatus : old ? old.studyStatus : 'dang-hoc', cccdHash: keep('cccdHash', 'cccd'), cccdLast4: keep('cccdLast4', 'cccd'), batch: id, effective, source: provider, updatedAt: dmyTime(t), history: old ? (old.history || []).slice(-19) : [] };
        if (old) {
          const diff = ['name', 'dob', 'email', 'phone', 'faculty', 'cls', 'course', 'studyStatus', 'cccdHash'].filter((f) => String(old[f] || '') !== String(next[f] || ''));
          if (!diff.length) { old.batch = id; old.effective = effective; return; }
          next.history.push({ at: dmyTime(t), batch: id, fields: diff, before: { name: old.name, studyStatus: old.studyStatus, email: old.email ? maskEmail(old.email) : '', phone: old.phone ? maskPhone(old.phone) : '' } });
          changed++;
          const s = student(r.id);
          if (s && linked(s) && (diff.includes('email') || diff.includes('phone'))) audit('roster-channel-changed', { target: r.id, by: meta.by || actor() });
          if (s && s.status === 'dang-o' && diff.includes('studyStatus') && next.studyStatus !== 'dang-hoc') audit('roster-inactive-resident', { target: r.id, study: next.studyStatus, by: meta.by || actor() });
        } else added++;
        d.roster.records[r.id] = next;
      });
      const batch = { id, provider, effective, importedAt: dmyTime(t), by: meta.by || actor(), count: preview.valid.length, added, changed, checksum: sha256Hex(JSON.stringify(preview.valid.map((r) => [r.id, r.name, r.dob, r.studyStatus, r.cccdHash]))), note: String(meta.note || '').trim().slice(0, 500), fileName: String(meta.fileName || '').slice(0, 120) };
      d.roster.batches.unshift(batch);
      audit('roster-import', { by: meta.by || actor(), batch: id, count: batch.count, added, changed });
      save();
      return { ok: true, batch };
    }

    // ---------------------------------------------------------------- hàng đợi cần xác minh
    function queue() {
      const d = ensureState(); const items = [];
      (d.applications || []).filter((a) => (a.status === 'cho-duyet' || a.status === 'can-bo-sung') && a.kind !== 'checkout').forEach((a) => {
        const st = status(a.student);
        if (!st.eligible) items.push({ kind: 'app', level: 'cao', sid: a.student, app: a.id, title: 'Hồ sơ ' + a.id + ' chưa đủ căn cứ để duyệt', reasons: st.reasons });
      });
      students().forEach((s) => {
        const st = status(s.id); const idv = st.identity;
        if (idv.state === 'pending') items.push({ kind: 'checkin', level: idv.overdue || idv.flag ? 'cao' : 'tb', sid: s.id, title: idv.flag ? 'Đối chiếu nhận phòng không khớp nhiều lần' : idv.overdue ? 'Quá hạn đối chiếu nhận phòng' : 'Chờ đối chiếu nhận phòng', reasons: [idv.deadline ? 'Hạn đối chiếu: ' + dmy(idv.deadline) + '.' : 'Chưa đặt hạn đối chiếu.'].concat(idv.lastReasons ? ['Lần đối chiếu gần nhất không khớp: ' + idv.lastReasons.join(' ')] : []) });
        if (s.status === 'dang-o' && (st.roster.state === 'inactive' || st.roster.state === 'not-found')) items.push({ kind: 'resident', level: 'cao', sid: s.id, title: 'Đang ở nhưng tư cách sinh viên không còn hiệu lực', reasons: [st.roster.state === 'not-found' ? 'Không có trong danh sách chuẩn của trường.' : 'Tình trạng học: ' + st.roster.studyLabel + '.'] });
        if (st.account.state === 'legacy') items.push({ kind: 'legacy', level: 'thap', sid: s.id, title: 'Tài khoản cũ chưa liên kết danh sách trường', reasons: ['Tài khoản được tạo khi hệ thống còn cho tự khai thông tin. Sinh viên cần kích hoạt lại qua email trường.'] });
      });
      const t = now(); const seenLock = new Set();
      d.xmLog.filter((e) => e.type === 'code-locked' && t - e.ts < 24 * 3600e3 && e.target).forEach((e) => {
        if (seenLock.has(e.target)) return; seenLock.add(e.target);
        items.push({ kind: 'code', level: 'tb', sid: e.target, title: 'Mã xác nhận bị hủy do nhập sai nhiều lần', reasons: ['Lúc ' + e.at + ' (' + (e.purpose === 'reset' ? 'đặt lại mật khẩu' : 'kích hoạt') + '). Có thể có người đang thử chiếm tài khoản.'] });
      });
      Object.keys(d.xmRate).filter((k) => k.startsWith('lock:student:') && d.xmRate[k].until > t).forEach((k) => {
        items.push({ kind: 'lock', level: 'tb', sid: k.slice(13), title: 'Tài khoản đang tạm khóa do đăng nhập sai nhiều lần', reasons: ['Mở lại lúc ' + dmyTime(d.xmRate[k].until) + '.'] });
      });
      const rank = { cao: 0, tb: 1, thap: 2 };
      return items.sort((a, b) => rank[a.level] - rank[b.level]);
    }

    // ---------------------------------------------------------------- tra cứu công khai
    function lookupCheck(key) {
      const left = lockLeft('lookup:' + normId(key));
      if (left) return { ok: false, retryIn: left };
      const dev = rateHit('lookup-dev', deviceId(), CFG.lookupWindowMs, 20);
      if (!dev.ok) return { ok: false, retryIn: dev.retryIn };
      return { ok: true };
    }
    const lookupFail = (key) => { failOnce('lookup:' + normId(key), CFG.lookupMaxFails); save(); };
    const lookupOk = (key) => { clearFails('lookup:' + normId(key)); save(); };

    // cán bộ mở khóa sớm sau khi đã liên hệ được sinh viên (có ghi nhật ký)
    function unlockStudent(sid, by) {
      if (!lockLeft('student:' + sid)) return { ok: false, message: 'Tài khoản không bị khóa.' };
      clearFails('student:' + sid);
      audit('unlock', { target: sid, by: by || actor() });
      save();
      return { ok: true };
    }

    const inbox = (addr) => {
      const a = String(addr == null ? '' : addr).trim().toLowerCase(); const p = normPhone(a);
      if (!a) return [];
      return ensureState().mailbox.filter((m) => (m.channel === 'sms' ? normPhone(m.to) === p : String(m.to).toLowerCase() === a));
    };

    return {
      CFG, ensureState, migrate, seedDemo, status, canApply, canApprove, identityOk, adoptRoster, findByLogin,
      requestCode, verifyCode, completeActivation, completeReset, login, sessionValid, changePassword, adminChangePassword, adminSendReset,
      markApproved, checkIn, cancelHold, previewRoster, applyRoster, queue, lookupCheck, lookupFail, lookupOk, inbox, audit, unlockStudent,
      checkPassword, channelOf, rosterOf, randomHex, minLen,
    };
  }

  return { create, sha256Hex, pbkdf2Hex, pbkdf2Fallback, ctEq, parseCsv, parseDate, parseStudy, normName, normId, stripAccents, maskEmail, maskPhone, cccdHash, demoIdentity, STUDY, DEFAULTS, DEMO_AUTH, ADMIN_DEMO_AUTH, FRESH, NAMED_SEED, isoDate, dmy };
});
