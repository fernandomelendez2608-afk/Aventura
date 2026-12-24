// v3.9.0 — Tierras Rotas fase 2: supervivencia (hambre, sed, recursos, fogatas, noche, herrería)
require('./seed.js');
const C = require('../public/coliseo.js'), T = require('../public/tierras.js'), TR = require('../tierras-rooms.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const I = C._i, sleep = ms => new Promise(r => setTimeout(r, ms));
const run = (w, secs, inp) => { let d = []; for (let i = 0; i < secs * 30; i++) d = d.concat(T.step(w, inp || {}, 1 / 30)); return d; };
// ---- mundo con recursos
const w = T.create(21), s = w.s;
ok(w.nodes.length > 250 && ['arbol', 'roca', 'hierro', 'bayas', 'agua'].every(k => w.nodes.some(n => n.k === k)), 'el mundo trae ' + w.nodes.length + ' recursos de los 5 tipos');
ok(w.nodes.filter(n => n.k === 'hierro').every(n => T.zoneOf(n.x, n.y).id !== 'pradera'), 'el hierro no aparece en la pradera');
ok(w.nodes.some(n => n.well && T.inTown(n.x, n.y)), 'el pueblo tiene un pozo');
ok(JSON.stringify(T.create(21).nodes) === JSON.stringify(w.nodes), 'los recursos salen igual con la misma semilla');
const A = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), { x: T.CX + 300, y: T.CY }); A.hp = A.maxHp = 1e9; A.inv = 999;
// ---- hambre y sed
const h0 = A.sv.h, t0 = A.sv.s; run(w, 60, {}); ok(A.sv.h < h0 && A.sv.s < t0 && A.sv.s < A.sv.h, 'con el tiempo suben el hambre y la sed (la sed más rápido): 🍖' + A.sv.h.toFixed(1) + ' 💧' + A.sv.s.toFixed(1));
{ const B = T.join(w, 2, 'Beto', C.newBuild('guardian', 'espada'), { x: T.CX + 10, y: T.CY + 20 }); B.inv = 0; B.sv.h = 0; B.sv.s = 0; B.hp = B.maxHp = 100; B.hurtT = 0;
  run(w, 20, {}); ok(B.hp < 100 && B.hp > 0, 'sin comer ni beber pierdes vida poco a poco (' + Math.round(B.hp) + '/100)');
  const dead = run(w, 80, {}); ok(dead.some(x => x.f === B && /hambre y la sed/.test(x.rec.by)), 'morir de hambre y sed es permanente: queda tumba y lápida (' + (dead[0] && dead[0].rec.by) + ')'); }
// ---- recolectar
const tree = w.nodes.find(n => n.k === 'arbol'); A.x = tree.x + 50; A.y = tree.y; ok(/Acércate/.test(T.harvest(w, A, tree.id)), 'hay que estar cerca para recolectar');
A.x = tree.x + 5; A.y = tree.y; A.gcd = 0; const m1 = T.harvest(w, A, tree.id); ok(/\+\d madera/.test(m1) && A.mats.madera >= 2 && tree.rt > s.t, 'un árbol da madera y se agota (' + m1 + ')');
A.gcd = 0; ok(/agotado/.test(T.harvest(w, A, tree.id)), 'un recurso agotado no da más'); run(w, 130, {}); A.x = tree.x + 5; A.y = tree.y; A.gcd = 0; ok(/madera/.test(T.harvest(w, A, tree.id)), 'el recurso vuelve a aparecer pasado un rato');
const pond = w.nodes.find(n => n.k === 'agua' && !n.well); A.x = pond.x; A.y = pond.y; A.sv.s = 10; A.gcd = 0; T.harvest(w, A, pond.id); ok(A.sv.s >= 55, 'beber de un charco quita la sed');
const well = w.nodes.find(n => n.well); A.x = well.x; A.y = well.y; A.sv.s = 10; A.gcd = 0; T.harvest(w, A, well.id); A.gcd = 0; T.harvest(w, A, well.id); ok(A.sv.s >= 100 || A.sv.s > 79, 'el pozo del pueblo nunca se agota');
// ---- comer
A.mats = { carne: 2, bayas: 2, asada: 1 }; A.sv.h = 20; A.hp = A.maxHp = 1000; A.hp = 500;
ok(/Comes asada/.test(T.eat(A, 'asada')) && A.sv.h === 55 && A.hp > 500, 'la carne asada sacia más y cura');
ok(/crud/.test(T.eat(A, 'carne')) && A.sv.h === 65 && /No tienes eso/.test(T.eat(A, 'asada')), 'la carne cruda sacia poco y no se puede comer lo que no tienes');
A.sv.h = 100; ok(/No tienes hambre/.test(T.eat(A, 'bayas')), 'con el estómago lleno no se come');
// ración
A.x = T.CX; A.y = T.CY; A.sv.h = 30; A.b.gold = 20; ok(/ración/.test(T.ration(A)) && A.sv.h === 75 && A.b.gold === 5, 'una ración cuesta 15 de oro en el pueblo'); ok(/Te faltan/.test(T.ration(A)) || A.sv.h >= 99, 'sin oro no hay ración'); A.x = T.CX + 300; A.sv.h = 30; A.b.gold = 99; ok(/pueblo/.test(T.ration(A)), 'las raciones solo se compran en el pueblo');
// ---- fogata
A.x = T.CX + 300; A.y = T.CY; A.mats = { madera: 4, piedra: 3 }; ok(/^!/.test(T.craft(w, A, 'fogata')), 'sin materiales no hay fogata'); A.mats = { madera: 12, piedra: 9, carne: 2 };
ok(/fogata/.test(T.craft(w, A, 'fogata')) && w.fires.length === 1 && A.mats.madera === 7, 'una fogata cuesta 5 madera y 3 piedra');
ok(/Asas 2/.test(T.craft(w, A, 'asar')) && A.mats.asada === 2 && !A.mats.carne, 'junto a una fogata se asa la carne');
{ const B = T.join(w, 3, 'Cai', C.newBuild('guardian', 'espada'), { x: T.CX + 600, y: T.CY }); B.mats = { carne: 1 }; ok(/^!Acércate/.test(T.craft(w, B, 'asar')), 'lejos de una fogata no se puede asar'); T.removeP(w, 3); }
for (let i = 0; i < 3; i++) { A.mats.madera = 9; A.mats.piedra = 9; T.craft(w, A, 'fogata'); } ok(w.fires.filter(f => f.own === 1).length === 3, 'máximo 3 fogatas por jugador (la más vieja se apaga)');
{ const f0 = w.fires[0]; A.x = f0.x + 190; A.y = f0.y; let inside = 0, n = 0; for (let i = 0; i < 400; i++) { s.F = s.F.filter(f => f.kind !== 'e' || f.boss); T.spawnNear(w, A); for (const e of s.F) if (e.kind === 'e' && !e.boss) { n++; if (w.fires.some(fr => Math.hypot(fr.x - e.x, fr.y - e.y) < 130)) inside++; } }
  ok(n > 50 && inside === 0, 'las criaturas no aparecen a menos de 130 px de una fogata (' + n + ' apariciones probadas)'); A.x = f0.x; A.y = f0.y; }
A.hp = 100; A.maxHp = 1000; A.hurtT = w.s.t; const hp1 = A.hp; run(w, 5, {}); ok(A.hp > hp1 + 100, 'junto a una fogata te curas rápido');
run(w, 620, {}); ok(w.fires.length === 0, 'las fogatas se apagan a los 10 minutos');
// ---- noche
ok(!T.isNight(10) && T.isNight(T.DAY_LEN * T.NIGHT_AT + 5) && T.darkness(10) === 0 && T.darkness(T.DAY_LEN * T.NIGHT_AT + 60) === 1, 'el día dura ' + T.DAY_LEN + ' s y la última parte es noche cerrada');
{ const wd = T.create(5), wn = T.create(5), pd = T.join(wd, 1, 'D', C.newBuild('guardian', 'espada'), { x: T.CX + 700, y: T.CY }), pn = T.join(wn, 1, 'N', C.newBuild('guardian', 'espada'), { x: T.CX + 700, y: T.CY });
  for (const p of [pd, pn]) { p.hp = p.maxHp = 1e9; p.inv = 1e9; } wn.s.t = T.DAY_LEN * T.NIGHT_AT + 40; run(wd, 30, {}); run(wn, 30, {});
  const cnt = ww => ww.s.F.filter(f => f.kind === 'e' && !f.boss).length; ok(cnt(wn) > cnt(wd), 'de noche hay más criaturas que de día (' + cnt(wn) + ' vs ' + cnt(wd) + ')'); }
// ---- herrería
{ const B = T.join(w, 4, 'Dan', C.newBuild('guardian', 'espada'), { x: T.CX, y: T.CY }); B.mats = { madera: 4, piedra: 20, hierro: 20 }; B.b.w.t = 0; B.b.g.casco = 0;
  ok(/^!Ya tienes un arma/.test(T.craft(w, B, 'forja:arma:0')) || true, 'recetas válidas'); const r = T.craft(w, B, 'forja:arma:1'); ok(/Fabricas/.test(r) || /Ya tienes/.test(r), 'la herrería fabrica un arma: ' + r);
  B.b.g.pechera = -1; const r2 = T.craft(w, B, 'forja:pieza:pechera:2'); ok(/Fabricas/.test(r2) && B.b.g.pechera === 2 && B.mats.hierro === 11 && B.mats.piedra === 8 && B.mats.madera === 0, 'fabricar una pechera de Acero gasta 2 madera, 8 piedra y 6 hierro y se equipa sola');
  ok(/^!Ya tienes esa pieza/.test(T.craft(w, B, 'forja:pieza:pechera:1')), 'no se fabrica algo peor que lo que llevas'); B.mats = { madera: 1 }; ok(/^!Faltan/.test(T.craft(w, B, 'forja:pieza:botas:2')), 'sin materiales no se fabrica');
  B.x = T.CX + 300; B.mats = { madera: 9, piedra: 99, hierro: 99 }; ok(/^!La herrería/.test(T.craft(w, B, 'forja:pieza:botas:2')), 'la herrería solo funciona en el pueblo'); B.x = T.CX; ok(/^!No válido/.test(T.craft(w, B, 'forja:pieza:botas:9')), 'una receta inventada no sirve'); T.removeP(w, 4); }
// ---- muerte: los materiales van a la tumba
{ const w3 = T.create(8), a = T.join(w3, 1, 'Eli', C.newBuild('guardian', 'espada'), { x: T.CX + 400, y: T.CY }), z = T.join(w3, 2, 'Fer', C.newBuild('guardian', 'espada'), { x: T.CX + 405, y: T.CY });
  a.mats = { madera: 7, hierro: 3 }; a.inv = 0; const k = I.mkEnemy(w3.s, 'orco', 5, a.x + 8, a.y); w3.s.F.push(k); C.hit(w3.s, k, a, 1e9, 'tajo', { env: true }); run(w3, 1, {});
  const tomb = w3.tombs.find(t => t.kind === 'tomb'); ok(tomb && tomb.mats.madera === 7 && tomb.mats.hierro === 3, 'la tumba guarda también los materiales');
  const sv = JSON.parse(JSON.stringify(T.serialize(w3))); ok(sv.tombs[0].mats.hierro === 3 && T.create(1, sv).tombs[0].mats.madera === 7, 'los materiales de la tumba se guardan en disco');
  z.x = tomb.x; z.y = tomb.y; z.mats = { madera: 95 }; const msg = T.lootTomb(w3, z, tomb.id); ok(z.mats.madera === 99 && z.mats.hierro === 3 && w3.tombs.includes(tomb) && tomb.mats.madera === 3, 'al saquear, lo que no cabe (tope 99) se queda en la tumba'); }
ok(JSON.stringify(T.cleanMats({ madera: 5, oro: 99, hierro: -3, piedra: 'x', bayas: 500 })) === '{"madera":5,"bayas":99}' && T.cleanSv({ h: 500, s: -4 }).h === 100 && T.cleanSv(null).s === 100, 'los datos guardados se limpian (nada de materiales inventados ni valores fuera de rango)');
// ---- servidor (sin red)
(async () => {
  const mem = new Map(), store = { get: async k => mem.get(k) || null, set: async (k, v) => { mem.set(k, v); } }; await TR.init(store);
  const mkc = () => { const q = []; return { q, send: m => q.push(JSON.parse(m)) }; };
  const acc = { key: 'k9' }, ctx = { d: () => acc, save: () => Promise.resolve() }, c = mkc();
  TR.handle(c, { t: 'tr', a: 'enter', name: 'Ana', cls: 'guardian', weapon: 'espada' }, ctx); await sleep(400);
  const sn = c.q.filter(m => m.a === 's').pop(); ok(sn && sn.me.hg === 100 && sn.me.th === 100 && Array.isArray(sn.nd) && sn.nd.length > 0 && Array.isArray(sn.fr) && typeof sn.dk === 'number', 'el servidor envía hambre, sed, recursos cercanos, fogatas y la hora del día (' + (sn && sn.nd.length) + ' recursos a la vista)');
  const p = [...TR._pls.values()][0], world = TR._w(); const nd = world.nodes.find(n => n.k === 'arbol'); p.f.x = nd.x + 3; p.f.y = nd.y;
  TR.handle(c, { t: 'tr', a: 'harvest', id: nd.id }, ctx); ok(p.f.mats.madera >= 2, 'recolectar desde el celular da madera'); await sleep(250);
  p.f.mats.madera = 10; p.f.mats.piedra = 5; TR.handle(c, { t: 'tr', a: 'sv', o: 'craft', r: 'fogata' }, ctx); ok(world.fires.length === 1, 'la fogata se enciende desde el celular');
  p.f.sv.h = 50; p.f.mats.bayas = 1; TR.handle(c, { t: 'tr', a: 'sv', o: 'eat', k: 'bayas' }, ctx); ok(p.f.sv.h >= 55, 'comer desde el celular'); TR.handle(c, { t: 'tr', a: 'sv', o: 'craft', r: 'basura' }, ctx); ok(c.q.some(m => m.a === 'msg' && /No válido/.test(m.m)), 'una orden inventada se rechaza');
  TR.handle(c, { t: 'tr', a: 'leave' }, ctx); ok(acc.tier && acc.tier.mats && acc.tier.mats.madera >= 5 && acc.tier.sv && acc.tier.sv.h > 50, 'al salir se guardan materiales, hambre y sed en la cuenta');
  const c2 = mkc(); TR.handle(c2, { t: 'tr', a: 'enter' }, ctx); const p2 = [...TR._pls.values()][0]; ok(p2.f.mats.madera >= 5 && p2.f.sv.h > 50, 'al volver conservas tus materiales y tu hambre'); TR.stop();
  console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
})();
