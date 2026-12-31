// v3.10.0 — Tierras Rotas fase 3: guaridas con jefe y misiones del tablón
require('./seed.js');
const C = require('../public/coliseo.js'), T = require('../public/tierras.js'), TR = require('../tierras-rooms.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const I = C._i, sleep = ms => new Promise(r => setTimeout(r, ms));
const run = (w, secs, inp) => { let d = []; for (let i = 0; i < secs * 30; i++) d = d.concat(T.step(w, inp || {}, 1 / 30)); return d; };
const kill = (w, f, by) => { f.hp = 0; I.kill(w.s, f, by); };
// ---- guaridas
const w = T.create(31), s = w.s;
ok(T.LAIRS.length === 8 && T.LAIRS.every(l => T.zoneOf(l.x, l.y).id !== 'pradera' && l.x > 60 && l.x < T.WW - 60 && l.y > 60 && l.y < T.WH - 60), '8 guaridas repartidas en el Bosque y la Desolación, dentro del mapa');
ok(w.lairs.every(l => s.F.filter(f => f.lair === l.id).length === 6 && s.F.some(f => f.lair === l.id && f.boss)), 'cada guarida tiene un jefe y 5 élites de escolta');
ok(new Set(T.LAIRS.map(l => l.id)).size === 8 && T.LAIRS.every(l => C.BOSS[l.id]), 'cada guarida tiene un jefe distinto del bestiario');
const L = w.lairs[0], boss = s.F.find(f => f.lair === L.id && f.boss), esc0 = s.F.filter(f => f.lair === L.id && !f.boss);
ok(esc0.every(f => f.elite) && boss.lvl > esc0[0].lvl, 'la escolta son élites y el jefe tiene más nivel');
// la guarida no se borra aunque no haya nadie cerca
const P = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), { x: T.CX, y: T.CY }); run(w, 6, {}); ok(s.F.filter(f => f.lair === L.id).length === 6, 'sin jugadores cerca la guarida sigue ahí (no se limpia)');
// vencer al jefe
P.x = boss.x + 10; P.y = boss.y; P.inv = 999; P.hp = P.maxHp = 1e9; s.t += 1;
kill(w, boss, P); const chest = w.tombs.find(t => t.name === 'Cofre');
ok(chest && chest.items.length === 4 && chest.mats.hierro >= 4 && chest.gold > 0, 'el jefe deja un cofre con 4 objetos, materiales y oro (' + (chest && chest.items.length) + ' objetos)');
ok(L.dead && L.rt === T.LAIR_RESPAWN, 'la guarida se reinicia a los ' + T.LAIR_RESPAWN / 60 + ' min');
s.t += 1; w.tombs.forEach(t => { if (t.name !== 'Cofre') t.t0 = s.t - 99999; }); run(w, 200, {}); ok(w.tombs.includes(chest), 'el cofre dura más que un botín normal (10 min)');
P.x = chest.x + 4; P.y = chest.y; P.b.inv = []; const msg = T.lootTomb(w, P, chest.id); ok(/Recogiste 4 objetos/.test(msg) && /materiales/.test(msg) && P.mats.hierro >= 4 && !w.tombs.includes(chest), 'saquear el cofre da objetos y materiales: ' + msg);
P.x = T.CX; P.y = T.CY; P.hp = P.maxHp = 1e9; run(w, T.LAIR_RESPAWN + 10, {}); ok(!L.dead && s.F.filter(f => f.lair === L.id && !f.dead).length === 6 && s.F.some(f => f.lair === L.id && f.boss && !f.dead), 'tras el tiempo, el jefe y su escolta reaparecen');
// ---- tablón de misiones
const D = 20450, q = T.questsFor(D);
ok(q.length === 6 && q.filter(x => x.t === 'caza').length === 3 && q.filter(x => x.t === 'recolecta').length === 2 && q.filter(x => x.t === 'guarida').length === 1, 'el tablón ofrece 6 misiones: 3 de caza, 2 de recolección y 1 de guarida');
ok(JSON.stringify(q) === JSON.stringify(T.questsFor(D)) && JSON.stringify(q) !== JSON.stringify(T.questsFor(D + 1)), 'son las mismas para todos en el día y cambian al día siguiente');
ok(q.every(x => x.g > 0 && x.x > 0 && x.n >= 1) && new Set(q.map(x => x.id)).size === 6 && q.filter(x => x.t === 'recolecta').every(x => ['madera', 'piedra', 'bayas', 'carne', 'hierro'].includes(x.k)) && q.filter(x => x.t === 'caza').every(x => C.FOES[x.k]), 'las misiones son válidas (premios, ids únicos, criaturas y materiales que existen)');
for (let d = 20000; d < 20100; d++) { const qq = T.questsFor(d); if (new Set(qq.filter(x => x.t === 'recolecta').map(x => x.k)).size !== 2) { ok(false, 'dos recolecciones iguales el día ' + d); break; } }
const A = T.join(w, 2, 'Beto', C.newBuild('guardian', 'espada'), { x: T.CX + 300, y: T.CY });
ok(/^!El tablón/.test(T.qAccept(w, A, q[0].id, D)), 'el tablón solo funciona en el pueblo'); A.x = T.CX; A.y = T.CY;
ok(/aceptada/.test(T.qAccept(w, A, q[0].id, D)) && A.q.length === 1 && /^!Ya la tienes/.test(T.qAccept(w, A, q[0].id, D)), 'aceptar una misión (no dos veces la misma)');
T.qAccept(w, A, q[1].id, D); T.qAccept(w, A, q[2].id, D); ok(/^!Solo puedes llevar 3/.test(T.qAccept(w, A, q[3].id, D)) && A.q.length === 3, 'máximo 3 misiones a la vez');
ok(/^!Esa misión ya no está/.test(T.qAccept(w, A, 999, D)), 'una misión inventada se rechaza');
ok(/Abandonada|abandonada/.test(T.qDrop(A, q[2].id)) && A.q.length === 2, 'se puede abandonar una misión');
// caza: progreso al matar
const qc = A.q[0], tipo = qc.k; ok(/^!Aún no/.test(T.qTurn(w, A, qc.id)), 'no se entrega una misión sin cumplir');
A.x = T.CX + 300; A.y = T.CY; A.inv = 999; A.hp = A.maxHp = 1e9; for (let i = 0; i < qc.n; i++) { const e = I.mkEnemy(s, tipo, 2, A.x + 10, A.y); s.F.push(e); kill(w, e, A); }
ok(qc.p === qc.n, 'matar la criatura pedida suma al progreso (' + qc.p + '/' + qc.n + ')');
const otro = I.mkEnemy(s, tipo === 'lobo' ? 'orco' : 'lobo', 2, A.x + 10, A.y); s.F.push(otro); const p0 = A.q[1].p; kill(w, otro, A); ok(A.q[1].p === p0 && qc.p === qc.n, 'matar otra criatura no cuenta');
ok(/^!Entrégala en el pueblo/.test(T.qTurn(w, A, qc.id)), 'se entrega en el pueblo'); A.x = T.CX; A.y = T.CY; const g0 = A.b.gold, x0 = A.b.xp + A.b.lvl * 1000;
ok(/cumplida/.test(T.qTurn(w, A, qc.id)) && A.b.gold === g0 + qc.g && (A.b.xp + A.b.lvl * 1000) > x0 && A.qd.includes(qc.id) && !A.q.some(x => x.id === qc.id), 'entregar da oro y experiencia y la marca como hecha hoy');
ok(/^!Ya la cumpliste hoy/.test(T.qAccept(w, A, qc.id, D)), 'no se repite la misma misión el mismo día');
// recolección
const qr = q.find(x => x.t === 'recolecta'); A.q = []; A.qd = []; A.mats = {}; T.qAccept(w, A, qr.id, D); ok(/^!Te faltan/.test(T.qTurn(w, A, qr.id)), 'sin materiales no se entrega');
A.mats = { [qr.k]: qr.n + 3 }; const g1 = A.b.gold; ok(/cumplida/.test(T.qTurn(w, A, qr.id)) && A.mats[qr.k] === 3 && A.b.gold === g1 + qr.g, 'la entrega gasta los materiales pedidos y da la recompensa');
// guarida
const qg = q.find(x => x.t === 'guarida'); A.q = []; A.qd = []; T.qAccept(w, A, qg.id, D); const lg = w.lairs.find(l => l.id === qg.k), bg = s.F.find(f => f.lair === lg.id && f.boss && !f.dead);
A.x = bg.x; A.y = bg.y + 10; kill(w, bg, A); ok(A.q[0].p === 1, 'vencer al jefe de la guarida cumple la misión'); A.x = T.CX; A.y = T.CY; A.b.inv = []; const rg = T.qTurn(w, A, qg.id); ok(/cumplida.* y /.test(rg), 'la misión de guarida da además un objeto (' + rg + ')');
ok(T.cleanQ([{ id: 5, t: 'caza', k: 'lobo', n: 8, p: 3, g: 10, x: .3 }, { t: 'x' }, null]).length === 1 && T.cleanQ('x').length === 0 && T.cleanQ(Array(9).fill({ id: 1, t: 'caza', k: 'lobo', n: 1, p: 0, g: 1, x: 0 })).length === 3 && T.cleanQ([{ id: 1, t: 'caza', k: 'lobo', n: 9999, p: 9999, g: 9e9, x: 99 }])[0].g === 2000, 'las misiones guardadas se limpian (nada fuera de rango)');
// ---- servidor (sin red)
(async () => {
  const mem = new Map(), store = { get: async k => mem.get(k) || null, set: async (k, v) => { mem.set(k, v); } }; await TR.init(store);
  const mkc = () => { const qq = []; return { q: qq, send: m => qq.push(JSON.parse(m)) }; };
  const acc = { key: 'q1' }, ctx = { d: () => acc, save: () => Promise.resolve() }, c = mkc();
  TR.handle(c, { t: 'tr', a: 'enter', name: 'Ana', cls: 'guardian', weapon: 'espada' }, ctx); await sleep(400);
  const sn = c.q.filter(m => m.a === 's').pop(); ok(sn.me.bd && sn.me.bd.length === 6 && Array.isArray(sn.me.q), 'en el pueblo el servidor envía el tablón (6 misiones) y tus misiones activas');
  const id = sn.me.bd[0].id; TR.handle(c, { t: 'tr', a: 'q', o: 'accept', id }, ctx); await sleep(250);
  const sn2 = c.q.filter(m => m.a === 's').pop(); ok(sn2.me.q.length === 1 && sn2.me.q[0].id === id && sn2.me.bd.length === 5, 'aceptar desde el celular: la misión pasa del tablón a tus misiones');
  TR.handle(c, { t: 'tr', a: 'q', o: 'turn', id }, ctx); ok(c.q.some(m => m.a === 'msg' && /Aún no/.test(m.m)), 'el servidor no deja entregar sin cumplir');
  const p = [...TR._pls.values()][0]; p.f.q[0].p = p.f.q[0].n; const g0b = p.f.b.gold; TR.handle(c, { t: 'tr', a: 'q', o: 'turn', id }, ctx); ok(p.f.b.gold > g0b && acc.tier.qd.includes(id), 'entregar desde el celular da la recompensa y se guarda en la cuenta');
  TR.handle(c, { t: 'tr', a: 'q', o: 'rara', id }, ctx); ok(c.q.some(m => m.a === 'msg' && /No válido/.test(m.m)), 'una orden inventada se rechaza');
  const id2 = sn2.me.bd[1].id; TR.handle(c, { t: 'tr', a: 'q', o: 'accept', id: id2 }, ctx); TR.handle(c, { t: 'tr', a: 'leave' }, ctx); ok(acc.tier.q.length === 1 && acc.tier.q[0].id === id2, 'al salir se guardan las misiones activas');
  const c2 = mkc(); TR.handle(c2, { t: 'tr', a: 'enter' }, ctx); const p2 = [...TR._pls.values()][0]; ok(p2.f.q.length === 1 && p2.f.q[0].id === id2 && p2.f.qd.includes(id), 'al volver conservas tus misiones y las que ya cumpliste hoy'); TR.stop();
  console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
})();
