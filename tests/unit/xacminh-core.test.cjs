/* Kiểm thử lõi xác minh sinh viên. Chạy: node --test tests/unit
   Dữ liệu dùng chính bộ dữ liệu mẫu của website (ktx-website/js/data.js) nạp trong môi trường giả lập. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const nodeCrypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..', 'ktx-website', 'js');
const XMCore = require(path.join(ROOT, 'v15-xacminh-core.js'));
const DATA_SRC = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');

function freshDb() {
  const store = {};
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const ctx = { localStorage: ls, sessionStorage: ls, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(DATA_SRC, ctx);
  return JSON.parse(JSON.stringify(ctx.KTX.db)); // tách khỏi vm để so sánh đối tượng bình thường
}

// tạo môi trường: đồng hồ giả, thiết bị giả, số lần lưu
function setup(opts) {
  opts = opts || {};
  const env = { T: Date.parse('2026-11-30T09:00:00'), saves: 0, dev: 'dev-test', db: freshDb() };
  env.xm = XMCore.create({
    db: () => env.db, save: () => { env.saves++; }, now: () => env.T, crypto: globalThis.crypto,
    deviceId: () => env.dev, actor: () => 'Cán bộ thử', config: Object.assign({ pbkdf2Iter: 1000 }, opts.config || {}),
  });
  if (opts.seed !== false) { env.xm.migrate(); env.xm.seedDemo(); }
  env.lastCode = (to) => { const m = env.db.mailbox.find((x) => x.to === to && x.code); return m && m.code; };
  env.tick = (ms) => { env.T += ms; };
  return env;
}
const OFFICIAL = (id) => id.toLowerCase() + '@st.dhna.edu.vn';

// ======================================================================= băm
test('SHA-256 thuần JS khớp với node:crypto ở mọi độ dài khối', () => {
  const inputs = ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(63), 'a'.repeat(64), 'a'.repeat(65), 'x'.repeat(1000), 'Nguyễn Thị Thu Hà – ký túc xá 🏠'];
  inputs.forEach((s) => assert.equal(XMCore.sha256Hex(s), nodeCrypto.createHash('sha256').update(s, 'utf8').digest('hex'), JSON.stringify(s.slice(0, 20))));
});

test('PBKDF2 (WebCrypto và bản thuần JS) khớp với node:crypto', async () => {
  const cases = [['12345678', '00ff', 1], ['mật khẩu dài', 'a1b2c3d4e5f60718', 2], ['x'.repeat(100), '6b74782d', 1000], ['', '01', 3]];
  for (const [pw, salt, it] of cases) {
    const want = nodeCrypto.pbkdf2Sync(Buffer.from(pw, 'utf8'), Buffer.from(salt, 'hex'), it, 32, 'sha256').toString('hex');
    assert.equal(await XMCore.pbkdf2Hex(pw, salt, it, globalThis.crypto), want, 'subtle ' + pw.slice(0, 8));
    assert.equal(await XMCore.pbkdf2Hex(pw, salt, it, null), want, 'fallback ' + pw.slice(0, 8));
  }
});

test('Băm sẵn của mật khẩu dùng thử đúng với 12345678 và admin123', async () => {
  const a = XMCore.DEMO_AUTH, b = XMCore.ADMIN_DEMO_AUTH;
  assert.equal(await XMCore.pbkdf2Hex('12345678', a.salt, a.iter), a.hash);
  assert.equal(await XMCore.pbkdf2Hex('admin123', b.salt, b.iter), b.hash);
});

test('ctEq so sánh đúng, kể cả khác độ dài', () => {
  assert.equal(XMCore.ctEq('abc', 'abc'), true);
  assert.equal(XMCore.ctEq('abc', 'abd'), false);
  assert.equal(XMCore.ctEq('abc', 'abcd'), false);
  assert.equal(XMCore.ctEq('', null), true);
});

// ======================================================================= tiện ích
test('parseDate chỉ nhận ngày có thật', () => {
  assert.equal(XMCore.parseDate('05/09/2008'), '2008-09-05');
  assert.equal(XMCore.parseDate('5/9/2008'), '2008-09-05');
  assert.equal(XMCore.parseDate('2008-09-05'), '2008-09-05');
  assert.equal(XMCore.parseDate('31/02/2008'), '');
  assert.equal(XMCore.parseDate('29/02/2008'), '2008-02-29');
  assert.equal(XMCore.parseDate('29/02/2007'), '');
  assert.equal(XMCore.parseDate('abc'), '');
  assert.equal(XMCore.parseDate(''), '');
});

test('parseStudy nhận các cách viết tình trạng học', () => {
  assert.equal(XMCore.parseStudy('Đang học'), 'dang-hoc');
  assert.equal(XMCore.parseStudy('dang-hoc'), 'dang-hoc');
  assert.equal(XMCore.parseStudy('BẢO LƯU'), 'bao-luu');
  assert.equal(XMCore.parseStudy('Thôi học'), 'thoi-hoc');
  assert.equal(XMCore.parseStudy('Đã tốt nghiệp'), 'tot-nghiep');
  assert.equal(XMCore.parseStudy('xyz'), null);
});

test('parseCsv xử lý BOM, dấu ngoặc kép, xuống dòng trong ô, dấu ; và tab', () => {
  const a = XMCore.parseCsv('﻿ma_sv,ho_ten\r\nSV260001,"Nguyễn, Văn ""A"""\r\n\r\nSV260002,"Dòng\nhai"\n');
  assert.equal(a.rows.length, 3);
  assert.deepEqual(a.rows[1].cells, ['SV260001', 'Nguyễn, Văn "A"']);
  assert.deepEqual(a.rows[2].cells, ['SV260002', 'Dòng\nhai']);
  assert.equal(XMCore.parseCsv('a;b;c\n1;2;3').delim, ';');
  assert.equal(XMCore.parseCsv('a\tb\n1\t2').delim, '\t');
});

test('demoIdentity ổn định, CCCD 12 số, ngày sinh hợp lệ', () => {
  const a = XMCore.demoIdentity('SV260001', 'nam'), b = XMCore.demoIdentity('SV260001', 'nam');
  assert.deepEqual(a, b);
  assert.match(a.cccd, /^040[0-3]\d{8}$/);
  assert.equal(a.cccd[3], '2'); // nam sinh năm 2000+
  assert.equal(XMCore.demoIdentity('SV260002', 'nu').cccd[3], '3');
  assert.notEqual(XMCore.parseDate(a.dob), '');
});

// ======================================================================= dữ liệu mẫu và chuyển đổi
test('seedDemo tạo danh sách chuẩn, không lưu mật khẩu hay CCCD dạng rõ', () => {
  const env = setup();
  const recs = env.db.roster.records;
  const seeded = env.db.students.filter((s) => s.gen || XMCore.NAMED_SEED.includes(s.id)).length;
  assert.equal(Object.keys(recs).length, seeded - 1 + XMCore.FRESH.length); // trừ SV260045 (minh họa tài khoản cũ)
  assert.ok(!recs.SV260045);
  assert.equal(recs.SV260023.studyStatus, 'bao-luu');
  assert.equal(recs.SV260031.name, 'Trần Văn Minh');
  assert.equal(env.db.roster.batches.length, 1);
  assert.equal(env.xm.seedDemo(), false, 'không gieo lại lần hai');
  const raw = JSON.stringify(env.db);
  assert.ok(!raw.includes('"password"'), 'không còn trường password dạng rõ');
  assert.ok(!raw.includes(XMCore.demoIdentity('SV260001', 'nam').cccd), 'không lưu số CCCD đầy đủ');
});

test('migrate băm mật khẩu cũ tùy chỉnh và mật khẩu quản trị cũ', async () => {
  const env = setup({ seed: false });
  env.db.students[0].password = 'MatKhauCu!2026';
  env.db.adminPw = 'QuanTri@2026';
  const n = await env.xm.migrate();
  assert.equal(n, 2);
  assert.equal(env.db.students[0].password, undefined);
  assert.ok(env.db.students[0].auth.hash);
  assert.equal(env.db.adminPw, undefined);
  assert.equal(env.db.students[1].auth.hash, XMCore.DEMO_AUTH.hash);
  assert.equal((await env.xm.login('student', env.db.students[0].id, 'MatKhauCu!2026')).ok, true);
  assert.equal((await env.xm.login('admin', 'admin', 'QuanTri@2026')).ok, true);
  assert.equal((await env.xm.login('admin', 'admin', 'admin123')).ok, false);
});

// ======================================================================= kích hoạt tài khoản
test('Kích hoạt: thông báo giống nhau dù mã SV có hay không có trong danh sách', () => {
  const env = setup();
  const a = env.xm.requestCode('activate', 'sv260401');
  const b = env.xm.requestCode('activate', 'SV269999');
  assert.equal(a.ok, true); assert.equal(b.ok, true);
  assert.equal(a.message, b.message);
  assert.equal(env.db.mailbox.length, 1, 'chỉ mã SV có thật mới nhận thư');
  assert.equal(env.db.mailbox[0].to, OFFICIAL('SV260401'));
  assert.match(env.db.mailbox[0].code, /^\d{6}$/);
});

test('Kích hoạt: sai định dạng mã SV bị từ chối ngay', () => {
  const env = setup();
  assert.equal(env.xm.requestCode('activate', '260401').error, 'format');
  assert.equal(env.xm.requestCode('activate', '').error, 'format');
});

test('Kích hoạt trọn luồng: mã đúng → đặt mật khẩu → tài khoản liên kết, phiên hợp lệ', async () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260401');
  const code = env.lastCode(OFFICIAL('SV260401'));
  const tok = env.db.xmTokens.find((t) => t.sid === 'SV260401');
  assert.ok(!JSON.stringify(tok).includes(code), 'mã không lưu dạng rõ trong token');
  const v = env.xm.verifyCode('activate', 'SV260401', code);
  assert.equal(v.ok, true); assert.ok(v.ticket);
  const r = await env.xm.completeActivation(v.ticket, 'Ktx@NgheAn2026');
  assert.equal(r.ok, true);
  const s = env.db.students.find((x) => x.id === 'SV260401');
  assert.equal(s.name, 'Nguyễn Thị Thu Hà');
  assert.equal(s.verify.account.status, 'linked');
  assert.equal(s.verify.account.method, 'email-truong');
  assert.equal(s.password, undefined);
  assert.equal(env.xm.sessionValid(r.session), true);
  assert.equal((await env.xm.completeActivation(v.ticket, 'Ktx@NgheAn2026')).ok, false, 'vé chỉ dùng một lần');
  assert.equal((await env.xm.login('student', 'SV260401', 'Ktx@NgheAn2026')).ok, true);
  assert.equal((await env.xm.login('student', OFFICIAL('SV260401'), 'Ktx@NgheAn2026')).ok, true, 'đăng nhập bằng email trường');
  assert.ok(!JSON.stringify(env.db.xmLog).includes(code), 'nhật ký không chứa mã');
  assert.ok(!JSON.stringify(env.db).includes('Ktx@NgheAn2026'), 'không lưu mật khẩu rõ');
});

test('Kích hoạt: kẻ gian biết mã SV vẫn không nhận được mã (mã chỉ gửi kênh của trường)', () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260402');
  assert.ok(env.db.mailbox.every((m) => m.to === OFFICIAL('SV260402')));
  // đoán mã: sai 5 lần thì mã bị hủy, kể cả lần thứ 6 nhập đúng
  const code = env.lastCode(OFFICIAL('SV260402'));
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) assert.equal(env.xm.verifyCode('activate', 'SV260402', wrong).ok, false);
  assert.equal(env.xm.verifyCode('activate', 'SV260402', code).ok, false);
  assert.ok(env.db.xmLog.some((e) => e.type === 'code-locked' && e.target === 'SV260402'));
  assert.ok(env.xm.queue().some((q) => q.kind === 'code' && q.sid === 'SV260402'), 'đưa vào hàng đợi cần xác minh');
});

test('Kích hoạt: thông báo sai mã giống hệt khi không có mã (không lộ thông tin)', () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260402');
  const a = env.xm.verifyCode('activate', 'SV260402', '123456');
  const b = env.xm.verifyCode('activate', 'SV269999', '123456');
  if (a.ok) return; // xác suất 1/1.000.000 trúng mã
  assert.equal(a.message, b.message);
});

test('Kích hoạt: mã hết hạn sau 10 phút, vé đặt mật khẩu hết hạn sau 15 phút', async () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260406');
  const code = env.lastCode(OFFICIAL('SV260406'));
  env.tick(10 * 60e3 + 1);
  assert.equal(env.xm.verifyCode('activate', 'SV260406', code).ok, false);
  env.tick(60e3);
  env.xm.requestCode('activate', 'SV260406');
  const code2 = env.lastCode(OFFICIAL('SV260406'));
  const v = env.xm.verifyCode('activate', 'SV260406', code2);
  assert.equal(v.ok, true);
  env.tick(15 * 60e3 + 1);
  assert.equal((await env.xm.completeActivation(v.ticket, 'Ktx@NgheAn2026')).ok, false);
});

test('Kích hoạt: gửi lại phải chờ 60 giây; mã mới làm mã cũ mất hiệu lực', () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260407');
  const c1 = env.lastCode(OFFICIAL('SV260407'));
  const again = env.xm.requestCode('activate', 'SV260407');
  assert.equal(again.throttled, true);
  assert.equal(env.db.mailbox.length, 1);
  // mã SV không tồn tại cũng phải chờ như vậy (không lộ thông tin)
  env.xm.requestCode('activate', 'SV269998');
  assert.equal(env.xm.requestCode('activate', 'SV269998').throttled, true);
  env.tick(61e3);
  env.xm.requestCode('activate', 'SV260407');
  const c2 = env.lastCode(OFFICIAL('SV260407'));
  assert.equal(env.db.mailbox.filter((m) => m.to === OFFICIAL('SV260407')).length, 2);
  if (c1 !== c2) assert.equal(env.xm.verifyCode('activate', 'SV260407', c1).ok, false, 'mã cũ đã bị hủy');
  assert.equal(env.xm.verifyCode('activate', 'SV260407', c2).ok, true);
});

test('Kích hoạt: tối đa 5 lần gửi mỗi giờ cho một mã SV, 20 yêu cầu mỗi giờ cho một thiết bị', () => {
  const env = setup();
  for (let i = 0; i < 5; i++) { assert.equal(env.xm.requestCode('activate', 'SV260401').ok, true); env.tick(61e3); }
  const sixth = env.xm.requestCode('activate', 'SV260401');
  assert.equal(sixth.ok, false); assert.equal(sixth.error, 'rate');
  const env2 = setup();
  for (let i = 0; i < 20; i++) env2.xm.requestCode('activate', 'SV26' + String(9000 + i).padStart(4, '0'));
  assert.equal(env2.xm.requestCode('activate', 'SV269500').error, 'rate');
  env2.dev = 'thiet-bi-khac';
  assert.equal(env2.xm.requestCode('activate', 'SV269500').ok, true);
});

test('Kích hoạt: sinh viên thôi học nhận thông báo, không có mã; không có kênh liên hệ thì không gửi gì', () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260403');
  const m = env.db.mailbox[0];
  assert.equal(m.purpose, 'notice'); assert.equal(m.code, undefined);
  assert.equal(env.db.xmTokens.filter((t) => t.sid === 'SV260403').length, 0);
  env.xm.requestCode('activate', 'SV260405');
  assert.equal(env.db.mailbox.length, 1);
  assert.ok(env.db.xmLog.some((e) => e.type === 'code-no-channel' && e.target === 'SV260405'));
});

test('Kích hoạt: hồ sơ chỉ có số điện thoại thì gửi SMS', async () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260404');
  const m = env.db.mailbox[0];
  assert.equal(m.channel, 'sms'); assert.equal(m.to, '0987260404');
  const v = env.xm.verifyCode('activate', 'SV260404', m.code);
  const r = await env.xm.completeActivation(v.ticket, 'Ktx@NgheAn2026');
  assert.equal(r.ok, true);
  assert.equal(env.db.students.find((s) => s.id === 'SV260404').verify.account.method, 'sms-truong');
  assert.equal(env.xm.inbox('0987 260 404').length, 1);
});

test('Kích hoạt: tài khoản đã kích hoạt chỉ nhận thư cảnh báo, không có mã mới', () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260001');
  const m = env.db.mailbox[0];
  assert.equal(m.to, OFFICIAL('SV260001')); assert.equal(m.purpose, 'notice'); assert.equal(m.code, undefined);
});

test('Kích hoạt lại tài khoản cũ: lấy họ tên và email theo nguồn trường, giữ dấu vết cũ', async () => {
  const env = setup();
  // tài khoản tự tạo ở hệ thống cũ, dùng mã SV của người khác
  env.db.students.push({ id: 'SV260402', name: 'Kẻ Mạo Danh', email: 'hacker@example.com', phone: '0900000000', auth: XMCore.DEMO_AUTH, authVer: 1, status: 'moi', verify: { account: { status: 'legacy' } }, emergency: {} });
  assert.equal(env.xm.status('SV260402').account.state, 'legacy');
  assert.equal(env.xm.canApply('SV260402').ok, false);
  const oldSession = { role: 'student', id: 'SV260402', authVer: 1 };
  env.xm.requestCode('activate', 'SV260402');
  assert.equal(env.db.mailbox[0].to, OFFICIAL('SV260402'), 'mã đi tới chủ thật, không tới email kẻ mạo danh');
  const v = env.xm.verifyCode('activate', 'SV260402', env.db.mailbox[0].code);
  assert.equal((await env.xm.completeActivation(v.ticket, 'Ktx@NgheAn2026')).ok, true);
  const s = env.db.students.find((x) => x.id === 'SV260402');
  assert.equal(s.name, 'Trần Đức Mạnh'); assert.equal(s.email, OFFICIAL('SV260402'));
  assert.equal(s.legacy.email, 'hacker@example.com');
  assert.equal(env.xm.sessionValid(oldSession), false, 'phiên của kẻ mạo danh bị đăng xuất');
  assert.equal((await env.xm.login('student', 'SV260402', '12345678')).ok, false, 'mật khẩu cũ không còn dùng được');
});

test('Tài khoản cũ khai trùng email trường của người khác không chiếm được đăng nhập / đặt lại mật khẩu', async () => {
  const env = setup();
  // kẻ gian tạo tài khoản ở hệ thống cũ, khai email trường của SV260001 làm email liên hệ, đứng trước trong danh sách
  env.db.students.unshift({ id: 'SV260499', name: 'Kẻ Gian', email: OFFICIAL('SV260001'), auth: XMCore.DEMO_AUTH, authVer: 1, verify: { account: { status: 'legacy' } }, emergency: {} });
  assert.equal(env.xm.findByLogin(OFFICIAL('SV260001')).id, 'SV260001');
  const r = await env.xm.login('student', OFFICIAL('SV260001'), '12345678');
  assert.equal(r.session.id, 'SV260001', 'đăng nhập bằng email trường vào đúng chủ tài khoản');
  env.xm.requestCode('reset', OFFICIAL('SV260001'));
  assert.equal(env.db.xmTokens.pop().sid, 'SV260001');
});

test('Không spam được một sinh viên bằng cách đổi cách nhập (mã SV / email trường / email cá nhân)', () => {
  const env = setup();
  const inputs = ['SV260001', OFFICIAL('SV260001'), 'tuananh@example.com'];
  let sent = 0;
  for (let round = 0; round < 3; round++) {
    inputs.forEach((x) => { const before = env.db.mailbox.length; const r = env.xm.requestCode('reset', x); assert.equal(r.ok === true || r.error === 'rate', true); sent += env.db.mailbox.length - before; });
    env.tick(61e3);
  }
  assert.equal(sent, 5, 'tối đa 5 thư mỗi giờ cho một sinh viên');
  assert.ok(env.db.xmLog.some((e) => e.type === 'rate-limit' && e.scope === 'sinh viên'));
  assert.equal(env.xm.adminSendReset('SV260001').ok, true, 'cán bộ vẫn gửi được khi sinh viên nhờ hỗ trợ');
});

// ======================================================================= mật khẩu
test('Chính sách mật khẩu', () => {
  const env = setup();
  const p = (pw, ctx) => env.xm.checkPassword(pw, ctx).ok;
  assert.equal(p('short1'), false);
  assert.equal(p('12345678'), false);
  assert.equal(p('aaaaaaaaaa'), false);
  assert.equal(p('0123456789'), false);
  assert.equal(p('xSV260401x!', { id: 'SV260401' }), false);
  assert.equal(p('Nguyen Van An', { name: 'Nguyễn Văn An' }), false);
  assert.equal(p('x'.repeat(129)), false);
  assert.equal(p('Ktx@NgheAn2026'), true);
  assert.equal(p('mua thu ha noi dep'), true);
  env.db.security.minLen = 12;
  assert.equal(p('Ktx@2026ab'), false);
});

// ======================================================================= đăng nhập
test('Đăng nhập: thông báo giống nhau khi sai mật khẩu và khi tài khoản không tồn tại', async () => {
  const env = setup();
  const a = await env.xm.login('student', 'SV260001', 'sai-mat-khau');
  const b = await env.xm.login('student', 'SV269999', 'sai-mat-khau');
  assert.equal(a.ok, false); assert.equal(a.message, b.message);
  assert.equal((await env.xm.login('student', 'SV260001', '12345678')).ok, true);
  assert.equal((await env.xm.login('student', 'tuananh@example.com', '12345678')).ok, true, 'đăng nhập bằng email liên hệ');
  assert.equal((await env.xm.login('student', 'SV260401', '12345678')).ok, false, 'chưa kích hoạt thì không đăng nhập được');
});

test('Đăng nhập: sai 5 lần thì khóa 15 phút, kể cả nhập đúng; hết hạn thì mở', async () => {
  const env = setup();
  for (let i = 0; i < 5; i++) await env.xm.login('student', 'SV260002', 'sai' + i + 'matkhau');
  const locked = await env.xm.login('student', 'SV260002', '12345678');
  assert.equal(locked.error, 'locked');
  assert.ok(env.xm.queue().some((q) => q.kind === 'lock' && q.sid === 'SV260002'));
  env.tick(15 * 60e3 + 1000);
  assert.equal((await env.xm.login('student', 'SV260002', '12345678')).ok, true);
});

test('Đăng nhập: mã không tồn tại cũng bị khóa sau nhiều lần (không lộ tài khoản nào có thật)', async () => {
  const env = setup();
  for (let i = 0; i < 5; i++) await env.xm.login('student', 'SV269999', 'sai' + i);
  assert.equal((await env.xm.login('student', 'SV269999', 'x')).error, 'locked');
});

test('Đăng nhập quản trị dùng băm, số lần khóa theo cài đặt', async () => {
  const env = setup();
  assert.equal((await env.xm.login('admin', 'admin', 'admin123')).ok, true);
  assert.equal((await env.xm.login('admin', 'quanly@dhna.edu.vn', 'admin123')).ok, true);
  assert.equal((await env.xm.login('admin', 'root', 'admin123')).ok, false);
  env.db.security.lockAfter = 3;
  for (let i = 0; i < 3; i++) await env.xm.login('admin', 'admin', 'sai' + i);
  assert.equal((await env.xm.login('admin', 'admin', 'admin123')).error, 'locked');
});

test('Phiên đăng nhập: sửa authVer hoặc vai trò lạ đều không hợp lệ', async () => {
  const env = setup();
  const r = await env.xm.login('student', 'SV260001', '12345678');
  assert.equal(env.xm.sessionValid(r.session), true);
  assert.equal(env.xm.sessionValid({ role: 'student', id: 'SV260001', authVer: 99 }), false);
  assert.equal(env.xm.sessionValid({ role: 'superadmin' }), false);
  assert.equal(env.xm.sessionValid({ role: 'student', id: 'SV260401' }), false, 'mã chưa kích hoạt');
  assert.equal(env.xm.sessionValid(null), false);
});

// ======================================================================= đặt lại / đổi mật khẩu
test('Quên mật khẩu: mã chỉ gửi tới kênh của trường, kể cả khi nhập email liên hệ cá nhân', async () => {
  const env = setup();
  const before = await env.xm.login('student', 'SV260001', '12345678');
  const r = env.xm.requestCode('reset', 'tuananh@example.com');
  assert.equal(r.ok, true);
  const m = env.db.mailbox[0];
  assert.equal(m.to, OFFICIAL('SV260001'));
  const v = env.xm.verifyCode('reset', 'SV260001', m.code);
  assert.equal(v.ok, true);
  assert.equal((await env.xm.completeReset(v.ticket, 'Moi@KyTucXa26')).ok, true);
  assert.equal(env.xm.sessionValid(before.session), false, 'các phiên cũ bị đăng xuất');
  assert.equal(env.db.mailbox[0].purpose, 'notice', 'gửi thư báo đổi mật khẩu');
  assert.equal((await env.xm.login('student', 'SV260001', '12345678')).ok, false);
  assert.equal((await env.xm.login('student', 'SV260001', 'Moi@KyTucXa26')).ok, true);
});

test('Quên mật khẩu: thông báo giống nhau cho tài khoản không tồn tại', () => {
  const env = setup();
  const a = env.xm.requestCode('reset', 'SV260001');
  const b = env.xm.requestCode('reset', 'khongton@tai.vn');
  assert.equal(a.message, b.message);
  assert.equal(env.db.mailbox.length, 1);
});

test('Quên mật khẩu: tài khoản cũ không có trong danh sách trường không nhận được mã', () => {
  const env = setup();
  env.xm.requestCode('reset', 'SV260045');
  assert.equal(env.db.mailbox.length, 0);
});

test('Đổi mật khẩu: kiểm tra mật khẩu cũ, chính sách, tăng phiên bản phiên', async () => {
  const env = setup();
  assert.equal((await env.xm.changePassword('SV260001', 'sai', 'Moi@KyTucXa26')).ok, false);
  assert.equal((await env.xm.changePassword('SV260001', '12345678', '12345678')).ok, false);
  assert.equal((await env.xm.changePassword('SV260001', '12345678', 'password')).ok, false);
  const r = await env.xm.changePassword('SV260001', '12345678', 'Moi@KyTucXa26');
  assert.equal(r.ok, true); assert.equal(r.authVer, 2);
  assert.equal(env.xm.sessionValid({ role: 'student', id: 'SV260001', authVer: 2 }), true);
});

test('Đổi mật khẩu quản trị và gửi mã đặt lại thay vì đặt mật khẩu mặc định', async () => {
  const env = setup();
  assert.equal((await env.xm.adminChangePassword('sai', 'QuanTri@2026!')).ok, false);
  assert.equal((await env.xm.adminChangePassword('admin123', 'ngan')).ok, false);
  assert.equal((await env.xm.adminChangePassword('admin123', 'QuanTri@2026!')).ok, true);
  assert.equal(env.xm.sessionValid({ role: 'admin', authVer: 1 }), false);
  const r = env.xm.adminSendReset('SV260002');
  assert.equal(r.ok, true);
  assert.equal(env.db.mailbox[0].to, OFFICIAL('SV260002'));
  assert.equal(env.xm.adminSendReset('SV260401').ok, false, 'chưa kích hoạt thì không gửi');
});

// ======================================================================= điều kiện xét lưu trú
test('Điều kiện xét: đủ / bảo lưu / khác họ tên / không có trong danh sách', () => {
  const env = setup();
  assert.equal(env.xm.canApply('SV260012').ok, true);
  const bl = env.xm.status('SV260023');
  assert.equal(bl.roster.state, 'inactive'); assert.equal(bl.eligible, false);
  const mm = env.xm.status('SV260031');
  assert.equal(mm.roster.state, 'mismatch'); assert.equal(mm.roster.diffs[0].field, 'name');
  const nf = env.xm.status('SV260045');
  assert.equal(nf.roster.state, 'not-found'); assert.equal(nf.account.state, 'legacy'); assert.equal(nf.reasons.length, 2);
  assert.equal(env.xm.adoptRoster('SV260031').ok, true);
  assert.equal(env.xm.canApply('SV260031').ok, true);
  assert.equal(env.xm.canApprove({ kind: 'checkout', student: 'SV260045' }).ok, true, 'trả phòng không bị chặn');
  assert.equal(env.xm.canApprove(env.db.applications.find((a) => a.student === 'SV260023')).ok, false);
});

test('Hàng đợi cần xác minh có đủ các trường hợp của dữ liệu mẫu', () => {
  const env = setup();
  const q = env.xm.queue();
  const has = (kind, sid) => q.some((x) => x.kind === kind && x.sid === sid);
  assert.ok(has('app', 'SV260023')); assert.ok(has('app', 'SV260031')); assert.ok(has('app', 'SV260045'));
  assert.ok(!has('app', 'SV260012'), 'hồ sơ đủ căn cứ không nằm trong hàng đợi');
  assert.ok(has('checkin', 'SV260018')); assert.ok(has('checkin', 'SV260014'));
  assert.ok(has('legacy', 'SV260045'));
  assert.equal(q[0].level, 'cao');
});

// ======================================================================= giữ chỗ và nhận phòng
test('Nhận phòng: thiếu bước xác nhận chip/khuôn mặt không tính là lần sai', () => {
  const env = setup();
  env.xm.markApproved('SV260012', { id: 'HS2026-0028', moveIn: '' });
  const idn = XMCore.demoIdentity('SV260012');
  const r = env.xm.checkIn('SV260012', { cccd: idn.cccd, name: 'Nguyễn Hải', dob: idn.dob, chipOk: true, faceOk: false });
  assert.equal(r.error, 'incomplete');
  assert.equal(env.db.students.find((s) => s.id === 'SV260012').verify.checkinFails || 0, 0);
});

test('Nhận phòng: CCCD người khác bị từ chối; sai 3 lần thì gắn cờ nghi vấn; đúng thì xác nhận', () => {
  const env = setup();
  const s = env.db.students.find((x) => x.id === 'SV260012');
  const id = env.xm.markApproved('SV260012', { id: 'HS2026-0028', moveIn: '2026-12-05' });
  assert.equal(id.status, 'pending'); assert.equal(id.deadline, '2026-12-12');
  const other = XMCore.demoIdentity('SV260002');
  const mine = XMCore.demoIdentity('SV260012');
  const bad = { cccd: other.cccd, name: 'Minh Đức', dob: other.dob, chipOk: true, faceOk: true };
  for (let i = 0; i < 3; i++) assert.equal(env.xm.checkIn('SV260012', bad).ok, false);
  assert.equal(s.verify.identity.flag, 'nghi-van');
  assert.ok(env.xm.queue().some((q) => q.kind === 'checkin' && q.sid === 'SV260012' && q.level === 'cao'));
  const accent = env.xm.checkIn('SV260012', { cccd: mine.cccd, name: 'Nguyen Hai', dob: mine.dob, chipOk: true, faceOk: true });
  assert.ok(accent.reasons[0].includes('khác dấu'));
  const ok = env.xm.checkIn('SV260012', { cccd: mine.cccd, name: '  nguyễn   hải ', dob: XMCore.dmy(mine.dob), chipOk: true, faceOk: true });
  assert.equal(ok.ok, true);
  assert.equal(env.xm.identityOk('SV260012'), true);
  assert.equal(s.verify.identity.cccdLast4, mine.cccd.slice(-4));
  assert.equal(env.xm.checkIn('SV260012', bad).already, true);
  assert.ok(!JSON.stringify(env.db.xmLog).includes(other.cccd), 'nhật ký chỉ ghi 4 số cuối');
});

test('Nhận phòng: kiểm tra định dạng đầu vào và tư cách sinh viên', () => {
  const env = setup();
  assert.equal(env.xm.checkIn('SV260012', { cccd: '123', name: 'A', dob: '01/01/2008', chipOk: true, faceOk: true }).error, 'input');
  assert.equal(env.xm.checkIn('SV260012', { cccd: '040208123456', name: '', dob: '01/01/2008', chipOk: true, faceOk: true }).error, 'input');
  assert.equal(env.xm.checkIn('SV260012', { cccd: '040208123456', name: 'A', dob: '31/02/2008', chipOk: true, faceOk: true }).error, 'input');
  assert.equal(env.xm.checkIn('SV260045', { cccd: '040208123456', name: 'Vũ Ngọc', dob: '01/01/2008', chipOk: true, faceOk: true }).error, 'input');
  const bl = XMCore.demoIdentity('SV260023');
  const r = env.xm.checkIn('SV260023', { cccd: bl.cccd, name: 'Lê Phương', dob: bl.dob, chipOk: true, faceOk: true });
  assert.equal(r.ok, false); assert.ok(r.reasons.some((x) => x.includes('Bảo lưu')));
});

test('Quá hạn nhận phòng được đánh dấu', () => {
  const env = setup();
  env.xm.markApproved('SV260012', { id: 'HS', moveIn: '' });
  env.tick(8 * 24 * 3600e3);
  assert.equal(env.xm.status('SV260012').identity.overdue, true);
  assert.equal(env.xm.cancelHold('SV260012', 'Quá hạn').ok, true);
  assert.equal(env.xm.status('SV260012').identity.state, 'none');
});

// ======================================================================= nhập danh sách chuẩn
const CSV_OK = [
  'Mã SV;Họ và tên;Ngày sinh;Email;SĐT;Khoa;Lớp;Khóa học;Tình trạng;Số CCCD',
  'SV260501;Phan Thị Hồng;12/03/2008;sv260501@st.dhna.edu.vn;0911000501;Kinh tế;KT K26A;2026 – 2030;Đang học;040308111222',
  'SV260502;"Lò Văn Páo";1/1/2008;;0911000502;Nông Lâm Ngư;NLN K26A;2026 – 2030;Đang học;',
  'SV260023;Lê Phương;05/05/2008;sv260023@st.dhna.edu.vn;0912000023;Công nghệ thông tin;CNTT K26;2026 – 2030;Đang học;',
].join('\n');

test('Nhập danh sách: đọc tiêu đề tiếng Việt, phát hiện thêm mới và thay đổi', () => {
  const env = setup();
  const p = env.xm.previewRoster(CSV_OK);
  assert.deepEqual(p.errors, []);
  assert.equal(p.valid.length, 3);
  assert.equal(p.diff.added.length, 2);
  const ch = p.diff.changed.find((c) => c.id === 'SV260023');
  assert.ok(ch.fields.some((f) => f.f === 'studyStatus' && f.new === 'Đang học'));
  assert.ok(ch.fields.some((f) => f.f === 'dob'));
  assert.equal(ch.risky, true);
  assert.ok(p.warnings.length === 0);
  assert.ok(!JSON.stringify(p).includes('040308111222'), 'không giữ số CCCD rõ trong kết quả');
});

test('Nhập danh sách: thay đổi quan trọng bắt buộc ghi căn cứ; nhập xong cập nhật hồ sơ và lịch sử', () => {
  const env = setup();
  const p = env.xm.previewRoster(CSV_OK);
  assert.equal(env.xm.applyRoster(p, { provider: '', effective: '2026-11-30' }).ok, false);
  assert.equal(env.xm.applyRoster(p, { provider: 'Phòng Đào tạo', effective: '' }).ok, false);
  assert.equal(env.xm.applyRoster(p, { provider: 'Phòng Đào tạo', effective: '2026-11-30', note: 'ngắn' }).ok, false);
  const r = env.xm.applyRoster(p, { provider: 'Phòng Đào tạo', effective: '30/11/2026', note: 'Quyết định 123/QĐ-ĐHNA cho phép trở lại học', by: 'Cán bộ A' });
  assert.equal(r.ok, true); assert.equal(r.batch.id, 'DS-0002'); assert.equal(r.batch.added, 2); assert.equal(r.batch.changed, 1);
  const rec = env.db.roster.records.SV260023;
  assert.equal(rec.studyStatus, 'dang-hoc'); assert.equal(rec.history.length, 1);
  assert.equal(env.xm.canApply('SV260023').ok, true);
  assert.equal(env.db.roster.records.SV260502.email, '');
  assert.equal(env.db.roster.records.SV260501.cccdHash, XMCore.cccdHash('040308111222'));
  // nhập lại cùng tệp: không còn thay đổi
  const p2 = env.xm.previewRoster(CSV_OK);
  assert.equal(p2.diff.added.length, 0); assert.equal(p2.diff.changed.length, 0); assert.equal(p2.diff.same, 3);
});

test('Nhập danh sách: tệp có lỗi bị chặn toàn bộ, báo đúng dòng', () => {
  const env = setup();
  const bad = [
    'ma_sv,ho_ten,ngay_sinh,email,sdt,tinh_trang,cccd',
    'SV26050,Thiếu Số,01/01/2008,,,Đang học,',
    'SV260601,<script>,01/01/2008,,,Đang học,',
    'SV260602,Ngày Sai,31/02/2008,,,Đang học,',
    'SV260603,Mail Sai,01/01/2008,abc@,,Đang học,',
    'SV260604,Sđt Sai,01/01/2008,,12345,Đang học,',
    'SV260605,Tình Trạng Lạ,01/01/2008,,,Nghỉ chơi,',
    'SV260606,Trùng Một,01/01/2008,trung@x.vn,,Đang học,040308000001',
    'SV260606,Trùng Mã,01/01/2008,,,Đang học,',
    'SV260607,Trùng Email,01/01/2008,trung@x.vn,,Đang học,',
    'SV260608,Trùng CCCD,01/01/2008,,,Đang học,040308000001',
    'SV260609,CCCD Ngắn,01/01/2008,,,Đang học,123',
  ].join('\n');
  const p = env.xm.previewRoster(bad);
  assert.equal(p.errors.length, 10);
  assert.ok(p.errors[0].msg.startsWith('Dòng 2'));
  assert.equal(env.xm.applyRoster(p, { provider: 'Phòng Đào tạo', effective: '2026-11-30', note: 'x'.repeat(20) }).ok, false);
  assert.equal(env.db.roster.batches.length, 1);
});

test('Nhập danh sách: không có tiêu đề thì đọc theo thứ tự cột; không nhận ra thì báo lỗi', () => {
  const env = setup();
  const p = env.xm.previewRoster('SV260701,Trần Thị Bé,02/02/2008,sv260701@st.dhna.edu.vn,0911000701');
  assert.equal(p.errors.length, 0); assert.equal(p.valid.length, 1); assert.ok(p.warnings.length >= 1);
  assert.equal(env.xm.previewRoster('foo,bar\n1,2').errors.length, 1);
  assert.equal(env.xm.previewRoster('').errors.length, 1);
});

test('Nhập danh sách: cột không có trong tệp thì giữ giá trị cũ', () => {
  const env = setup();
  const before = Object.assign({}, env.db.roster.records.SV260001);
  const p = env.xm.previewRoster('ma_sv,ho_ten\nSV260001,Tuấn Anh');
  assert.equal(p.diff.changed.length, 0);
  const r = env.xm.applyRoster(p, { provider: 'Phòng Đào tạo', effective: '2026-11-30' });
  assert.equal(r.ok, true);
  const after = env.db.roster.records.SV260001;
  assert.equal(after.email, before.email); assert.equal(after.cccdHash, before.cccdHash); assert.equal(after.studyStatus, before.studyStatus);
});

test('Nhập danh sách: ô trống không xóa CCCD, email, ngày sinh, tình trạng đã có', () => {
  const env = setup();
  const before = Object.assign({}, env.db.roster.records.SV260012);
  const p = env.xm.previewRoster('ma_sv,ho_ten,ngay_sinh,email,sdt,tinh_trang,cccd\nSV260012,Nguyễn Hải,,,,,');
  assert.equal(p.errors.length, 0);
  assert.equal(p.diff.changed.length, 0, 'không coi ô trống là thay đổi');
  assert.equal(env.xm.applyRoster(p, { provider: 'Phòng Đào tạo', effective: '2026-11-30' }).ok, true);
  const after = env.db.roster.records.SV260012;
  ['cccdHash', 'cccdLast4', 'email', 'phone', 'dob', 'studyStatus'].forEach((f) => assert.equal(after[f], before[f], f));
  // sinh viên mới với ô tình trạng trống thì mặc định Đang học
  const p2 = env.xm.previewRoster('ma_sv,ho_ten,tinh_trang\nSV260801,Mới Tinh,');
  env.xm.applyRoster(p2, { provider: 'Phòng Đào tạo', effective: '2026-11-30' });
  assert.equal(env.db.roster.records.SV260801.studyStatus, 'dang-hoc');
});

test('Nhập danh sách: đổi email của tài khoản đã kích hoạt là thay đổi quan trọng', () => {
  const env = setup();
  const p = env.xm.previewRoster('ma_sv,ho_ten,email\nSV260002,Minh Đức,khac@st.dhna.edu.vn');
  assert.equal(p.diff.changed[0].risky, true);
  const r = env.xm.applyRoster(p, { provider: 'Phòng Đào tạo', effective: '2026-11-30', note: 'Sinh viên đề nghị đổi email, có đơn xác nhận' });
  assert.equal(r.ok, true);
  assert.ok(env.db.xmLog.some((e) => e.type === 'roster-channel-changed' && e.target === 'SV260002'));
});

// ======================================================================= tra cứu công khai
test('Tra cứu công khai: sai 5 lần thì khóa mã đó 15 phút', () => {
  const env = setup();
  for (let i = 0; i < 5; i++) { assert.equal(env.xm.lookupCheck('SV260001').ok, true); env.xm.lookupFail('SV260001'); }
  assert.equal(env.xm.lookupCheck('SV260001').ok, false);
  env.tick(15 * 60e3 + 1000);
  assert.equal(env.xm.lookupCheck('SV260001').ok, true);
});

test('Tra cứu công khai: một thiết bị tối đa 20 lượt mỗi 15 phút', () => {
  const env = setup();
  for (let i = 0; i < 20; i++) assert.equal(env.xm.lookupCheck('SV2600' + String(i).padStart(2, '0')).ok, true);
  assert.equal(env.xm.lookupCheck('SV260099').ok, false);
});

// ======================================================================= dữ liệu lưu trữ
test('Không có bí mật nào trong nhật ký và dữ liệu sau một chuỗi thao tác', async () => {
  const env = setup();
  env.xm.requestCode('activate', 'SV260401');
  const code = env.lastCode(OFFICIAL('SV260401'));
  const v = env.xm.verifyCode('activate', 'SV260401', code);
  await env.xm.completeActivation(v.ticket, 'BiMat@2026xyz');
  await env.xm.login('student', 'SV260401', 'SaiBiMat@2026');
  await env.xm.changePassword('SV260401', 'BiMat@2026xyz', 'BiMatMoi@2026');
  const withoutMail = JSON.stringify(Object.assign({}, env.db, { mailbox: [] }));
  ['BiMat@2026xyz', 'SaiBiMat@2026', 'BiMatMoi@2026', code].forEach((secret) => assert.ok(!withoutMail.includes(secret), 'lộ ' + secret));
  assert.ok(env.saves > 0);
});

test('Nhật ký và hộp thư có giới hạn kích thước', () => {
  const env = setup({ config: { logMax: 50, mailMax: 10 } });
  for (let i = 0; i < 30; i++) { env.xm.requestCode('activate', 'SV260401'); env.tick(61e3); env.dev = 'd' + i; if (i % 4 === 3) env.tick(3600e3); }
  assert.ok(env.db.xmLog.length <= 50);
  assert.ok(env.db.mailbox.length <= 10);
});
