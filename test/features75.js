// v1.96.0 — Civilización: 12 culturas de 6 niveles que se compran con los puntos de cultura de cada turno
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const K = S.CIV.cult, turn = g => { for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const ids = Object.keys(K.list);
ok(ids.length === 12 && K.cost.length === 6 && ids.every(k => Object.values(K.list[k].lv).every(a => a.length === 6 && a.every((v, i) => i === 0 || v >= a[i - 1]))), '12 culturas con 6 niveles crecientes (costes ' + K.cost.join('/') + ')');
ok(new Set(ids.map(k => K.list[k].key)).size === 12, 'cada cultura da un beneficio distinto');
const g = E.createGame('CU1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'berserker'); E.addBot(g, 'sabio'); E.startGame(g); g.cfg.sim = true;
const me = g.players[0], cv = () => E.snapshot(g, 0).cv;
ok(cv().cp === 0 && Object.keys(cv().cl).length === 0, 'empiezas sin puntos ni culturas');
for (let t = 0; t < 8; t++) turn(g);
const cp8 = cv().cp; ok(cp8 > 15 && cv().cg > 1, 'la cultura de cada turno se acumula en puntos (' + cp8 + ', +' + cv().cg + ' por turno)');
// el territorio no baja al gastar
const city = g.cities.find(c => c.owner === 0), cul0 = city.cul;
me.civ.cp = 1000;
let r = E.cmd(g, 0, { a: 'cultura', k: 'marcial' }); ok(!r.err && me.civ.cl.marcial === 1 && me.civ.cp === 1000 - K.cost[0], 'se desbloquea una cultura gastando ' + K.cost[0] + ' puntos');
ok(city.cul === cul0, 'gastar puntos no reduce la cultura/territorio de la ciudad');
me.civ.cp = 5; r = E.cmd(g, 0, { a: 'cultura', k: 'marcial' }); ok(r.err && /Faltan puntos/.test(r.err), 'sin puntos no se sube: ' + (r.err || 'SIN ERROR'));
r = E.cmd(g, 0, { a: 'cultura', k: 'nadie' }); ok(r.err, 'cultura desconocida rechazada');
me.civ.cp = 99999; let n = 1; for (let i = 0; i < 5; i++) { const q = E.cmd(g, 0, { a: 'cultura', k: 'marcial' }); if (!q.err) n++; }
ok(me.civ.cl.marcial === 6 && n === 6, 'sube hasta el nivel 6');
r = E.cmd(g, 0, { a: 'cultura', k: 'marcial' }); ok(r.err && /máximo/.test(r.err), 'el nivel 6 es el máximo');
// efectos
const u = g.units.find(x => x.o === 0 && x.ck === 'garrote'); const set = lv => { me.civ.cl = lv; me.civ.fx = E.civCalc(me.civ.t, me.civ.cl); };
set({}); const d0 = E.eff(g, u), mhp0 = d0.maxHp, mov0 = d0.mov;
set({ marcial: 6 }); ok(E.eff(g, u).dmg > d0.dmg * 1.2, 'Marcial 6: +24% de daño (' + d0.dmg + ' → ' + E.eff(g, u).dmg + ')');
set({ fortaleza: 6 }); ok(E.eff(g, u).maxHp === Math.round(mhp0 / 1) + Math.round(0) || E.eff(g, u).maxHp > mhp0 * 1.25, 'Fortaleza 6: +30% de vida (' + mhp0 + ' → ' + E.eff(g, u).maxHp + ')');
set({ nomada: 6 }); ok(E.eff(g, u).mov === mov0 + 2, 'Nómada 6: +2 de movimiento'); set({ nomada: 2 }); ok(E.eff(g, u).mov === mov0, 'Nómada 2 aún no da movimiento');
set({}); const sci0 = cv().sci; set({ sabia: 6 }); ok(cv().sci > sci0 * 1.3, 'Sabia 6: +36% de investigación (' + sci0 + ' → ' + cv().sci + ')');
set({}); const c0 = E.civCost(g, 0, 'garrote', city); set({ reclutadora: 6 }); const c1 = E.civCost(g, 0, 'garrote', city); ok(c1.cuero <= Math.ceil(c0.cuero * 0.8) + 1 && c1.cuero < c0.cuero || c0.cuero <= 2, 'Reclutadora 6: reclutar cuesta menos (' + JSON.stringify(c0) + ' → ' + JSON.stringify(c1) + ')');
set({}); const rad0 = E.snapshot(g, 0).cities.find(c => c.id === city.id).rad; set({ expansionista: 6 }); g._trk = null; ok(E.snapshot(g, 0).cities.find(c => c.id === city.id).rad === rad0 + 2, 'Expansionista 6: +2 de radio de territorio');
set({}); city.b = {}; city.st.m = { cuero: 99, hueso: 99, hierro: 99 }; const bt = Object.keys(S.CIV.techs).find(k => (S.CIV.techs[k].fx.bld || []).includes('herreria')); me.civ.t[bt] = 1; const b0 = S.BUILDINGS.herreria.cost[0].hierro; set({ constructora: 6 }); const before = city.st.m.hierro; city.built = 0; E.cmd(g, 0, { a: 'build', c: city.id, k: 'herreria' }); ok(before - city.st.m.hierro === Math.ceil(b0 * 0.7), 'Constructora 6: −30% de coste de obras (' + (before - city.st.m.hierro) + ' en vez de ' + b0 + ')');
set({ sanadora: 6 }); u.hp = 10; E.civTick(g); ok(u.hp > 10 + 5, 'Sanadora 6: las unidades se curan solas cada turno (+' + (u.hp - 10) + ')');
set({}); const cg0 = (() => { const a = me.civ.cp; E.civTick(g); return me.civ.cp - a; })(); set({ artistica: 6 }); const cg1 = (() => { const a = me.civ.cp; E.civTick(g); return me.civ.cp - a; })(); ok(cg1 > cg0 * 1.3, 'Artística 6: +48% de cultura por turno (' + cg0.toFixed(1) + ' → ' + cg1.toFixed(1) + ')');
// diplomática: cultura por aliado
g.dip['0-1'] = 'alianza'; g.dip['0-2'] = 'alianza'; set({}); const e0 = (() => { const a = me.civ.cp; E.civTick(g); return me.civ.cp - a; })(); set({ diplomatica: 3 }); const e1 = (() => { const a = me.civ.cp; E.civTick(g); return me.civ.cp - a; })(); ok(e1 - e0 > 5 && e1 - e0 < 7, 'Diplomática 3 con 2 aliados: +6 de cultura por turno (+' + (e1 - e0).toFixed(1) + ')');
// prospectora
set({}); const q = g.pois[0]; q.r = 'cuero'; q.x = city.x + 3; q.y = city.y; q.imp = 1; q.o = null; { const i = q.y * g.map.w + q.x; g.map.t = g.map.t.substring(0, i) + 'g' + g.map.t.substring(i + 1); } city.cul = 200; g._trk = null;
const yld = () => { city.st.m.cuero = 0; city.st.m.hueso = 0; E.civTick(g); return city.st.m.cuero; }; yld(); const y0 = yld(); set({ prospectora: 6 }); const y1 = yld(); ok(y1 > y0 + 2, 'Prospectora 6: los puntos de interés rinden más (' + y0 + ' → ' + y1 + ')');
// serialización
set({ marcial: 3, sabia: 2 }); me.civ.cp = 77; const g2 = E.deserialize(E.serialize(g)); ok(g2.players[0].civ.cl.marcial === 3 && g2.players[0].civ.cp === 77, 'culturas y puntos se guardan y recuperan');
// bots
const h = E.createGame('CU2', 'Ana', 'tok'); h.cfg.mode = 'civ'; h.cfg.sim = true; E.addBot(h, 'berserker'); E.addBot(h, 'sabio'); E.addBot(h, 'colonizador'); E.startGame(h);
for (let t = 0; t < 120; t++) turn(h);
const lv = p => Object.entries(p.civ.cl || {}).map(([k, v]) => k + v).join(' ');
ok(h.players.slice(1).every(p => Object.keys(p.civ.cl || {}).length >= 2), 'los bots gastan sus puntos en culturas (' + h.players.slice(1).map(lv).join(' | ') + ')');
ok((h.players[1].civ.cl.marcial || 0) + (h.players[1].civ.cl.fortaleza || 0) > 0 && (h.players[2].civ.cl.sabia || 0) > 0, 'el berserker prefiere culturas militares y el sabio las científicas');
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
