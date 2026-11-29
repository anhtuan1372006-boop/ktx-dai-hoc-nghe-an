/* v15 \u2013 L\u00f5i x\u00e1c minh sinh vi\u00ean (kh\u00f4ng ph\u1ee5 thu\u1ed9c giao di\u1ec7n, ki\u1ec3m th\u1eed \u0111\u01b0\u1ee3c b\u1eb1ng Node).

   Nguy\u00ean t\u1eafc:
   1. Ng\u01b0\u1eddi d\u00f9ng kh\u00f4ng t\u1ef1 khai danh t\u00ednh. Danh t\u00ednh \u0111\u1ebfn t\u1eeb "danh s\u00e1ch chu\u1ea9n" do nh\u00e0 tr\u01b0\u1eddng cung c\u1ea5p.
   2. T\u00e0i kho\u1ea3n ch\u1ec9 \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t b\u1eb1ng m\u00e3 g\u1eedi t\u1edbi k\u00eanh li\u00ean h\u1ec7 c\u00f3 s\u1eb5n trong danh s\u00e1ch chu\u1ea9n
      (email tr\u01b0\u1eddng ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1), kh\u00f4ng g\u1eedi t\u1edbi k\u00eanh ng\u01b0\u1eddi \u0111\u0103ng k\u00fd t\u1ef1 nh\u1eadp.
   3. \u0110\u0103ng k\u00fd ph\u00f2ng tr\u1ef1c tuy\u1ebfn ch\u1ec9 l\u00e0 gi\u1eef ch\u1ed7. Quy\u1ec1n c\u01b0 tr\u00fa ch\u1ec9 k\u00edch ho\u1ea1t khi c\u00e1n b\u1ed9 \u0111\u1ed1i chi\u1ebfu
      CCCD g\u1eafn chip v\u1edbi ng\u01b0\u1eddi th\u1eadt t\u1ea1i qu\u1ea7y nh\u1eadn ph\u00f2ng.
   4. M\u1ecdi thao t\u00e1c x\u00e1c minh \u0111\u01b0\u1ee3c ghi nh\u1eadt k\u00fd; m\u00e3 x\u00e1c nh\u1eadn, m\u1eadt kh\u1ea9u v\u00e0 s\u1ed1 CCCD kh\u00f4ng bao gi\u1edd
      \u0111\u01b0\u1ee3c l\u01b0u d\u1ea1ng \u0111\u1ecdc \u0111\u01b0\u1ee3c (ch\u1ec9 l\u01b0u gi\u00e1 tr\u1ecb b\u0103m).

   B\u1ea3n ch\u1ea1y tr\u00ean GitHub Pages l\u01b0u d\u1eef li\u1ec7u trong tr\u00ecnh duy\u1ec7t, n\u00ean c\u00e1c quy t\u1eafc \u1edf \u0111\u00e2y m\u00f4 ph\u1ecfng \u0111\u00fang
   logic m\u00e0 m\u00e1y ch\u1ee7 ph\u1ea3i th\u1ef1c hi\u1ec7n. Khi c\u00f3 m\u00e1y ch\u1ee7, chuy\u1ec3n nguy\u00ean c\u00e1c h\u00e0m n\u00e0y sang ph\u00eda m\u00e1y ch\u1ee7. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.XMCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  // ------------------------------------------------------------------ SHA-256 (\u0111\u1ed3ng b\u1ed9, thu\u1ea7n JS)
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
  // n\u00e9n m\u1ed9t kh\u1ed1i 64 byte (bytes[off..off+63]) v\u00e0o tr\u1ea1ng th\u00e1i h (m\u1ea3ng 8 s\u1ed1 32 bit)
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
  // b\u0103m to\u00e0n b\u1ed9 d\u1eef li\u1ec7u, c\u00f3 th\u1ec3 b\u1eaft \u0111\u1ea7u t\u1eeb m\u1ed9t tr\u1ea1ng th\u00e1i \u0111\u00e3 n\u00e9n s\u1eb5n prefixLen byte (d\u00f9ng cho HMAC)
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

  // PBKDF2-HMAC-SHA256 thu\u1ea7n JS: ch\u1ec9 d\u00f9ng khi tr\u00ecnh duy\u1ec7t kh\u00f4ng c\u00f3 crypto.subtle (trang m\u1edf qua http
  // kh\u00f4ng ph\u1ea3i localhost). Tr\u1ea1ng th\u00e1i ipad/opad \u0111\u01b0\u1ee3c n\u00e9n tr\u01b0\u1edbc n\u00ean m\u1ed7i v\u00f2ng l\u1eb7p ch\u1ec9 t\u1ed1n 2 l\u1ea7n n\u00e9n.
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
      } catch (e) { /* r\u01a1i xu\u1ed1ng b\u1ea3n thu\u1ea7n JS */ }
    }
    return toHex(pbkdf2Fallback(pw, salt, iter, 32));
  }
  // so s\u00e1nh hai chu\u1ed7i c\u00f3 \u0111\u1ed9 d\u00e0i c\u1ed1 \u0111\u1ecbnh m\u00e0 kh\u00f4ng d\u1eebng s\u1edbm (tr\u00e1nh \u0111o th\u1eddi gian \u0111\u1ec3 \u0111o\u00e1n)
  function ctEq(a, b) {
    a = String(a == null ? '' : a); b = String(b == null ? '' : b);
    let r = a.length ^ b.length;
    for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return r === 0;
  }

  // ------------------------------------------------------------------ chu\u1ea9n h\u00f3a d\u1eef li\u1ec7u
  const ID_RE = /^SV\d{6}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^0\d{9}$/;
  const normId = (s) => String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase();
  const normPhone = (s) => String(s == null ? '' : s).replace(/[\s.\-()]/g, '');
  const normName = (s) => String(s == null ? '' : s).normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
  const stripAccents = (s) => normName(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd');
  const pad2 = (n) => String(n).padStart(2, '0');
  const isoDate = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  const dmyTime = (ms) => { const d = new Date(ms); return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const dmy = (iso) => (iso ? String(iso).split('-').reverse().join('/') : '');
  const addDaysIso = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoDate(d.getTime()); };
  // nh\u1eadn dd/mm/yyyy, d/m/yyyy, yyyy-mm-dd; tr\u1ea3 v\u1ec1 yyyy-mm-dd ho\u1eb7c '' n\u1ebfu kh\u00f4ng ph\u1ea3i ng\u00e0y c\u00f3 th\u1eadt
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

  const STUDY = { 'dang-hoc': '\u0110ang h\u1ecdc', 'bao-luu': 'B\u1ea3o l\u01b0u', 'thoi-hoc': 'Th\u00f4i h\u1ecdc', 'tot-nghiep': '\u0110\u00e3 t\u1ed1t nghi\u1ec7p' };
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
    text = String(text == null ? '' : text).replace(/^\ufeff/, '');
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
  const LABEL = { id: 'M\u00e3 SV', name: 'H\u1ecd v\u00e0 t\u00ean', dob: 'Ng\u00e0y sinh', email: 'Email tr\u01b0\u1eddng', phone: 'S\u1ed1 \u0111i\u1ec7n tho\u1ea1i', faculty: 'Khoa', cls: 'L\u1edbp', course: 'Kh\u00f3a h\u1ecdc', study: 'T\u00ecnh tr\u1ea1ng h\u1ecdc', cccd: 'S\u1ed1 CCCD' };

  // ------------------------------------------------------------------ d\u1eef li\u1ec7u m\u1eabu
  const NAMED_SEED = ['SV260001', 'SV260002', 'SV260003', 'SV260004', 'SV260010', 'SV260011', 'SV260014', 'SV260012', 'SV260018', 'SV260021', 'SV260033', 'SV260023', 'SV260031', 'SV260045'];
  // [m\u00e3 SV, h\u1ecd t\u00ean, gi\u1edbi t\u00ednh, khoa, l\u1edbp, t\u00ecnh tr\u1ea1ng, c\u00f3 email tr\u01b0\u1eddng, c\u00f3 S\u0110T]
  const FRESH = [
    ['SV260401', 'Nguy\u1ec5n Th\u1ecb Thu H\u00e0', 'nu', 'Kinh t\u1ebf', 'KT K26A', 'dang-hoc', 1, 1],
    ['SV260402', 'Tr\u1ea7n \u0110\u1ee9c M\u1ea1nh', 'nam', 'C\u00f4ng ngh\u1ec7 th\u00f4ng tin', 'CNTT K26B', 'dang-hoc', 1, 1],
    ['SV260403', 'L\u00ea V\u0103n T\u00f9ng', 'nam', 'S\u01b0 ph\u1ea1m', 'SP K26A', 'thoi-hoc', 1, 1],
    ['SV260404', 'Ph\u1ea1m Ng\u1ecdc \u00c1nh', 'nu', 'Ngo\u1ea1i ng\u1eef', 'NN K26A', 'dang-hoc', 0, 1],
    ['SV260405', 'H\u1ed3 Minh Qu\u00e2n', 'nam', 'Kinh t\u1ebf', 'KT K26B', 'dang-hoc', 0, 0],
    ['SV260406', '\u0110\u1eb7ng Th\u00f9y Linh', 'nu', 'K\u1ebf to\u00e1n \u2013 T\u00e0i ch\u00ednh', 'KTTC K26A', 'dang-hoc', 1, 1],
    ['SV260407', 'V\u00f5 Quang Kh\u1ea3i', 'nam', 'C\u00f4ng ngh\u1ec7 th\u00f4ng tin', 'CNTT K26A', 'dang-hoc', 1, 1],
    ['SV260408', 'B\u00f9i Th\u1ecb Mai', 'nu', 'Du l\u1ecbch \u2013 Kh\u00e1ch s\u1ea1n', 'DL K26A', 'bao-luu', 1, 1],
  ];
  // danh t\u00ednh m\u00f4 ph\u1ecfng trong chip CCCD (x\u00e1c \u0111\u1ecbnh t\u1eeb m\u00e3 SV \u0111\u1ec3 b\u1ea3n demo lu\u00f4n cho c\u00f9ng k\u1ebft qu\u1ea3)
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
  // b\u0103m s\u1eb5n c\u1ee7a m\u1eadt kh\u1ea9u d\u00f9ng th\u1eed (12345678 cho sinh vi\u00ean m\u1eabu, admin123 cho qu\u1ea3n tr\u1ecb) \u0111\u1ec3 kh\u00f4ng l\u01b0u m\u1eadt kh\u1ea9u r\u00f5
  const DEMO_AUTH = { v: 1, algo: 'PBKDF2-SHA256', iter: 120000, salt: '6b74782d64656d6f2d73762d32303236', hash: 'f1e25e5454b6eb51e8f1430c3df330669c9d6979dae3ef8b0f354ec51e21f2da', demo: true };
  const ADMIN_DEMO_AUTH = { v: 1, algo: 'PBKDF2-SHA256', iter: 120000, salt: '6b74782d64656d6f2d61646d696e2d31', hash: 'cad56fbf4607576297d93e8673588774341b7c54abb83511f5cf8d612b9db5fc', demo: true, ver: 1 };
  const DUMMY_SALT = '00112233445566778899aabbccddeeff';
  const COMMON_PW = ['12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', '12341234', '11223344', 'password', 'password1', 'matkhau', 'matkhau1', 'matkhau123', 'abc12345', 'abcd1234', 'qwerty123', 'qwertyui', 'iloveyou', 'admin123', 'admin1234', 'sinhvien', 'sinhvien1', 'kytucxa1', 'ktx12345', 'nghean123', 'dhnghean'];

  // ================================================================== kh\u1edfi t\u1ea1o m\u1ed9t phi\u00ean b\u1ea3n g\u1eafn v\u1edbi kho d\u1eef li\u1ec7u
  function create(deps) {
    const CFG = Object.assign({}, DEFAULTS, deps.config || {});
    const db = () => deps.db();
    const now = () => (deps.now ? deps.now() : Date.now());
    const save = () => { if (deps.save) deps.save(); };
    const cryptoImpl = deps.crypto || (typeof crypto !== 'undefined' ? crypto : null);
    const deviceId = () => (deps.deviceId ? deps.deviceId() : 'web');
    const actor = () => (deps.actor ? deps.actor() : 'H\u1ec7 th\u1ed1ng');

    function randomBytes(n) {
      const b = new Uint8Array(n);
      if (cryptoImpl && cryptoImpl.getRandomValues) cryptoImpl.getRandomValues(b);
      else throw new Error('Tr\u00ecnh duy\u1ec7t kh\u00f4ng h\u1ed7 tr\u1ee3 sinh s\u1ed1 ng\u1eabu nhi\u00ean an to\u00e0n.');
      return b;
    }
    const randomHex = (n) => toHex(randomBytes(n));
    // m\u00e3 6 ch\u1eef s\u1ed1 ph\u00e2n b\u1ed1 \u0111\u1ec1u (lo\u1ea1i b\u1ecf ph\u1ea7n d\u01b0 \u0111\u1ec3 kh\u00f4ng l\u1ec7ch x\u00e1c su\u1ea5t)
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

    // ---------------------------------------------------------------- gi\u1edbi h\u1ea1n t\u1ea7n su\u1ea5t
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

    // ---------------------------------------------------------------- m\u1eadt kh\u1ea9u
    const minLen = () => Math.max(8, Math.min(20, +((db().security || {}).minLen) || 8));
    function checkPassword(pw, ctx) {
      ctx = ctx || {};
      const bad = (message) => ({ ok: false, error: 'policy', message });
      if (typeof pw !== 'string' || pw.length < minLen()) return bad('M\u1eadt kh\u1ea9u c\u1ea7n t\u1ed1i thi\u1ec3u ' + minLen() + ' k\u00fd t\u1ef1.');
      if (pw.length > 128) return bad('M\u1eadt kh\u1ea9u t\u1ed1i \u0111a 128 k\u00fd t\u1ef1.');
      if (/^(.)\1+$/.test(pw)) return bad('M\u1eadt kh\u1ea9u kh\u00f4ng \u0111\u01b0\u1ee3c ch\u1ec9 l\u1eb7p l\u1ea1i m\u1ed9t k\u00fd t\u1ef1.');
      if (COMMON_PW.includes(pw.toLowerCase())) return bad('M\u1eadt kh\u1ea9u n\u00e0y qu\u00e1 ph\u1ed5 bi\u1ebfn, r\u1ea5t d\u1ec5 b\u1ecb \u0111o\u00e1n. H\u00e3y ch\u1ecdn m\u1eadt kh\u1ea9u kh\u00e1c.');
      if (/^(0123456789|1234567890|9876543210)/.test(pw) || '01234567890123456789'.includes(pw) || '98765432109876543210'.includes(pw)) return bad('M\u1eadt kh\u1ea9u kh\u00f4ng \u0111\u01b0\u1ee3c l\u00e0 d\u00e3y s\u1ed1 li\u00ean ti\u1ebfp.');
      if (ctx.id && pw.toLowerCase().includes(String(ctx.id).toLowerCase())) return bad('M\u1eadt kh\u1ea9u kh\u00f4ng \u0111\u01b0\u1ee3c ch\u1ee9a m\u00e3 sinh vi\u00ean.');
      if (ctx.name && stripAccents(ctx.name).replace(/\s/g, '').length >= 4 && stripAccents(pw).replace(/\s/g, '') === stripAccents(ctx.name).replace(/\s/g, '')) return bad('M\u1eadt kh\u1ea9u kh\u00f4ng \u0111\u01b0\u1ee3c tr\u00f9ng v\u1edbi h\u1ecd t\u00ean.');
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
      if (s.password != null) { // t\u00e0i kho\u1ea3n t\u1eeb phi\u00ean b\u1ea3n c\u0169 c\u00f2n l\u01b0u m\u1eadt kh\u1ea9u r\u00f5: so s\u00e1nh r\u1ed3i b\u0103m l\u1ea1i ngay
        const ok = ctEq(String(s.password), String(pw));
        await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl);
        if (ok) { s.auth = await makeAuth(String(pw)); delete s.password; }
        return ok;
      }
      await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl);
      return false;
    }

    // ---------------------------------------------------------------- chuy\u1ec3n \u0111\u1ed5i d\u1eef li\u1ec7u c\u0169 + d\u1eef li\u1ec7u m\u1eabu
    // ph\u1ea7n \u0111\u1ed3ng b\u1ed9: thay m\u1eadt kh\u1ea9u m\u1eb7c \u0111\u1ecbnh b\u1eb1ng b\u0103m s\u1eb5n; tr\u1ea3 v\u1ec1 Promise b\u0103m c\u00e1c m\u1eadt kh\u1ea9u c\u0169 kh\u00e1c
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
        if (!(s.gen || NAMED_SEED.includes(s.id))) { // t\u00e0i kho\u1ea3n t\u1ef1 t\u1ea1o \u1edf phi\u00ean b\u1ea3n c\u0169: ch\u01b0a li\u00ean k\u1ebft
          if (!s.verify.account) s.verify.account = { status: 'legacy' };
          return;
        }
        if (s.id === 'SV260045') { s.verify.account = { status: 'legacy' }; s.verify.identity = { status: 'none' }; return; } // minh h\u1ecda: kh\u00f4ng c\u00f3 trong danh s\u00e1ch tr\u01b0\u1eddng
        const idn = demoIdentity(s.id, s.gender);
        rows.push({ id: s.id, name: s.id === 'SV260031' ? 'Tr\u1ea7n V\u0103n Minh' : s.name, dob: idn.dob, email: s.id.toLowerCase() + '@st.dhna.edu.vn', phone: normPhone(s.phone || ''), faculty: s.faculty || '', cls: s.cls || '', course: s.course || '', study: s.id === 'SV260023' ? 'bao-luu' : 'dang-hoc', cccdHash: cccdHash(idn.cccd), cccdLast4: idn.cccd.slice(-4) });
        s.verify.account = { status: 'linked', method: 'du-lieu-mau', at: '01/09/2026 08:00' };
        const c = contractOf(s.id);
        if (s.status === 'dang-o' && c && c.status === 'cho-ban-giao') s.verify.identity = { status: 'pending', deadline: addDaysIso(isoDate(t), 3), since: dmyTime(t) };
        else if (s.status === 'dang-o') s.verify.identity = { status: 'verified', method: 'du-lieu-mau', at: (c && c.handover && c.handover.date) || '01/09/2026', by: 'D\u1eef li\u1ec7u m\u1eabu', cccdLast4: idn.cccd.slice(-4) };
        else s.verify.identity = { status: 'none' };
      });
      FRESH.forEach(([id, name, g, faculty, cls, study, hasMail, hasPhone]) => {
        const idn = demoIdentity(id, g);
        rows.push({ id, name, dob: idn.dob, email: hasMail ? id.toLowerCase() + '@st.dhna.edu.vn' : '', phone: hasPhone ? '0987' + id.slice(-6) : '', faculty, cls, course: '2026 \u2013 2030', study, cccdHash: cccdHash(idn.cccd), cccdLast4: idn.cccd.slice(-4) });
      });
      rows.forEach((r) => { d.roster.records[r.id] = { id: r.id, name: r.name, dob: r.dob, email: r.email, phone: r.phone, faculty: r.faculty, cls: r.cls, course: r.course, studyStatus: r.study, cccdHash: r.cccdHash, cccdLast4: r.cccdLast4, batch: batchId, effective, source: 'Ph\u00f2ng \u0110\u00e0o t\u1ea1o', updatedAt: dmyTime(t), history: [] }; });
      d.roster.batches.unshift({ id: batchId, provider: 'Ph\u00f2ng \u0110\u00e0o t\u1ea1o (d\u1eef li\u1ec7u m\u1eabu)', effective, importedAt: dmyTime(t), by: 'H\u1ec7 th\u1ed1ng', count: rows.length, added: rows.length, changed: 0, checksum: sha256Hex(JSON.stringify(rows.map((r) => [r.id, r.name, r.dob, r.study]))), note: 'Danh s\u00e1ch m\u1eabu cho b\u1ea3n demo, g\u1ed3m ' + FRESH.length + ' sinh vi\u00ean ch\u01b0a k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n.' });
      audit('roster-seed', { by: 'H\u1ec7 th\u1ed1ng', count: rows.length, batch: batchId });
      save();
      return true;
    }

    // ---------------------------------------------------------------- tr\u1ea1ng th\u00e1i x\u00e1c minh
    function status(sid) {
      const s = student(sid); const rec = rosterOf(sid);
      const v = (s && s.verify) || {};
      const account = linked(s) ? Object.assign({ state: 'linked' }, v.account) : hasPassword(s) ? { state: 'legacy' } : { state: 'none' };
      let roster;
      if (!rec) roster = { state: 'not-found' };
      else {
        const diffs = [];
        if (s && normName(s.name) !== normName(rec.name)) diffs.push({ field: 'name', label: 'H\u1ecd v\u00e0 t\u00ean', mine: s.name, school: rec.name, accentOnly: stripAccents(s.name) === stripAccents(rec.name) });
        const state = rec.studyStatus !== 'dang-hoc' ? 'inactive' : diffs.length ? 'mismatch' : 'matched';
        roster = { state, rec, diffs, studyLabel: STUDY[rec.studyStatus] || rec.studyStatus };
      }
      const idv = v.identity || { status: 'none' };
      const identity = Object.assign({}, idv, { state: idv.status || 'none' });
      if (identity.state === 'pending' && idv.deadline && isoDate(now()) > idv.deadline) identity.overdue = true;
      const reasons = [];
      if (account.state === 'legacy') reasons.push('T\u00e0i kho\u1ea3n t\u1ea1o \u1edf h\u1ec7 th\u1ed1ng c\u0169, ch\u01b0a li\u00ean k\u1ebft v\u1edbi danh s\u00e1ch sinh vi\u00ean c\u1ee7a tr\u01b0\u1eddng. Sinh vi\u00ean c\u1ea7n k\u00edch ho\u1ea1t l\u1ea1i qua email tr\u01b0\u1eddng.');
      else if (account.state === 'none') reasons.push('Sinh vi\u00ean ch\u01b0a k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n qua k\u00eanh li\u00ean h\u1ec7 ch\u00ednh th\u1ee9c c\u1ee7a tr\u01b0\u1eddng.');
      if (roster.state === 'not-found') reasons.push('M\u00e3 sinh vi\u00ean kh\u00f4ng c\u00f3 trong danh s\u00e1ch chu\u1ea9n c\u1ee7a tr\u01b0\u1eddng.');
      else if (roster.state === 'inactive') reasons.push('T\u01b0 c\u00e1ch sinh vi\u00ean theo ngu\u1ed3n tr\u01b0\u1eddng: ' + roster.studyLabel + '. Ch\u1ec9 sinh vi\u00ean \u0111ang h\u1ecdc \u0111\u01b0\u1ee3c x\u00e9t l\u01b0u tr\u00fa.');
      else if (roster.state === 'mismatch') reasons.push('Th\u00f4ng tin tr\u00ean t\u00e0i kho\u1ea3n kh\u00e1c ngu\u1ed3n c\u1ee7a tr\u01b0\u1eddng (' + roster.diffs.map((x) => x.label).join(', ') + ').');
      return { sid, account, roster, identity, eligible: reasons.length === 0, reasons };
    }
    const canApply = (sid) => { const st = status(sid); return { ok: st.eligible, reasons: st.reasons, status: st }; };
    function canApprove(app) {
      if (!app) return { ok: false, reasons: ['Kh\u00f4ng t\u00ecm th\u1ea5y h\u1ed3 s\u01a1.'] };
      if (app.kind === 'checkout') return { ok: true, reasons: [] }; // tr\u1ea3 ph\u00f2ng kh\u00f4ng bao gi\u1edd b\u1ecb ch\u1eb7n
      return canApply(app.student);
    }
    const identityOk = (sid) => { const s = student(sid); return !!(s && s.verify && s.verify.identity && s.verify.identity.status === 'verified'); };

    // c\u00e1n b\u1ed9 ch\u1ea5p nh\u1eadn th\u00f4ng tin c\u1ee7a tr\u01b0\u1eddng khi t\u00e0i kho\u1ea3n kh\u00e1c ngu\u1ed3n (v\u00ed d\u1ee5 h\u1ecd t\u00ean)
    function adoptRoster(sid, by) {
      const s = student(sid); const rec = rosterOf(sid);
      if (!s || !rec) return { ok: false, message: 'Kh\u00f4ng t\u00ecm th\u1ea5y h\u1ed3 s\u01a1 \u0111\u1ec3 c\u1eadp nh\u1eadt.' };
      const before = { name: s.name, faculty: s.faculty, cls: s.cls };
      s.name = rec.name; if (rec.faculty) s.faculty = rec.faculty; if (rec.cls) s.cls = rec.cls; if (rec.course) s.course = rec.course;
      audit('adopt-roster', { by: by || actor(), target: sid, before: before.name, after: rec.name });
      save();
      return { ok: true };
    }

    // ---------------------------------------------------------------- t\u00ecm t\u00e0i kho\u1ea3n theo th\u00f4ng tin \u0111\u0103ng nh\u1eadp
    function findByLogin(raw) {
      raw = String(raw == null ? '' : raw).trim(); if (!raw) return null;
      const id = normId(raw);
      if (ID_RE.test(id)) return student(id);
      const e = raw.toLowerCase();
      const recs = ensureState().roster.records;
      // \u01b0u ti\u00ean email tr\u01b0\u1eddng trong danh s\u00e1ch chu\u1ea9n: t\u00e0i kho\u1ea3n c\u0169 t\u1ef1 khai kh\u00f4ng th\u1ec3 "gi\u00e0nh" email tr\u01b0\u1eddng c\u1ee7a ng\u01b0\u1eddi kh\u00e1c
      const owner = Object.keys(recs).find((id) => recs[id].email && recs[id].email.toLowerCase() === e);
      if (owner) return student(owner);
      return students().find((s) => s.email && s.email.toLowerCase() === e) || null;
    }

    // ---------------------------------------------------------------- m\u00e3 x\u00e1c nh\u1eadn (k\u00edch ho\u1ea1t / \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u)
    const GENERIC = {
      activate: 'N\u1ebfu m\u00e3 sinh vi\u00ean c\u00f3 trong danh s\u00e1ch c\u1ee7a tr\u01b0\u1eddng, m\u00e3 k\u00edch ho\u1ea1t \u0111\u00e3 \u0111\u01b0\u1ee3c g\u1eedi t\u1edbi email tr\u01b0\u1eddng (ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1 nh\u1eadp h\u1ecdc) c\u1ee7a sinh vi\u00ean \u0111\u00f3. M\u00e3 c\u00f3 hi\u1ec7u l\u1ef1c 10 ph\u00fat.',
      reset: 'N\u1ebfu th\u00f4ng tin kh\u1edbp v\u1edbi m\u1ed9t t\u00e0i kho\u1ea3n \u0111\u00e3 k\u00edch ho\u1ea1t, m\u00e3 \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u \u0111\u00e3 \u0111\u01b0\u1ee3c g\u1eedi t\u1edbi email tr\u01b0\u1eddng (ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i trong h\u1ed3 s\u01a1) c\u1ee7a t\u00e0i kho\u1ea3n \u0111\u00f3. M\u00e3 c\u00f3 hi\u1ec7u l\u1ef1c 10 ph\u00fat.',
    };
    function issueToken(purpose, sid, ch, force) {
      const d = ensureState(); const t = now();
      // gi\u1edbi h\u1ea1n theo t\u1eebng sinh vi\u00ean (d\u00f9 nh\u1eadp m\u00e3 SV, email tr\u01b0\u1eddng hay email c\u00e1 nh\u00e2n): kh\u00f4ng g\u1eedi th\u00eam nh\u01b0ng v\u1eabn tr\u1ea3 l\u1eddi chung
      if (!force && !rateHit('sid-' + purpose, sid, 3600e3, CFG.maxSendsPerHour).ok) { audit('rate-limit', { purpose, scope: 'sinh vi\u00ean', target: sid }); return false; }
      const code = randomCode6(); const id = randomHex(16);
      d.xmTokens.forEach((x) => { if (x.sid === sid && x.purpose === purpose && !x.usedAt && !x.revokedAt) x.revokedAt = t; });
      d.xmTokens = d.xmTokens.filter((x) => t - x.createdAt < 24 * 3600e3);
      d.xmTokens.push({ id, purpose, sid, codeHash: sha256Hex('code|' + id + '|' + code), createdAt: t, expiresAt: t + CFG.codeTtlMs, attempts: 0, channel: ch.type, to: maskCh(ch) });
      const title = purpose === 'activate' ? 'M\u00e3 k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n K\u00fd t\u00fac x\u00e1' : 'M\u00e3 \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u K\u00fd t\u00fac x\u00e1';
      deliver({ to: ch.to, channel: ch.type, purpose, subject: title, code,
        body: (purpose === 'activate' ? 'M\u00e3 k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n c\u1ed5ng K\u00fd t\u00fac x\u00e1 cho m\u00e3 sinh vi\u00ean ' + sid : 'M\u00e3 \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u t\u00e0i kho\u1ea3n ' + sid) + ' l\u00e0 ' + code + '. M\u00e3 c\u00f3 hi\u1ec7u l\u1ef1c 10 ph\u00fat v\u00e0 ch\u1ec9 d\u00f9ng \u0111\u01b0\u1ee3c m\u1ed9t l\u1ea7n. Kh\u00f4ng chia s\u1ebb m\u00e3 n\u00e0y cho b\u1ea5t k\u1ef3 ai, k\u1ec3 c\u1ea3 ng\u01b0\u1eddi t\u1ef1 x\u01b0ng l\u00e0 c\u00e1n b\u1ed9 K\u00fd t\u00fac x\u00e1.' });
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
        if (!ID_RE.test(sid)) return { ok: false, error: 'format', message: 'M\u00e3 sinh vi\u00ean g\u1ed3m \u201cSV\u201d v\u00e0 6 ch\u1eef s\u1ed1, v\u00ed d\u1ee5 SV260401.' };
      } else if (!ID_RE.test(normId(raw)) && !EMAIL_RE.test(raw)) return { ok: false, error: 'format', message: 'Nh\u1eadp m\u00e3 sinh vi\u00ean (SV v\u00e0 6 ch\u1eef s\u1ed1) ho\u1eb7c email.' };
      pruneRate();
      const key = purpose + ':' + (sid || (ID_RE.test(normId(raw)) ? normId(raw) : raw.toLowerCase()));
      const dev = rateHit('dev-' + purpose, deviceId(), 3600e3, CFG.maxDeviceRequestsPerHour);
      if (!dev.ok) { audit('rate-limit', { purpose, scope: 'thi\u1ebft b\u1ecb' }); save(); return { ok: false, error: 'rate', retryIn: dev.retryIn, message: 'Thi\u1ebft b\u1ecb n\u00e0y \u0111\u00e3 g\u1eedi qu\u00e1 nhi\u1ec1u y\u00eau c\u1ea7u. Vui l\u00f2ng th\u1eed l\u1ea1i sau ' + Math.ceil(dev.retryIn / 60) + ' ph\u00fat.' }; }
      const cd = d.xmRate['cd:' + key];
      if (cd && t - cd.last < CFG.resendCooldownMs) { save(); const w = Math.ceil((CFG.resendCooldownMs - (t - cd.last)) / 1000); return { ok: true, throttled: true, retryIn: w, message: GENERIC[purpose] + ' B\u1ea1n c\u00f3 th\u1ec3 y\u00eau c\u1ea7u g\u1eedi l\u1ea1i sau ' + w + ' gi\u00e2y.' }; }
      const hour = rateHit('hour', key, 3600e3, CFG.maxSendsPerHour);
      if (!hour.ok) { audit('rate-limit', { purpose, scope: 'm\u00e3 sinh vi\u00ean', target: sid || null }); save(); return { ok: false, error: 'rate', retryIn: hour.retryIn, message: '\u0110\u00e3 g\u1eedi qu\u00e1 nhi\u1ec1u m\u00e3 cho th\u00f4ng tin n\u00e0y trong 1 gi\u1edd. Vui l\u00f2ng th\u1eed l\u1ea1i sau ' + Math.ceil(hour.retryIn / 60) + ' ph\u00fat.' }; }
      d.xmRate['cd:' + key] = { last: t };
      if (purpose === 'activate') {
        const rec = rosterOf(sid); const s = student(sid);
        if (!rec) audit('code-unknown', { purpose, target: sid });
        else if (linked(s)) {
          const ch = channelOf(rec);
          if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'T\u00e0i kho\u1ea3n K\u00fd t\u00fac x\u00e1 \u0111\u00e3 \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t', body: 'C\u00f3 ng\u01b0\u1eddi v\u1eeba y\u00eau c\u1ea7u k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n c\u1ed5ng K\u00fd t\u00fac x\u00e1 v\u1edbi m\u00e3 sinh vi\u00ean ' + sid + '. T\u00e0i kho\u1ea3n n\u00e0y \u0111\u00e3 \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t tr\u01b0\u1edbc \u0111\u00f3 n\u00ean kh\u00f4ng c\u00f3 m\u00e3 m\u1edbi. N\u1ebfu b\u1ea1n qu\u00ean m\u1eadt kh\u1ea9u, h\u00e3y d\u00f9ng ch\u1ee9c n\u0103ng Qu\u00ean m\u1eadt kh\u1ea9u. N\u1ebfu kh\u00f4ng ph\u1ea3i b\u1ea1n y\u00eau c\u1ea7u, h\u00e3y b\u00e1o Ban qu\u1ea3n l\u00fd K\u00fd t\u00fac x\u00e1.' });
          audit('code-already', { purpose, target: sid });
        } else if (rec.studyStatus === 'thoi-hoc' || rec.studyStatus === 'tot-nghiep') {
          const ch = channelOf(rec);
          if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'Kh\u00f4ng th\u1ec3 k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n K\u00fd t\u00fac x\u00e1', body: 'Theo danh s\u00e1ch c\u1ee7a tr\u01b0\u1eddng, m\u00e3 sinh vi\u00ean ' + sid + ' c\u00f3 t\u00ecnh tr\u1ea1ng "' + STUDY[rec.studyStatus] + '" n\u00ean kh\u00f4ng th\u1ec3 k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n K\u00fd t\u00fac x\u00e1. N\u1ebfu th\u00f4ng tin ch\u01b0a \u0111\u00fang, vui l\u00f2ng li\u00ean h\u1ec7 Ph\u00f2ng \u0110\u00e0o t\u1ea1o.' });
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
    const BADCODE = 'M\u00e3 x\u00e1c nh\u1eadn kh\u00f4ng \u0111\u00fang ho\u1eb7c \u0111\u00e3 h\u1ebft h\u1ea1n. Ki\u1ec3m tra th\u01b0 m\u1edbi nh\u1ea5t, ho\u1eb7c y\u00eau c\u1ea7u g\u1eedi m\u00e3 m\u1edbi.';
    function verifyCode(purpose, input, code) {
      const d = ensureState(); const t = now();
      code = String(code == null ? '' : code).replace(/\s/g, '');
      if (!/^\d{6}$/.test(code)) return { ok: false, error: 'format', message: 'M\u00e3 x\u00e1c nh\u1eadn g\u1ed3m 6 ch\u1eef s\u1ed1.' };
      const dev = rateHit('verify-dev', deviceId(), 15 * 60e3, CFG.maxDeviceVerifyPer15m);
      if (!dev.ok) { audit('rate-limit', { purpose, scope: 'nh\u1eadp m\u00e3' }); save(); return { ok: false, error: 'rate', retryIn: dev.retryIn, message: 'B\u1ea1n \u0111\u00e3 nh\u1eadp m\u00e3 qu\u00e1 nhi\u1ec1u l\u1ea7n. Vui l\u00f2ng th\u1eed l\u1ea1i sau ' + Math.ceil(dev.retryIn / 60) + ' ph\u00fat.' }; }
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
      if (!tok) return { ok: false, error: 'ticket', message: 'Phi\u00ean k\u00edch ho\u1ea1t \u0111\u00e3 h\u1ebft h\u1ea1n ho\u1eb7c \u0111\u00e3 \u0111\u01b0\u1ee3c d\u00f9ng. Vui l\u00f2ng l\u00e0m l\u1ea1i t\u1eeb \u0111\u1ea7u.' };
      const rec = rosterOf(tok.sid);
      if (!rec) return { ok: false, error: 'ticket', message: 'Kh\u00f4ng c\u00f2n t\u00ecm th\u1ea5y m\u00e3 sinh vi\u00ean trong danh s\u00e1ch c\u1ee7a tr\u01b0\u1eddng.' };
      const pol = checkPassword(password, { id: tok.sid, name: rec.name });
      if (!pol.ok) return pol;
      const auth = await makeAuth(password);
      // ki\u1ec3m tra l\u1ea1i sau b\u01b0\u1edbc b\u0103m b\u1ea5t \u0111\u1ed3ng b\u1ed9 (tr\u1ea1ng th\u00e1i c\u00f3 th\u1ec3 \u0111\u00e3 \u0111\u1ed5i)
      if (!takeTicket('activate', ticket)) return { ok: false, error: 'ticket', message: 'Phi\u00ean k\u00edch ho\u1ea1t \u0111\u00e3 h\u1ebft h\u1ea1n ho\u1eb7c \u0111\u00e3 \u0111\u01b0\u1ee3c d\u00f9ng. Vui l\u00f2ng l\u00e0m l\u1ea1i t\u1eeb \u0111\u1ea7u.' };
      const d = ensureState(); const t = now();
      let s = student(tok.sid);
      if (linked(s)) { tok.usedAt = t; save(); return { ok: false, error: 'already', message: 'T\u00e0i kho\u1ea3n \u0111\u00e3 \u0111\u01b0\u1ee3c k\u00edch ho\u1ea1t. H\u00e3y \u0111\u0103ng nh\u1eadp ho\u1eb7c d\u00f9ng Qu\u00ean m\u1eadt kh\u1ea9u.' }; }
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
      if (!tok) return { ok: false, error: 'ticket', message: 'Phi\u00ean \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u \u0111\u00e3 h\u1ebft h\u1ea1n ho\u1eb7c \u0111\u00e3 \u0111\u01b0\u1ee3c d\u00f9ng. Vui l\u00f2ng l\u00e0m l\u1ea1i t\u1eeb \u0111\u1ea7u.' };
      const s = student(tok.sid);
      if (!s) return { ok: false, error: 'ticket', message: 'Kh\u00f4ng t\u00ecm th\u1ea5y t\u00e0i kho\u1ea3n.' };
      const pol = checkPassword(password, { id: s.id, name: s.name });
      if (!pol.ok) return pol;
      const auth = await makeAuth(password);
      if (!takeTicket('reset', ticket)) return { ok: false, error: 'ticket', message: 'Phi\u00ean \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u \u0111\u00e3 h\u1ebft h\u1ea1n ho\u1eb7c \u0111\u00e3 \u0111\u01b0\u1ee3c d\u00f9ng. Vui l\u00f2ng l\u00e0m l\u1ea1i t\u1eeb \u0111\u1ea7u.' };
      const t = now();
      s.auth = auth; delete s.password; s.authVer = (s.authVer || 1) + 1; tok.usedAt = t;
      clearFails('student:' + s.id);
      const ch = channelOf(rosterOf(s.id));
      if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'M\u1eadt kh\u1ea9u K\u00fd t\u00fac x\u00e1 v\u1eeba \u0111\u01b0\u1ee3c thay \u0111\u1ed5i', body: 'M\u1eadt kh\u1ea9u t\u00e0i kho\u1ea3n ' + s.id + ' v\u1eeba \u0111\u01b0\u1ee3c \u0111\u1eb7t l\u1ea1i l\u00fac ' + dmyTime(t) + '. M\u1ecdi phi\u00ean \u0111\u0103ng nh\u1eadp c\u0169 \u0111\u00e3 b\u1ecb \u0111\u0103ng xu\u1ea5t. N\u1ebfu kh\u00f4ng ph\u1ea3i b\u1ea1n, h\u00e3y li\u00ean h\u1ec7 Ban qu\u1ea3n l\u00fd K\u00fd t\u00fac x\u00e1 ngay.' });
      audit('password-reset', { target: s.id });
      save();
      return { ok: true, sid: s.id };
    }

    // ---------------------------------------------------------------- \u0111\u0103ng nh\u1eadp
    async function login(role, idInput, pw) {
      const d = ensureState();
      const raw = String(idInput == null ? '' : idInput).trim();
      if (!raw || !pw) return { ok: false, error: 'empty', message: 'Vui l\u00f2ng nh\u1eadp \u0111\u1ea7y \u0111\u1ee7 t\u00e0i kho\u1ea3n v\u00e0 m\u1eadt kh\u1ea9u.' };
      const lockAfter = Math.max(3, Math.min(10, +((d.security || {}).lockAfter) || 5));
      const inKey = role + '-in:' + (ID_RE.test(normId(raw)) ? normId(raw) : raw.toLowerCase());
      let acctKey = null, target = null;
      if (role === 'admin') { if (['admin', 'quanly@dhna.edu.vn'].includes(raw.toLowerCase())) { target = d.adminAuth; acctKey = 'admin:admin'; } }
      else { target = findByLogin(raw); acctKey = target ? 'student:' + target.id : null; }
      const left = Math.max(lockLeft(inKey), lockLeft(acctKey));
      if (left) return { ok: false, error: 'locked', retryIn: left, message: '\u0110\u0103ng nh\u1eadp sai qu\u00e1 nhi\u1ec1u l\u1ea7n. T\u00e0i kho\u1ea3n t\u1ea1m kh\u00f3a, vui l\u00f2ng th\u1eed l\u1ea1i sau ' + Math.ceil(left / 60) + ' ph\u00fat' + (role === 'student' ? ' ho\u1eb7c d\u00f9ng Qu\u00ean m\u1eadt kh\u1ea9u.' : '.') };
      let ok;
      if (role === 'admin') ok = target ? await verifyAuth(target, pw) : (await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl), false);
      else ok = target ? await verifyStudentPw(target, pw) : (await pbkdf2Hex(String(pw), DUMMY_SALT, CFG.pbkdf2Iter, cryptoImpl), false);
      if (!ok) {
        failOnce(inKey, lockAfter); failOnce(acctKey, lockAfter);
        audit('login-fail', { role, target: role === 'admin' ? (target ? 'admin' : null) : (target ? target.id : null) });
        save();
        return { ok: false, error: 'bad', message: role === 'admin' ? 'T\u00ean \u0111\u0103ng nh\u1eadp ho\u1eb7c m\u1eadt kh\u1ea9u kh\u00f4ng \u0111\u00fang.' : 'M\u00e3 sinh vi\u00ean/email ho\u1eb7c m\u1eadt kh\u1ea9u kh\u00f4ng \u0111\u00fang.' };
      }
      clearFails(inKey); clearFails(acctKey);
      audit('login-ok', { role, target: role === 'admin' ? 'admin' : target.id, by: role === 'admin' ? 'Qu\u1ea3n tr\u1ecb vi\u00ean' : target.id });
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
      if (!s) return { ok: false, message: 'Kh\u00f4ng t\u00ecm th\u1ea5y t\u00e0i kho\u1ea3n.' };
      const left = lockLeft('student:' + sid);
      if (left) return { ok: false, error: 'locked', message: 'T\u00e0i kho\u1ea3n \u0111ang t\u1ea1m kh\u00f3a do nh\u1eadp sai nhi\u1ec1u l\u1ea7n. Th\u1eed l\u1ea1i sau ' + Math.ceil(left / 60) + ' ph\u00fat.' };
      if (!(await verifyStudentPw(s, oldPw))) { failOnce('student:' + sid, Math.max(3, Math.min(10, +((db().security || {}).lockAfter) || 5))); save(); return { ok: false, error: 'bad', message: 'M\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i kh\u00f4ng \u0111\u00fang.' }; }
      if (oldPw === newPw) return { ok: false, error: 'policy', message: 'M\u1eadt kh\u1ea9u m\u1edbi ph\u1ea3i kh\u00e1c m\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i.' };
      const pol = checkPassword(newPw, { id: s.id, name: s.name }); if (!pol.ok) return pol;
      s.auth = await makeAuth(newPw); delete s.password; s.authVer = (s.authVer || 1) + 1;
      const ch = channelOf(rosterOf(sid));
      if (ch) deliver({ to: ch.to, channel: ch.type, purpose: 'notice', subject: 'M\u1eadt kh\u1ea9u K\u00fd t\u00fac x\u00e1 v\u1eeba \u0111\u01b0\u1ee3c thay \u0111\u1ed5i', body: 'M\u1eadt kh\u1ea9u t\u00e0i kho\u1ea3n ' + sid + ' v\u1eeba \u0111\u01b0\u1ee3c \u0111\u1ed5i l\u00fac ' + dmyTime(now()) + '. N\u1ebfu kh\u00f4ng ph\u1ea3i b\u1ea1n, h\u00e3y d\u00f9ng Qu\u00ean m\u1eadt kh\u1ea9u v\u00e0 b\u00e1o Ban qu\u1ea3n l\u00fd K\u00fd t\u00fac x\u00e1.' });
      audit('password-changed', { target: sid, by: sid });
      save();
      return { ok: true, authVer: s.authVer };
    }
    async function adminChangePassword(oldPw, newPw) {
      const d = ensureState();
      if (!(await verifyAuth(d.adminAuth, oldPw))) { audit('admin-password-fail', {}); save(); return { ok: false, message: 'M\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i kh\u00f4ng \u0111\u00fang.' }; }
      if (typeof newPw !== 'string' || newPw.length < Math.max(10, minLen())) return { ok: false, message: 'M\u1eadt kh\u1ea9u qu\u1ea3n tr\u1ecb c\u1ea7n t\u1ed1i thi\u1ec3u ' + Math.max(10, minLen()) + ' k\u00fd t\u1ef1.' };
      const pol = checkPassword(newPw, { id: 'admin' }); if (!pol.ok) return pol;
      d.adminAuth = Object.assign(await makeAuth(newPw), { ver: (d.adminAuth.ver || 1) + 1 });
      audit('admin-password-changed', { by: 'Qu\u1ea3n tr\u1ecb vi\u00ean' });
      save();
      return { ok: true, authVer: d.adminAuth.ver };
    }
    // c\u00e1n b\u1ed9 kh\u00f4ng \u0111\u1eb7t m\u1eadt kh\u1ea9u h\u1ed9: ch\u1ec9 g\u1eedi m\u00e3 \u0111\u1eb7t l\u1ea1i t\u1edbi k\u00eanh ch\u00ednh th\u1ee9c v\u00e0 \u0111\u0103ng xu\u1ea5t c\u00e1c phi\u00ean c\u0169
    function adminSendReset(sid) {
      const s = student(sid); const rec = rosterOf(sid);
      if (!s || !hasPassword(s)) return { ok: false, message: 'Sinh vi\u00ean ch\u01b0a k\u00edch ho\u1ea1t t\u00e0i kho\u1ea3n.' };
      const ch = channelOf(rec);
      if (!ch) return { ok: false, message: 'Danh s\u00e1ch c\u1ee7a tr\u01b0\u1eddng ch\u01b0a c\u00f3 email ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i c\u1ee7a sinh vi\u00ean n\u00e0y. H\u00e3y h\u1eb9n sinh vi\u00ean \u0111\u1ebfn l\u00e0m th\u1ee7 t\u1ee5c tr\u1ef1c ti\u1ebfp.' };
      issueToken('reset', sid, ch, true);
      s.authVer = (s.authVer || 1) + 1;
      audit('admin-reset-sent', { target: sid, by: actor() });
      save();
      return { ok: true, to: maskCh(ch) };
    }

    // ---------------------------------------------------------------- gi\u1eef ch\u1ed7 v\u00e0 \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng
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
      if (!s) return { ok: false, error: 'input', reasons: ['Kh\u00f4ng t\u00ecm th\u1ea5y sinh vi\u00ean.'] };
      if (!rec) return { ok: false, error: 'input', reasons: ['Sinh vi\u00ean kh\u00f4ng c\u00f3 trong danh s\u00e1ch chu\u1ea9n c\u1ee7a tr\u01b0\u1eddng n\u00ean kh\u00f4ng th\u1ec3 \u0111\u1ed1i chi\u1ebfu. Chuy\u1ec3n Ph\u00f2ng \u0110\u00e0o t\u1ea1o x\u00e1c nh\u1eadn.'] };
      s.verify = s.verify || {};
      if (s.verify.identity && s.verify.identity.status === 'verified') return { ok: true, already: true };
      const cccd = String(input.cccd == null ? '' : input.cccd).replace(/\s/g, '');
      const name = String(input.name == null ? '' : input.name);
      const dob = parseDate(input.dob);
      if (!/^\d{12}$/.test(cccd)) return { ok: false, error: 'input', reasons: ['S\u1ed1 CCCD g\u1ed3m \u0111\u00fang 12 ch\u1eef s\u1ed1.'] };
      if (!normName(name)) return { ok: false, error: 'input', reasons: ['Nh\u1eadp h\u1ecd t\u00ean \u0111\u1ecdc \u0111\u01b0\u1ee3c t\u1eeb chip CCCD.'] };
      if (!dob) return { ok: false, error: 'input', reasons: ['Ng\u00e0y sinh kh\u00f4ng h\u1ee3p l\u1ec7.'] };
      const steps = [];
      if (!input.chipOk) steps.push('Ch\u01b0a x\u00e1c nh\u1eadn chip CCCD \u0111\u1ecdc \u0111\u01b0\u1ee3c v\u00e0 ch\u1eef k\u00fd s\u1ed1 h\u1ee3p l\u1ec7.');
      if (!input.faceOk) steps.push('Ch\u01b0a x\u00e1c nh\u1eadn khu\u00f4n m\u1eb7t ng\u01b0\u1eddi nh\u1eadn ph\u00f2ng kh\u1edbp \u1ea3nh l\u01b0u trong chip.');
      if (steps.length) return { ok: false, error: 'incomplete', reasons: steps };
      const problems = [], warnings = [];
      if (rec.cccdHash) { if (!ctEq(cccdHash(cccd), rec.cccdHash)) problems.push('S\u1ed1 CCCD kh\u00f4ng kh\u1edbp v\u1edbi h\u1ed3 s\u01a1 c\u1ee7a tr\u01b0\u1eddng.'); }
      else warnings.push('Danh s\u00e1ch c\u1ee7a tr\u01b0\u1eddng ch\u01b0a c\u00f3 s\u1ed1 CCCD, ch\u1ec9 \u0111\u1ed1i chi\u1ebfu \u0111\u01b0\u1ee3c h\u1ecd t\u00ean v\u00e0 ng\u00e0y sinh.');
      if (normName(name) !== normName(rec.name)) problems.push(stripAccents(name) === stripAccents(rec.name) ? 'H\u1ecd t\u00ean tr\u00ean chip kh\u00e1c d\u1ea5u so v\u1edbi h\u1ed3 s\u01a1 c\u1ee7a tr\u01b0\u1eddng (' + rec.name + ').' : 'H\u1ecd t\u00ean tr\u00ean chip kh\u00f4ng kh\u1edbp v\u1edbi h\u1ed3 s\u01a1 c\u1ee7a tr\u01b0\u1eddng.');
      if (rec.dob && dob !== rec.dob) problems.push('Ng\u00e0y sinh tr\u00ean chip kh\u00f4ng kh\u1edbp v\u1edbi h\u1ed3 s\u01a1 c\u1ee7a tr\u01b0\u1eddng.');
      if (rec.studyStatus !== 'dang-hoc') problems.push('T\u01b0 c\u00e1ch sinh vi\u00ean theo ngu\u1ed3n tr\u01b0\u1eddng: ' + (STUDY[rec.studyStatus] || rec.studyStatus) + '.');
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
    // h\u1ee7y gi\u1eef ch\u1ed7 khi qu\u00e1 h\u1ea1n nh\u1eadn ph\u00f2ng (giao di\u1ec7n g\u1ecdi tr\u1ea3 ph\u00f2ng \u0111\u1ec3 gi\u1ea3i ph\u00f3ng gi\u01b0\u1eddng)
    function cancelHold(sid, reason, by) {
      const s = student(sid); if (!s) return { ok: false };
      s.verify = s.verify || {};
      s.verify.identity = { status: 'none', cancelled: dmyTime(now()), reason: reason || '' };
      audit('hold-cancelled', { target: sid, reason: reason || '', by: by || actor() });
      save();
      return { ok: true };
    }

    // ---------------------------------------------------------------- nh\u1eadp danh s\u00e1ch chu\u1ea9n
    function previewRoster(text) {
      const d = ensureState();
      const { rows } = parseCsv(text);
      const errors = [], warnings = [], valid = [];
      if (!rows.length) return { errors: [{ line: 0, msg: 'T\u1ec7p kh\u00f4ng c\u00f3 d\u1eef li\u1ec7u.' }], warnings, valid, diff: { added: [], changed: [], same: 0 }, cols: [] };
      if (rows.length > 20001) return { errors: [{ line: 0, msg: 'T\u1ec7p c\u00f3 h\u01a1n 20.000 d\u00f2ng, h\u00e3y chia nh\u1ecf.' }], warnings, valid, diff: { added: [], changed: [], same: 0 }, cols: [] };
      // nh\u1eadn di\u1ec7n d\u00f2ng ti\u00eau \u0111\u1ec1
      const keyOf = (h) => { const k = stripAccents(h).replace(/[^a-z0-9]/g, ''); return COLS.find((c) => HEAD[c].includes(k)) || null; };
      const headKeys = rows[0].cells.map(keyOf);
      let map, body;
      if (headKeys.includes('id')) { map = headKeys; body = rows.slice(1); }
      else if (ID_RE.test(normId(rows[0].cells[0]))) { map = COLS.slice(0, rows[0].cells.length); body = rows; warnings.push('T\u1ec7p kh\u00f4ng c\u00f3 d\u00f2ng ti\u00eau \u0111\u1ec1: \u0111\u1ecdc theo th\u1ee9 t\u1ef1 c\u1ed9t ' + COLS.map((c) => LABEL[c]).join(', ') + '.'); }
      else return { errors: [{ line: rows[0].line, msg: 'Kh\u00f4ng nh\u1eadn ra c\u1ed9t \u201cM\u00e3 SV\u201d. D\u00f2ng \u0111\u1ea7u c\u1ea7n l\u00e0 ti\u00eau \u0111\u1ec1, v\u00ed d\u1ee5: ma_sv, ho_ten, ngay_sinh, email, sdt, khoa, lop, khoa_hoc, tinh_trang, cccd.' }], warnings, valid, diff: { added: [], changed: [], same: 0 }, cols: [] };
      const cols = COLS.filter((c) => map.includes(c));
      if (!cols.includes('name')) errors.push({ line: rows[0].line, msg: 'Thi\u1ebfu c\u1ed9t \u201cH\u1ecd v\u00e0 t\u00ean\u201d.' });
      if (!cols.includes('study')) warnings.push('T\u1ec7p kh\u00f4ng c\u00f3 c\u1ed9t t\u00ecnh tr\u1ea1ng h\u1ecdc: m\u1ecdi sinh vi\u00ean trong t\u1ec7p \u0111\u01b0\u1ee3c coi l\u00e0 \u201c\u0110ang h\u1ecdc\u201d.');
      if (!cols.includes('email') && !cols.includes('phone')) warnings.push('T\u1ec7p kh\u00f4ng c\u00f3 email ho\u1eb7c s\u1ed1 \u0111i\u1ec7n tho\u1ea1i: sinh vi\u00ean s\u1ebd kh\u00f4ng nh\u1eadn \u0111\u01b0\u1ee3c m\u00e3 k\u00edch ho\u1ea1t.');
      if (!cols.includes('cccd')) warnings.push('T\u1ec7p kh\u00f4ng c\u00f3 s\u1ed1 CCCD: khi nh\u1eadn ph\u00f2ng ch\u1ec9 \u0111\u1ed1i chi\u1ebfu \u0111\u01b0\u1ee3c h\u1ecd t\u00ean v\u00e0 ng\u00e0y sinh.');
      if (errors.length) return { errors, warnings, valid, diff: { added: [], changed: [], same: 0 }, cols };
      const seen = new Map(), seenMail = new Map(), seenCccd = new Map();
      body.forEach(({ line, cells }) => {
        const v = {}; map.forEach((c, i) => { if (c) v[c] = String(cells[i] == null ? '' : cells[i]).trim(); });
        const errs = [];
        const id = normId(v.id);
        if (!ID_RE.test(id)) errs.push('m\u00e3 SV \u201c' + (v.id || '') + '\u201d kh\u00f4ng \u0111\u00fang d\u1ea1ng SV + 6 ch\u1eef s\u1ed1');
        const name = String(v.name || '').normalize('NFC').replace(/\s+/g, ' ').trim();
        if (!name || name.length > 80 || /[0-9<>{}[\]@#$%^*=+|\\]/.test(name)) errs.push('h\u1ecd t\u00ean tr\u1ed1ng ho\u1eb7c c\u00f3 k\u00fd t\u1ef1 kh\u00f4ng h\u1ee3p l\u1ec7');
        let dob = '';
        if (v.dob) { dob = parseDate(v.dob); const y = +dob.slice(0, 4); if (!dob || y < 1950 || y > 2015) errs.push('ng\u00e0y sinh \u201c' + v.dob + '\u201d kh\u00f4ng h\u1ee3p l\u1ec7'); }
        const email = (v.email || '').toLowerCase();
        if (email && !EMAIL_RE.test(email)) errs.push('email \u201c' + v.email + '\u201d kh\u00f4ng h\u1ee3p l\u1ec7');
        const phone = normPhone(v.phone || '');
        if (phone && !PHONE_RE.test(phone)) errs.push('s\u1ed1 \u0111i\u1ec7n tho\u1ea1i \u201c' + v.phone + '\u201d kh\u00f4ng h\u1ee3p l\u1ec7');
        let study = 'dang-hoc';
        if (v.study) { study = parseStudy(v.study); if (!study) errs.push('t\u00ecnh tr\u1ea1ng h\u1ecdc \u201c' + v.study + '\u201d kh\u00f4ng nh\u1eadn ra (d\u00f9ng: \u0110ang h\u1ecdc, B\u1ea3o l\u01b0u, Th\u00f4i h\u1ecdc, \u0110\u00e3 t\u1ed1t nghi\u1ec7p)'); }
        const cccd = String(v.cccd || '').replace(/\s/g, '');
        if (cccd && !/^\d{12}$/.test(cccd)) errs.push('s\u1ed1 CCCD ph\u1ea3i g\u1ed3m 12 ch\u1eef s\u1ed1');
        if (ID_RE.test(id)) { if (seen.has(id)) errs.push('m\u00e3 SV tr\u00f9ng v\u1edbi d\u00f2ng ' + seen.get(id)); else seen.set(id, line); }
        if (email) { if (seenMail.has(email) && seenMail.get(email)[0] !== id) errs.push('email tr\u00f9ng v\u1edbi d\u00f2ng ' + seenMail.get(email)[1]); else seenMail.set(email, [id, line]); }
        if (cccd) { const h = cccdHash(cccd); if (seenCccd.has(h) && seenCccd.get(h)[0] !== id) errs.push('s\u1ed1 CCCD tr\u00f9ng v\u1edbi d\u00f2ng ' + seenCccd.get(h)[1]); else seenCccd.set(h, [id, line]); }
        if (errs.length) { errors.push({ line, msg: 'D\u00f2ng ' + line + ': ' + errs.join('; ') + '.' }); return; }
        // \u00f4 tr\u1ed1ng ngh\u0129a l\u00e0 "kh\u00f4ng c\u00f3 th\u00f4ng tin m\u1edbi": gi\u1eef gi\u00e1 tr\u1ecb \u0111ang c\u00f3, kh\u00f4ng x\u00f3a (tr\u00e1nh v\u00f4 t\u00ecnh x\u00f3a CCCD, email\u2026)
        const has = cols.filter((c) => c === 'id' || c === 'name' || String(v[c] == null ? '' : v[c]).trim() !== '');
        valid.push({ id, name, dob, email, phone, faculty: (v.faculty || '').slice(0, 80), cls: (v.cls || '').slice(0, 40), course: (v.course || '').slice(0, 40), studyStatus: study, cccdHash: cccd ? cccdHash(cccd) : '', cccdLast4: cccd ? cccd.slice(-4) : '', has });
      });
      // so s\u00e1nh v\u1edbi danh s\u00e1ch hi\u1ec7n c\u00f3
      const added = [], changed = []; let same = 0;
      const FIELDS = ['name', 'dob', 'email', 'phone', 'faculty', 'cls', 'course', 'studyStatus', 'cccdHash'];
      const FL = { name: 'H\u1ecd v\u00e0 t\u00ean', dob: 'Ng\u00e0y sinh', email: 'Email tr\u01b0\u1eddng', phone: 'S\u1ed1 \u0111i\u1ec7n tho\u1ea1i', faculty: 'Khoa', cls: 'L\u1edbp', course: 'Kh\u00f3a h\u1ecdc', studyStatus: 'T\u00ecnh tr\u1ea1ng h\u1ecdc', cccdHash: 'S\u1ed1 CCCD' };
      const colOf = { name: 'name', dob: 'dob', email: 'email', phone: 'phone', faculty: 'faculty', cls: 'cls', course: 'course', studyStatus: 'study', cccdHash: 'cccd' };
      valid.forEach((r) => {
        const old = d.roster.records[r.id];
        if (!old) { added.push(r); return; }
        const s = student(r.id);
        const fields = FIELDS.filter((f) => r.has.includes(colOf[f]) && String(old[f] || '') !== String(r[f] || '')).map((f) => {
          const risky = ['name', 'dob', 'cccdHash'].includes(f) || ((f === 'email' || f === 'phone') && linked(s)) || (f === 'studyStatus' && old.studyStatus === 'dang-hoc' && s && s.status === 'dang-o');
          const show = (src) => (f === 'cccdHash' ? (src.cccdHash ? '\u2022\u2022\u2022\u2022 ' + (src.cccdLast4 || '') : '\u2014') : f === 'studyStatus' ? STUDY[src[f]] || src[f] || '\u2014' : f === 'dob' ? dmy(src[f]) || '\u2014' : src[f] || '\u2014');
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
      if (!preview || preview.errors.length) return { ok: false, message: 'T\u1ec7p c\u00f2n l\u1ed7i. H\u00e3y s\u1eeda t\u1ec7p r\u1ed3i ki\u1ec3m tra l\u1ea1i tr\u01b0\u1edbc khi nh\u1eadp.' };
      if (!preview.valid.length) return { ok: false, message: 'Kh\u00f4ng c\u00f3 d\u00f2ng h\u1ee3p l\u1ec7 \u0111\u1ec3 nh\u1eadp.' };
      const provider = String(meta.provider || '').trim(); const effective = parseDate(meta.effective);
      if (provider.length < 3) return { ok: false, message: 'Nh\u1eadp \u0111\u01a1n v\u1ecb ho\u1eb7c ng\u01b0\u1eddi cung c\u1ea5p danh s\u00e1ch.' };
      if (!effective) return { ok: false, message: 'Ch\u1ecdn ng\u00e0y hi\u1ec7u l\u1ef1c c\u1ee7a danh s\u00e1ch.' };
      if (preview.diff.changed.some((c) => c.risky) && String(meta.note || '').trim().length < 10) return { ok: false, message: 'Danh s\u00e1ch c\u00f3 thay \u0111\u1ed5i quan tr\u1ecdng (h\u1ecd t\u00ean, ng\u00e0y sinh, CCCD, k\u00eanh li\u00ean h\u1ec7 c\u1ee7a t\u00e0i kho\u1ea3n \u0111\u00e3 k\u00edch ho\u1ea1t ho\u1eb7c t\u00ecnh tr\u1ea1ng h\u1ecdc c\u1ee7a sinh vi\u00ean \u0111ang \u1edf). Ghi r\u00f5 c\u0103n c\u1ee9 thay \u0111\u1ed5i (t\u1ed1i thi\u1ec3u 10 k\u00fd t\u1ef1).' };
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

    // ---------------------------------------------------------------- h\u00e0ng \u0111\u1ee3i c\u1ea7n x\u00e1c minh
    function queue() {
      const d = ensureState(); const items = [];
      (d.applications || []).filter((a) => (a.status === 'cho-duyet' || a.status === 'can-bo-sung') && a.kind !== 'checkout').forEach((a) => {
        const st = status(a.student);
        if (!st.eligible) items.push({ kind: 'app', level: 'cao', sid: a.student, app: a.id, title: 'H\u1ed3 s\u01a1 ' + a.id + ' ch\u01b0a \u0111\u1ee7 c\u0103n c\u1ee9 \u0111\u1ec3 duy\u1ec7t', reasons: st.reasons });
      });
      students().forEach((s) => {
        const st = status(s.id); const idv = st.identity;
        if (idv.state === 'pending') items.push({ kind: 'checkin', level: idv.overdue || idv.flag ? 'cao' : 'tb', sid: s.id, title: idv.flag ? '\u0110\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng kh\u00f4ng kh\u1edbp nhi\u1ec1u l\u1ea7n' : idv.overdue ? 'Qu\u00e1 h\u1ea1n \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng' : 'Ch\u1edd \u0111\u1ed1i chi\u1ebfu nh\u1eadn ph\u00f2ng', reasons: [idv.deadline ? 'H\u1ea1n \u0111\u1ed1i chi\u1ebfu: ' + dmy(idv.deadline) + '.' : 'Ch\u01b0a \u0111\u1eb7t h\u1ea1n \u0111\u1ed1i chi\u1ebfu.'].concat(idv.lastReasons ? ['L\u1ea7n \u0111\u1ed1i chi\u1ebfu g\u1ea7n nh\u1ea5t kh\u00f4ng kh\u1edbp: ' + idv.lastReasons.join(' ')] : []) });
        if (s.status === 'dang-o' && (st.roster.state === 'inactive' || st.roster.state === 'not-found')) items.push({ kind: 'resident', level: 'cao', sid: s.id, title: '\u0110ang \u1edf nh\u01b0ng t\u01b0 c\u00e1ch sinh vi\u00ean kh\u00f4ng c\u00f2n hi\u1ec7u l\u1ef1c', reasons: [st.roster.state === 'not-found' ? 'Kh\u00f4ng c\u00f3 trong danh s\u00e1ch chu\u1ea9n c\u1ee7a tr\u01b0\u1eddng.' : 'T\u00ecnh tr\u1ea1ng h\u1ecdc: ' + st.roster.studyLabel + '.'] });
        if (st.account.state === 'legacy') items.push({ kind: 'legacy', level: 'thap', sid: s.id, title: 'T\u00e0i kho\u1ea3n c\u0169 ch\u01b0a li\u00ean k\u1ebft danh s\u00e1ch tr\u01b0\u1eddng', reasons: ['T\u00e0i kho\u1ea3n \u0111\u01b0\u1ee3c t\u1ea1o khi h\u1ec7 th\u1ed1ng c\u00f2n cho t\u1ef1 khai th\u00f4ng tin. Sinh vi\u00ean c\u1ea7n k\u00edch ho\u1ea1t l\u1ea1i qua email tr\u01b0\u1eddng.'] });
      });
      const t = now(); const seenLock = new Set();
      d.xmLog.filter((e) => e.type === 'code-locked' && t - e.ts < 24 * 3600e3 && e.target).forEach((e) => {
        if (seenLock.has(e.target)) return; seenLock.add(e.target);
        items.push({ kind: 'code', level: 'tb', sid: e.target, title: 'M\u00e3 x\u00e1c nh\u1eadn b\u1ecb h\u1ee7y do nh\u1eadp sai nhi\u1ec1u l\u1ea7n', reasons: ['L\u00fac ' + e.at + ' (' + (e.purpose === 'reset' ? '\u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u' : 'k\u00edch ho\u1ea1t') + '). C\u00f3 th\u1ec3 c\u00f3 ng\u01b0\u1eddi \u0111ang th\u1eed chi\u1ebfm t\u00e0i kho\u1ea3n.'] });
      });
      Object.keys(d.xmRate).filter((k) => k.startsWith('lock:student:') && d.xmRate[k].until > t).forEach((k) => {
        items.push({ kind: 'lock', level: 'tb', sid: k.slice(13), title: 'T\u00e0i kho\u1ea3n \u0111ang t\u1ea1m kh\u00f3a do \u0111\u0103ng nh\u1eadp sai nhi\u1ec1u l\u1ea7n', reasons: ['M\u1edf l\u1ea1i l\u00fac ' + dmyTime(d.xmRate[k].until) + '.'] });
      });
      const rank = { cao: 0, tb: 1, thap: 2 };
      return items.sort((a, b) => rank[a.level] - rank[b.level]);
    }

    // ---------------------------------------------------------------- tra c\u1ee9u c\u00f4ng khai
    function lookupCheck(key) {
      const left = lockLeft('lookup:' + normId(key));
      if (left) return { ok: false, retryIn: left };
      const dev = rateHit('lookup-dev', deviceId(), CFG.lookupWindowMs, 20);
      if (!dev.ok) return { ok: false, retryIn: dev.retryIn };
      return { ok: true };
    }
    const lookupFail = (key) => { failOnce('lookup:' + normId(key), CFG.lookupMaxFails); save(); };
    const lookupOk = (key) => { clearFails('lookup:' + normId(key)); save(); };

    // c\u00e1n b\u1ed9 m\u1edf kh\u00f3a s\u1edbm sau khi \u0111\u00e3 li\u00ean h\u1ec7 \u0111\u01b0\u1ee3c sinh vi\u00ean (c\u00f3 ghi nh\u1eadt k\u00fd)
    function unlockStudent(sid, by) {
      if (!lockLeft('student:' + sid)) return { ok: false, message: 'T\u00e0i kho\u1ea3n kh\u00f4ng b\u1ecb kh\u00f3a.' };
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
