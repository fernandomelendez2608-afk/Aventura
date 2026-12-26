// v3.22.2 — laberinto: junto a la escalera de bajada debe dibujarse el botón «Bajar» (antes la hoja de la unidad fallaba)
const fs = require('fs'), vm = require('vm');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
const grab = n => { const i = h.indexOf('function ' + n + '('); if (i < 0) throw new Error('falta ' + n); let d = 0, j = h.indexOf('{', i); for (let k = j; k < h.length; k++) { if (h[k] === '{') d++; else if (h[k] === '}' && --d === 0) return h.slice(i, k + 1); } };
const ctx = { esc: s => String(s), jattr: o => JSON.stringify(o), S: null }; vm.createContext(ctx);
vm.runInContext(['dgOf', 'dgBtn', 'dgUnitHtml'].map(grab).join('\n'), ctx);
const mk = (lab, exit) => ({ dungeons: [{ id: 1, name: 'Piso', exit: exit || { x: 1, y: 1 }, lab: Object.assign({ down: { x: 8, y: 8 }, open: true, final: false, f: 1 }, lab) }] });
const run = (S, u) => { ctx.S = S; return vm.runInContext('dgUnitHtml(' + JSON.stringify(u) + ')', ctx); };
let r = run(mk({}), { id: 3, name: 'Ana', dg: 1, x: 8, y: 9 }); ok(/Bajar con Ana/.test(r) && /"d":"down"/.test(r), 'junto a la escalera abierta aparece el botón «Bajar»');
r = run(mk({ open: false }), { id: 3, name: 'Ana', dg: 1, x: 7, y: 7 }); ok(/sellada/.test(r) && !/Bajar con/.test(r), 'si el jefe sigue vivo se explica que la escalera está sellada');
r = run(mk({ final: true }), { id: 3, name: 'Ana', dg: 1, x: 8, y: 7 }); ok(/Último piso/.test(r), 'en el último piso dice que hay que vencer al jefe');
r = run(mk({ f: 2 }), { id: 3, name: 'Ana', dg: 1, x: 1, y: 2 }); ok(/Subir con Ana/.test(r), 'junto a la escalera de subida aparece «Subir»');
r = run(mk({}), { id: 3, name: 'Ana', dg: 1, x: 4, y: 4 }); ok(/Dentro de la piso/i.test(r) && !/Bajar/.test(r), 'lejos de las escaleras solo muestra la ayuda');
console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
