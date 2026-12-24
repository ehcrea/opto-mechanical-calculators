/* Loads the calculator definitions of js/app.js without a browser, for the tests. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const app = read('app.js'), end = app.indexOf('/* ---------- state ---------- */');
const ctx = vm.createContext({ console });
vm.runInContext(['data.js', 'calc.js'].map(read).join('\n') + '\n' + app.slice(0, end) + '\nglobalThis.CALCS_ = CALCS; globalThis.TOOLS_ = { SK, SKDEFS, MET, GLS, fq, esc, D2R }; }', ctx);
module.exports = { CALCS: ctx.CALCS_, TOOLS: ctx.TOOLS_ };
