/* Export only the repository's generated demonstration data, never browser storage. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = path.resolve(__dirname, '../ktx-website/js');
const storage = { getItem: () => null, setItem() {}, removeItem() {} };
const context = {
  localStorage: storage, sessionStorage: storage, scrollY: 0,
  document: {
    documentElement: { classList: { toggle() {} } }, addEventListener() {},
    createElement: () => ({ style: {}, addEventListener() {}, setAttribute() {} }),
    body: { appendChild() {} },
  }, addEventListener() {},
};
context.window = context;
vm.createContext(context);
for (const name of ['data', 'ui', 'public', 'student', 'admin', 'extra', 'v4-core', 'v4-dien', 'v4-luutru', 'v5-khach', 'v14-dichvu']) {
  vm.runInContext(fs.readFileSync(path.join(source, name + '.js'), 'utf8'), context, { filename: name, timeout: 10000 });
}
context.App.v4.ensure();
const db = context.KTX.db;
db.session = null;
delete db.adminPw;
for (const student of db.students) delete student.password;
// Legacy sample contracts refer to former residents omitted by the prototype.
// Preserve the contracts and label the missing profiles explicitly as historical placeholders.
const ids = new Set(db.students.map(s => s.id));
for (const contract of db.contracts) {
  if (!contract.student || ids.has(contract.student)) continue;
  ids.add(contract.student);
  db.students.push({id: contract.student, name: 'Hồ sơ lịch sử ' + contract.student,
    email: '', phone: '', faculty: '', cls: '', course: '', room: null, bed: null,
    status: 'da-tra', hidden: true, historicalPlaceholder: true, avatar: 'av_hoanganh',
    emergency: {name: '', relation: '', phone: ''}});
}
process.stdout.write(JSON.stringify(db));
