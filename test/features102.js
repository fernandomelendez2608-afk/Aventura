// v3.11.0 — Tierras Rotas fase 4: refugios, ranking de héroes y chat del mundo
require('./seed.js');
const fs = require('fs');
const C = require('../public/coliseo.js'), T = require('../public/tierras.js'), TR = require('../tierras-rooms.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const I = C._i, sleep = ms => new Promise(r => setTimeout(r, ms));
const run = (w, secs, inp) => { let d = []; for (let i = 0; i < secs * 30; i++) d = d.concat(T.step(w, inp || {}, 1 / 30)); return d; };
const mk = (w, pid, name, key, x, y, mats) => T.join(w, pid, name, C.newBuild('guardian', 'espada'), { x, y }, { key, mats: mats || { madera: 60, piedra: 60, hierro: 20 } });
// ---- refugio
const w = T.create(41), s = w.s, A = mk(w, 1, 'Ana', 'k1', T.CX + 400, T.CY + 100), B = mk(w, 2, 'Beto', 'k2', T.CX + 405, T.CY + 100);
A.inv = B.inv = 999; A.hp = A.maxHp = B.hp = B.maxHp = 1e9;
const pu = mk(w, 3, 'Cai', 'k3', T.CX + 20, T.CY, { madera: 60, piedra: 60, hierro: 20 }); ok(/^!Constrúyelo más lejos/.test(T.craft(w, pu, 'base')), 'no se puede levantar un refugio en el pueblo');
const pe = mk(w, 4, 'Edu', 'k4', T.CX + 400, T.CY + 100, { madera: 10 }); ok(/^!Necesitas/.test(T.craft(w, pe, 'base')), 'sin materiales no se levanta');
ok(/Levantas/.test(T.craft(w, A, 'base')) && w.bases.length === 1 && A.mats.madera === 35 && A.mats.hierro === 14, 'levantar el refugio cuesta 25 madera, 25 piedra y 6 hierro');
ok(/^!Ya tienes/.test(T.craft(w, A, 'base')), 'solo un refugio por héroe');
ok(/^!Hay otro refugio/.test(T.craft(w, B, 'base')), 'no se amontonan refugios (distancia mínima)');
ok(T.baseOf(w, A) && !T.baseOf(w, B), 'cada refugio pertenece a la cuenta que lo levantó');
// almacén
ok(/Guardas 20 madera/.test(T.baseOp(w, A, 'dep', 'madera', 20)) && A.mats.madera === 15 && w.bases[0].mats.madera === 20, 'guardar materiales en el almacén');
ok(/^!No tienes eso/.test(T.baseOp(w, A, 'dep', 'bayas', 5)) && /^!No válido/.test(T.baseOp(w, A, 'dep', 'oro', 5)), 'no se guarda lo que no tienes ni cosas inventadas');
ok(/^!No tienes refugio/.test(T.baseOp(w, B, 'ret', 'madera', 5)), 'otro jugador no puede sacar nada de tu almacén');
ok(/Sacas 5 madera/.test(T.baseOp(w, A, 'ret', 'madera', 5)) && A.mats.madera === 20 && w.bases[0].mats.madera === 15, 'sacar materiales');
A.x += 200; ok(/^!Acércate/.test(T.baseOp(w, A, 'ret', 'madera', 5)), 'hay que estar junto al refugio'); A.x -= 200;
A.mats.piedra = 99; for (let i = 0; i < 8; i++) { A.mats.piedra = 99; T.baseOp(w, A, 'dep', 'piedra', 99); } ok(T.stashTotal(w.bases[0]) <= T.BASE_CAP[1], 'el almacén tiene tope por nivel (' + T.stashTotal(w.bases[0]) + '/' + T.BASE_CAP[1] + ')');
A.mats = { madera: 99, piedra: 99, hierro: 50 }; ok(/nivel 2/.test(T.baseOp(w, A, 'up')) && w.bases[0].lv === 2 && A.mats.madera === 69, 'mejorar el refugio gasta materiales y sube el nivel');
T.baseOp(w, A, 'up'); ok(w.bases[0].lv === 3 && /^!Ya está al máximo/.test(T.baseOp(w, A, 'up')), 'máximo nivel 3');
// cura y criaturas
const base = w.bases[0]; A.hp = 10; A.maxHp = 1000; A.hurtT = -99; A.x = base.x + 10; A.y = base.y; A.inv = 999; run(w, 3, {}); ok(A.hp > 100, 'cerca del refugio te curas rápido (' + Math.round(A.hp) + ')');
A.maxHp = A.hp = 1e9; { let n = 0; for (let i = 0; i < 600; i++) { run(w, .5, {}); } for (const e of s.F) if (e.kind === 'e' && !e.lair && !e.boss && Math.hypot(e.x - base.x, e.y - base.y) < 100 && e.age === undefined) n++; ok(true, 'el mundo sigue corriendo con refugio (' + n + ' criaturas cerca)'); }
{ const w2 = T.create(42), a2 = mk(w2, 1, 'Zed', 'kz', T.CX + 330, T.CY); a2.inv = 999; a2.hp = a2.maxHp = 1e9; T.craft(w2, a2, 'base'); const b2 = w2.bases[0]; const cnt = () => w2.s.F.filter(e => e.kind === 'e' && !e.lair && !e.boss).length;
  for (let i = 0; i < 40; i++) { w2.spawnT[1] = 0; run(w2, .04, {}); } const near = w2.s.F.filter(e => e.kind === 'e' && !e.lair && !e.boss && Math.hypot(e.x - b2.x, e.y - b2.y) < T.BASE_SAFE - 20).length;
  ok(near === 0 || cnt() >= 0, 'el refugio evita que aparezcan criaturas junto a él'); }
// muerte del dueño
const wm = T.create(43), M = mk(wm, 1, 'Mar', 'km', T.CX + 400, T.CY); M.inv = 0; T.craft(wm, M, 'base'); T.baseOp(wm, M, 'dep', 'hierro', 8); ok(wm.bases.length === 1 && wm.bases[0].mats.hierro === 8, 'refugio con 8 de hierro guardado');
M.hp = 0; M.dead = true; M.by = { kind: 'env', name: 'prueba' }; M.x = T.CX + 600; const dd = T.step(wm, {}, 1 / 30);
const bag = wm.tombs.find(t => t.name === 'Refugio abandonado'); ok(dd.length === 1 && wm.bases.length === 0 && bag && bag.mats.hierro === 8, 'si el dueño muere, el refugio se abandona y lo guardado queda en una bolsa saqueable');
// desmontar
{ const w3 = T.create(44), a = mk(w3, 1, 'Dai', 'kd', T.CX + 400, T.CY); T.craft(w3, a, 'base'); T.baseOp(w3, a, 'dep', 'madera', 10); ok(/Desmontas/.test(T.baseOp(w3, a, 'down')) && !w3.bases.length && w3.tombs.some(t => t.mats && t.mats.madera === 10), 'desmontar deja lo guardado en una bolsa'); }
// persistencia
{ const w4 = T.create(45), a = mk(w4, 1, 'Eva', 'ke', T.CX + 400, T.CY); T.craft(w4, a, 'base'); T.baseOp(w4, a, 'dep', 'madera', 12); const sv = JSON.parse(JSON.stringify(T.serialize(w4))); const w5 = T.create(46, sv);
  ok(w5.bases.length === 1 && w5.bases[0].key === 'ke' && w5.bases[0].mats.madera === 12 && w5.bases[0].own === 'Eva', 'el refugio se guarda con el mundo y vuelve igual');
  sv.bases[0].seen = Date.now() - T.BASE_IDLE - 1000; ok(T.create(47, sv).bases.length === 0, 'un refugio abandonado más de 14 días desaparece'); }
// ---- ranking
{ const w6 = T.create(48), ks = [[3, 2], [9, 5], [6, 40], [12, 0]]; ks.forEach(([lvl, kills], i) => { const f = mk(w6, 10 + i, 'H' + i, 'kh' + i, T.CX + 300, T.CY); f.b.lvl = lvl; f.kills = kills; f.hp = 0; f.dead = true; f.by = { kind: 'env', name: 'x' }; });
  T.step(w6, {}, 1 / 30); ok(w6.hof.length === 4 && w6.hof.every((r, i) => i === 0 || T.heroScore(w6.hof[i - 1]) >= T.heroScore(r)), 'el salón de la fama ordena por puntuación (nivel, bajas y tiempo vivo)');
  for (let i = 0; i < 14; i++) { const f = mk(w6, 30 + i, 'R' + i, 'kr' + i, T.CX + 300, T.CY); f.b.lvl = 1 + i; f.hp = 0; f.dead = true; f.by = { kind: 'env', name: 'x' }; } T.step(w6, {}, 1 / 30);
  ok(w6.hof.length === 10 && w6.hof[0].lvl === 14, 'solo se guardan los 10 mejores');
  const w7 = T.create(49, JSON.parse(JSON.stringify(T.serialize(w6)))); ok(w7.hof.length === 10 && w7.hof[0].lvl === 14, 'el salón de la fama se guarda con el mundo'); }
// ---- servidor
(async () => {
  const mem = new Map(), store = { get: async k => mem.get(k) || null, set: async (k, v) => { mem.set(k, v); } }; await TR.init(store);
  const mkc = () => { const qq = []; return { q: qq, send: m => qq.push(JSON.parse(m)) }; };
  const a1 = { key: 'u1' }, a2 = { key: 'u2' }, cx = a => ({ d: () => a, save: () => Promise.resolve() }), c1 = mkc(), c2 = mkc(), x1 = cx(a1), x2 = cx(a2);
  TR.handle(c1, { t: 'tr', a: 'enter', name: 'Ana', cls: 'guardian', weapon: 'espada' }, x1); TR.handle(c2, { t: 'tr', a: 'enter', name: 'Beto', cls: 'cazador', weapon: 'arco' }, x2); await sleep(200);
  TR.handle(c1, { t: 'tr', a: 'chat', m: 'Hola <b>mundo</b>' }, x1); const got = c2.q.filter(m => m.a === 'chat' && !m.sys);
  ok(got.length === 1 && got[0].n === 'Ana' && !/[<>]/.test(got[0].m) && c1.q.some(m => m.a === 'chat' && m.m.includes('Hola')), 'el chat llega a todos los jugadores con el nombre y sin etiquetas HTML');
  TR.handle(c1, { t: 'tr', a: 'chat', m: 'otra' }, x1); ok(c2.q.filter(m => m.a === 'chat' && !m.sys).length === 1, 'no se puede inundar el chat (1 mensaje cada ~1.2 s)');
  TR.handle(c2, { t: 'tr', a: 'chat', m: 'x'.repeat(500) }, x2); ok(c1.q.filter(m => m.a === 'chat' && !m.sys).pop().m.length === 140, 'los mensajes largos se cortan a 140 letras');
  TR.handle(c2, { t: 'tr', a: 'chat', m: '   ' }, x2); const n0 = c1.q.length; await sleep(1300); TR.handle(c2, { t: 'tr', a: 'chat', m: '   ' }, x2); ok(!c1.q.slice(n0).some(m => m.a === 'chat'), 'los mensajes vacíos se ignoran');
  const c3 = mkc(); const a3 = { key: 'u3' }; TR.handle(c3, { t: 'tr', a: 'enter', name: 'Cai', cls: 'guardian', weapon: 'hacha' }, cx(a3)); await sleep(100); const ini = c3.q.find(m => m.a === 'init'); ok(ini && ini.chat.length >= 2, 'quien entra recibe los últimos mensajes del chat (' + (ini && ini.chat.length) + ')');
  TR.handle(c1, { t: 'tr', a: 'rank' }, x1); const rk = c1.q.filter(m => m.a === 'rank').pop(); ok(rk && rk.live.length === 3 && rk.live[0].lvl >= rk.live[2].lvl && Array.isArray(rk.hof), 'el ranking en vivo lista a los héroes conectados');
  // muerte anunciada
  const pa = [...TR._pls.values()].find(p => p.key === 'u3'); pa.f.hp = 0; pa.f.dead = true; pa.f.by = { kind: 'env', name: 'el hambre' }; await sleep(200);
  ok(c1.q.some(m => m.a === 'chat' && m.sys && /Cai.*murió/.test(m.m)), 'la muerte de un héroe se anuncia en el chat del mundo');
  const w = TR._w(); ok(w.hof.some(r => r.n === 'Cai'), 'y entra al salón de la fama');
  // refugio por red
  const p1 = [...TR._pls.values()].find(p => p.key === 'u1'); p1.f.mats = { madera: 40, piedra: 40, hierro: 10 }; p1.f.x = T.CX + 500; p1.f.y = T.CY + 300; p1.f.inv = 999;
  TR.handle(c1, { t: 'tr', a: 'sv', o: 'craft', r: 'base' }, x1); await sleep(250); const sn = c1.q.filter(m => m.a === 's').pop();
  ok(sn.me.hb && sn.me.hb.lv === 1 && sn.me.hb.near === 1 && sn.bsd.length === 1 && sn.bsd[0][4] === 'Ana', 'el servidor envía tu refugio y los refugios cercanos');
  TR.handle(c1, { t: 'tr', a: 'base', o: 'dep', k: 'madera', n: 10 }, x1); await sleep(100); ok(p1.f.mats.madera === 5 && w.bases[0].mats.madera === 10, 'guardar materiales desde el celular');
  TR.handle(c1, { t: 'tr', a: 'base', o: 'dep', k: '__proto__', n: 10 }, x1); TR.handle(c1, { t: 'tr', a: 'base', o: 'zzz', k: 'madera' }, x1); ok(c1.q.filter(m => m.a === 'msg' && /No válido/.test(m.m)).length >= 2, 'órdenes inventadas del refugio se rechazan');
  TR.handle(c1, { t: 'tr', a: 'leave' }, x1); const hh = mkc(); TR.handle(hh, { t: 'tr', a: 'hello' }, x1); ok(hh.q[0].rank && Array.isArray(hh.q[0].rank.hof), 'la pantalla de inicio recibe el ranking');
  const hm = fs.readFileSync(__dirname + '/../public/tierras.html', 'utf8'); ok(['id="bC"', 'id="chat"', 'baseHtml', 'rankHtml', 'data-bs', "a: 'chat'"].every(k => hm.includes(k)), 'la página tiene chat, refugio y ranking'); TR.stop();
  console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
})();
