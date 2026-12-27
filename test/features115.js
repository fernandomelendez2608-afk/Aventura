// v3.22.3 — el protagonista diseñado debe verse también para su dueño (ptUnit ya pasa el diseño `hd`)
const fs = require('fs'), vm = require('vm');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
const i = h.indexOf('function ptUnit('); let d = 0, j = h.indexOf('{', i), e = j; for (; e < h.length; e++) { if (h[e] === '{') d++; else if (h[e] === '}' && --d === 0) break; }
const ctx = { SH: { ptSeed: n => n } }; vm.createContext(ctx); vm.runInContext(h.slice(i, e + 1), ctx);
const hd = { sx: 'F', hair: 3, skin: 2 };
let o = vm.runInContext('ptUnit', ctx)({ id: 4, hd, hr: 1, sx: 'F', eq: {} });
ok(o.hd && o.hd.hair === 3, 'la unidad propia lleva su diseño al dibujarse');
o = vm.runInContext('ptUnit', ctx)({ id: 5, sx: 'M', eq: {} }); ok(o.hd === undefined, 'sin diseño sigue usando el aspecto por defecto');
console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
