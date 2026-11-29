/* Render the public homepage from the same templates used in the browser. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = path.resolve(process.argv[2]);
const storage = { getItem: () => null, setItem() {}, removeItem() {} };
const context = {
  localStorage: storage,
  sessionStorage: storage,
  scrollY: 0,
  document: {
    documentElement: { classList: { toggle() {} } },
    addEventListener() {},
    createElement: () => ({ style: {}, addEventListener() {}, setAttribute() {} }),
    body: { appendChild() {} },
  },
  addEventListener() {},
};
context.window = context;
vm.createContext(context);

const scripts = [
  'data.js', 'ui.js', 'public.js', 'student.js', 'admin.js', 'extra.js',
  'v4-core.js', 'v4-dien.js', 'v4-luutru.js', 'v5-khach.js',
];
for (const name of scripts) {
  vm.runInContext(fs.readFileSync(path.join(source, 'js', name), 'utf8'), context, {
    filename: name,
    timeout: 5000,
  });
}
context.KTX.db.session = null;
const html = context.App.pages['trang-chu'].render();
if (!html.includes('id="h13-title"') || html.includes('undefined')) {
  throw new Error('The public homepage did not render correctly');
}
process.stdout.write(html);
