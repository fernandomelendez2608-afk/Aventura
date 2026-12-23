// v3.2.0 — Coliseo en vivo, fase 3: campaña por contratos, rangos, conquistas, más criaturas y jefes
require('./seed.js');
const fs = require('fs'), C = require('../public/coliseo.js'), R = require('../coliseo-rooms.js'), SH = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const bot = (s, f) => { const T = s.F.filter(x => !x.dead && x.team !== f.team).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!T) return {}; const dx = T.x - f.x, dy = T.y - f.y, d = Math.hypot(dx, dy), w = f.ranged ? 90 : 16; return { aim: Math.atan2(dy, dx), mx: d > w ? dx / d : 0, my: d > w ? dy / d : 0, atk: d < (f.ranged ? 200 : 35), summon: true }; };
const run = (s, secs, hook) => { for (let i = 0; i < secs * 30 && !s.over; i++) { const inp = []; for (const f of C.players(s)) inp[f.pid] = f.dead ? {} : bot(s, f); if (hook) hook(s); C.step(s, inp, 1 / 30); } };
const need = ['lgris','hormiga','avispa','mantis','lsomb','zombierr','esqguer','ciempies','escarab','necrofago','banshee','jabpiedra','ospardo','lceniza','lichem','rino','drake','salamandra','lhierro','cabmuerte','mamut','dracoroca'];
ok(need.every(k => C.FOES[k] && SH.CREATURES[k]), 'hay 22 criaturas nuevas con datos de Aventura de almas');
ok(['alfa','reina','cabmuerte','behemot','dracoroca'].every(k => C.BOSS[k] && C.BOSS_ORDER.includes(k)), 'hay 5 jefes nuevos');
{ const s = C.create(3, { mode: 'coop', players: [{ name: 'A', cls: 'duelista', weapon: 'espada' }] });
  const all = Object.keys(C.FOES).map(k => C.mkEnemy(s, k, 10, 100, 100, false)).concat(Object.keys(C.BOSS).map(k => C.mkEnemy(s, k, 10, 100, 100, true)));
  ok(all.every(f => isFinite(f.maxHp) && f.maxHp > 0 && f.dmg > 0 && f.atks.length), 'todos los enemigos y jefes se generan con vida, daño y ataques');
  const al = C.mkEnemy(s, 'alfa', 10, 1, 1, true), lo = C.mkEnemy(s, 'lgris', 10, 1, 1, false); ok(al.maxHp > lo.maxHp * 5 && al.call === 'lgris', 'el alfa es mucho más duro y llama a su manada'); }
// jefe: furia y refuerzos
{ const s = C.create(9, { mode: 'coop', players: [{ name: 'A', cls: 'guardian', weapon: 'espada' }] }); s.phase = 'fight'; s.queue = { E: 5, list: [] }; s.pend = [];
  const al = C.mkEnemy(s, 'alfa', 5, 200, 100, true); s.F.push(al); const n0 = s.F.length; al.callT = .01; al.hp = al.maxHp * .3; for (let i = 0; i < 10; i++) C.step(s, [{}], 1 / 30);
  ok(al.rage === 1 && s.F.filter(f => f.eid === 'lgris').length >= 2 && s.F.length > n0, 'el jefe se enfurece con poca vida y llama refuerzos'); }
// campaña: reglas de rango
{ const b = C.newBuild('duelista', 'espada'), k = id => C.ctOk(b, id);
  ok(b.camp.rk === 0 && k('fosos') === null && k('escolta') && k('asalto') && k('c1'), 'un gladiador nuevo es esclavo: solo puede los fosos');
  const p0 = C.shopOffers(b, 5)[0].p, b2 = C.newBuild('duelista', 'espada'); b2.camp.rk = 1; const p1 = C.shopOffers(b2, 5)[0].p; ok(p0 > p1, 'el esclavo paga más caro en la tienda');
  const g0 = b.gold, r = C.ctWin(b, 'fosos', 1); ok(b.camp.rk === 1 && r.up && r.msgs.length && b.gold > g0 && k('fosos') && k('escolta') === null && k('asalto'), 'ganar los fosos da libertad y premio');
  C.ctWin(b, 'escolta', 5); ok(b.camp.rk === 1, 'un contrato no basta para ser mercenario'); C.ctWin(b, 'caceria', 5); ok(b.camp.rk === 2 && k('asalto') === null, 'dos contratos: mercenario');
  C.ctWin(b, 'asalto', 10); ok(b.camp.rk === 3 && k('cripta') === null, 'asalto: capitán'); C.ctWin(b, 'cripta', 15); ok(b.camp.rk === 4 && k('c1') === null && k('c2'), 'cripta: señor de la guerra; c2 pide c1');
  const gm0 = b.gold; for (const id of ['c1','c2','c3','c4']) C.ctWin(b, id, 20); ok(b.camp.rk === 4 && b.camp.conq.length === 4, 'cuatro territorios no coronan');
  C.ctWin(b, 'c5', 25); ok(b.camp.rk === 5 && b.camp.conq.length === 5 && C.RANKS[5] === 'Rey', 'cinco territorios: Rey'); ok(C.campSummary(b).gm === 1.25 && C.campSummary(b).cts.every(t => t.id !== 'fosos'), 'resumen: +25% de oro y sin fosos para libres'); }
// guardado de campaña
{ const b = C.newBuild('guardian', 'espada'); b.camp.rk = 3; b.camp.done.asalto = 2; b.camp.conq = ['c1']; const l = C.loadBuild(JSON.parse(JSON.stringify(C.saveBuild(b))));
  ok(l.camp.rk === 3 && l.camp.done.asalto === 2 && l.camp.conq[0] === 'c1', 'la campaña se guarda y se carga');
  const e = C.loadBuild({ cls: 'guardian', camp: { rk: 99, done: { hack: 5, fosos: -4 }, conq: ['c9', 'c2', 'c2'] } }); ok(e.camp.rk === 5 && !e.camp.done.hack && e.camp.conq.length === 1 && e.camp.conq[0] === 'c2', 'lo guardado se sanea (rango, contratos, territorios)');
  ok(C.loadBuild({ cls: 'guardian', lvl: 8, gold: 10 }).camp.rk === 1, 'una ficha antigua con progreso cuenta como libre'); ok(C.loadBuild({ cls: 'guardian' }).camp.rk === 0, 'una ficha antigua vacía es esclava'); }
// un contrato completo en la simulación
{ const b = C.newBuild('guardian', 'espada'); b.lvl = 5; b.gold = 0; b.w.t = 3; for (const k in b.g) if (b.g[k] >= 0) b.g[k] = 3; const seen = new Set(); const s = C.create(21, { mode: 'coop', contract: 'fosos', players: [{ name: 'A', build: b }] });
  ok(s.ct && s.ctId === 'fosos', 'el contrato se activa'); run(s, 1500, st => { for (const f of st.F) seen.add(f.eid); });
  ok(s.over && s.over.win && s.over.ct === 'fosos' && s.wave === 5, 'los fosos se superan en 5 oleadas'); ok(seen.has('alfa'), 'el jefe de los fosos es el alfa');
  ok(b.camp.rk === 1 && s.over.camp[0].prize > 0 && s.over.camp[0].up, 'al ganar sube el rango y se cobra el premio'); }
{ const b = C.newBuild('guardian', 'espada'); b.lvl = 14; const s = C.create(22, { mode: 'coop', contract: 'asalto', players: [{ name: 'A', build: b }] }); ok(!s.ct, 'un contrato sin rango suficiente no se activa'); }
// salas
{ const msgs = []; const mk = () => { const q = []; return { q, send: m => { const o = JSON.parse(m); q.push(o); } }; };
  const acc = { gl: null }, ctx = { d: () => acc, save: () => Promise.resolve() }; const c1 = mk(), c2 = mk();
  R.handle(c1, { t: 'co', a: 'create', name: 'Ana' }, ctx); const code = c1.q.find(m => m.a === 'joined').code; R.handle(c2, { t: 'co', a: 'join', name: 'Beto', code }, { d: () => null, save: () => {} });
  R.handle(c1, { t: 'co', a: 'cfg', mode: 'coop', ct: 'escolta' }, ctx); let room = c1.q.filter(m => m.a === 'room').pop(); ok(room.ct === 'escolta' && room.gl.camp.rn === 'Esclavo' && room.gl.camp.cts.length === 13, 'la sala guarda el contrato y manda el resumen de campaña');
  R.handle(c1, { t: 'co', a: 'start' }, ctx); ok(c1.q.some(m => m.a === 'err' && /Esclavo|rango/i.test(m.m)) && R.rooms.get(code).phase === 'lobby', 'no se puede empezar un contrato sin el rango de todos');
  R.handle(c1, { t: 'co', a: 'cfg', mode: 'coop', ct: 'fosos' }, ctx); R.handle(c1, { t: 'co', a: 'start' }, ctx); const rm = R.rooms.get(code); ok(rm.phase === 'play' && rm.s.ct && rm.s.ctId === 'fosos', 'con rango de todos el contrato empieza');
  const init = c1.q.find(m => m.a === 'init'); ok(init && init.ct && init.ct.n === 'Los fosos' && init.ct.waves === 5, 'el cliente recibe el contrato al empezar'); R.stop(); }
const html = fs.readFileSync(__dirname + '/../public/coliseo.html', 'utf8'); ok(/data-ct/.test(html) && /id="lCt"/.test(html) && /Contrato cumplido/.test(html), 'el cliente elige contrato y muestra el resultado');
console.log(bad ? '\nFALLOS: ' + bad : '\nTodo bien'); process.exit(bad ? 1 : 0);
