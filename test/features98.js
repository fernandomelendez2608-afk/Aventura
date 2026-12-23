// v3.7.0 — Enlace Coliseo ↔ mundo vivo: bandera de un reino, reputación y fama
require('./seed.js');
const fs = require('fs'), C = require('../public/coliseo.js'), R = require('../coliseo-rooms.js'), SH = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const bot = (s, f) => { const T = s.F.filter(x => !x.dead && x.team !== f.team).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!T) return {}; const dx = T.x - f.x, dy = T.y - f.y, d = Math.hypot(dx, dy), w = f.ranged ? 90 : 16; return { aim: Math.atan2(dy, dx), mx: d > w ? dx / d : 0, my: d > w ? dy / d : 0, atk: d < (f.ranged ? 200 : 35), summon: true }; };
const run = (s, secs, hook) => { for (let i = 0; i < secs * 30 && !s.over; i++) { const inp = []; for (const f of C.players(s)) inp[f.pid] = f.dead ? {} : bot(s, f); if (hook) hook(s); C.step(s, inp, 1 / 30); } };
require('./seed.js');
const E = require('../engine.js'), WL = require('../worldlink.js');
const g = E.createGame('WL1', 'Ana', 'tokA'); g.cfg.mode = 'mundo'; g.cfg.hostStart = 'solo'; E.startGame(g);
const games = new Map([['WL1', g]]); let bc = 0; const playerOf = (gm, t) => gm.players.find(p => p.token === t);
const W = WL.make({ games, playerOf, E, broadcast: () => bc++ });
const d = { games: [{ c: 'WL1', k: 'tokA', n: 'Ana' }, { c: 'XXXX', k: 'z', n: 'Ana' }], gl: { camp: { rk: 3, conq: ['c1', 'c2'] } } }, me = g.players[0];
const ws = W.worldsOf(d); ok(ws.length === 1 && ws[0].code === 'WL1' && ws[0].ks.length === g.states.length && ws[0].ks.every(k => k.rep === 0), 'la cuenta ve su partida del mundo con todos los reinos (y se ignora la que no existe)');
ok(W.worldsOf(null).length === 0 && W.worldsOf({}).length === 0, 'sin cuenta no hay mundos');
const kid = g.states[0].i, v0 = g._v || 0;
ok(W.worldRep(d, 'WL1', kid, 2) === 2 && me.rep[kid] === 2 && g._v > v0 && bc === 1, 'ganar un contrato sube la reputación en la partida del mundo y avisa a los conectados');
ok(W.worldRep(d, 'WL1', kid, 99) === 20 && W.worldRep(d, 'WL1', kid, -99) === -20, 'la reputación se queda entre -20 y 20');
ok(W.worldRep(d, 'WL1', 9999, 1) === null && W.worldRep(d, 'NOPE', kid, 1) === null && W.worldRep(null, 'WL1', kid, 1) === null, 'un reino o partida que no existen devuelven null');
ok(W.worldsOf(d)[0].ks.find(k => k.i === kid).rep === -20, 'la lista refleja la reputación nueva');
ok(g.events && JSON.stringify(g.events).includes('Coliseo') || JSON.stringify(g).includes('Tu fama en el Coliseo'), 'queda un aviso en el diario del mundo');
// fama → renta de hierro
W.worldFame(d); ok(me.fame && me.fame.rk === 3 && me.fame.conq === 2, 'el rango y los territorios del Coliseo se anotan en el jugador del mundo');
g.cities[0].owner = me.id; const cap = g.cities.find(c => c.owner === me.id), h0 = cap.st.m.hierro || 0; E.fameTick(g); ok((cap.st.m.hierro || 0) === h0 + 2 + 2, 'Capitán con 2 territorios: +4 de hierro por turno (' + ((cap.st.m.hierro || 0) - h0) + ')');
me.fame = { rk: 1, conq: 0 }; const h1 = cap.st.m.hierro || 0; E.fameTick(g); ok((cap.st.m.hierro || 0) === h1, 'un hombre libre sin territorios no recibe renta');
me.fame = { rk: 5, conq: 5 }; const h2 = cap.st.m.hierro; E.fameTick(g); ok(cap.st.m.hierro === h2 + 9, 'un Rey con 5 territorios: +9 por turno');
const serial = E.deserialize(E.serialize(g)); ok(serial.players[0].fame && serial.players[0].fame.rk === 5 && serial.players[0].rep[kid] === -20, 'la fama y la reputación sobreviven al guardado de la partida');
// un juego que no es del mundo no cuenta
const g2 = E.createGame('WL2', 'Bea', 'tokB'); games.set('WL2', g2); ok(W.worldsOf({ games: [{ c: 'WL2', k: 'tokB', n: 'Bea' }] }).length === 0, 'una partida que no es del mundo vivo no cuenta');
// ---- salas del Coliseo con bandera
const mkc = () => { const q = []; return { q, send: m => q.push(JSON.parse(m)) }; };
const repCalls = []; const acc = { gl: null, games: d.games }; let reps = { 0: 0 }; const worlds = () => [{ code: 'WL1', name: 'Ana', ks: [{ i: 0, n: 'Reino Norte', rep: reps[0] }, { i: 1, n: 'Reino Sur', rep: -12 }] }];
const ctx = { d: () => acc, save: () => Promise.resolve(), worlds, rep: (c, k, n) => { repCalls.push([c, k, n]); reps[k] += n; return reps[k]; }, fame: () => { repCalls.push('fame'); } };
const c1 = mkc(); R.handle(c1, { t: 'co', a: 'create', name: 'Ana' }, ctx); const room = [...R.rooms.values()][0], lastRoom = () => c1.q.filter(m => m.a === 'room').pop();
ok(lastRoom().gl.ws.length === 1 && lastRoom().gl.flag === null, 'la sala ofrece tus partidas del mundo y empiezas sin bandera');
R.handle(c1, { t: 'co', a: 'flag', code: 'WL1', k: 1 }, ctx); ok(c1.q.some(m => m.a === 'err' && /odia/.test(m.m)) && lastRoom().gl.flag === null, 'un reino que te odia (-12) no deja elegir su bandera');
R.handle(c1, { t: 'co', a: 'flag', code: 'WL1', k: 7 }, ctx); ok(c1.q.filter(m => m.a === 'err').length === 2 && lastRoom().gl.flag === null, 'un reino que no existe da error');
R.handle(c1, { t: 'co', a: 'flag', code: 'WL1', k: 0 }, ctx); ok(lastRoom().gl.flag && lastRoom().gl.flag.kn === 'Reino Norte' && lastRoom().gl.flag.rep === 0, 'se elige la bandera del Reino Norte');
ok(room.pls[0].build.camp.flag.c === 'WL1' && C.loadBuild(JSON.parse(JSON.stringify(C.saveBuild(room.pls[0].build)))).camp.flag.k === 0, 'la bandera se guarda y se carga con el gladiador');
ok(C.loadBuild({ cls: 'guardian', camp: { rk: 1, flag: { c: '<script>', k: 1 } } }).camp.flag === undefined && C.loadBuild({ cls: 'guardian', camp: { rk: 1, flag: { c: 'ABC12', k: -1 } } }).camp.flag === undefined, 'una bandera mal formada se descarta');
// premios: la reputación del reino da bono de patrocinio
{ const b = C.newBuild('guardian', 'espada'); b.lvl = 5; const a1 = C.ctWin(b, 'fosos', 5, 1).prize; const b2 = C.newBuild('guardian', 'espada'); b2.lvl = 5; const a2 = C.ctWin(b2, 'fosos', 5, 1.25).prize; ok(a2 === Math.round(a1 * 1.25) || Math.abs(a2 - a1 * 1.25) <= 1, 'patrocinio +25%: ' + a1 + ' → ' + a2); }
// un contrato ganado sube la reputación con el reino de la bandera
{ const b = room.pls[0].build; b.camp.rk = 1; b.lvl = 5; b.w.t = 3; for (const k in b.g) if (b.g[k] >= 0) b.g[k] = 3; reps[0] = 6; R.handle(c1, { t: 'co', a: 'cfg', mode: 'coop', ct: 'escolta' }, ctx); R.handle(c1, { t: 'co', a: 'start' }, ctx); ok(room.phase === 'play' && room.s.F.find(f => f.kind === 'p').patron === 1.25, 'con reputación 6 el gladiador sale con patrocinio ×1,25');
  const s = room.s; s.over = { win: true, ct: 'escolta', wave: 5, camp: { 0: { prize: 100, msgs: [], rk: 1 } } }; s.wave = 5; repCalls.length = 0; R.finish(room);
  ok(repCalls.some(x => Array.isArray(x) && x[0] === 'WL1' && x[1] === 0 && x[2] === 2) && repCalls.includes('fame'), 'al ganar el contrato se suman +2 de reputación con el reino de la bandera y se anota la fama');
  const mine = room.res.pls[0]; ok(mine.world && mine.world.kn === 'Reino Norte' && mine.world.n === 2 && mine.world.rep === 8, 'el resultado trae el aviso de reputación (6 → 8)');
  repCalls.length = 0; s.over = { win: false, wave: 3 }; R.finish(room); ok(!repCalls.some(x => Array.isArray(x)), 'perder no cambia la reputación');
  repCalls.length = 0; room.pls[0].build.camp.rk = 4; room.pls[0].build.camp.flag = { c: 'WL1', k: 0 }; s.ct = C.CONTRACTS.c1; s.over = { win: true, ct: 'c1', wave: 8, camp: { 0: { prize: 1, msgs: [], rk: 4 } } }; R.finish(room); ok(repCalls.some(x => Array.isArray(x) && x[2] === 3), 'una conquista da +3'); R.stop(); }
console.log(bad ? '\nFALLOS: ' + bad : '\nTodo bien'); process.exit(bad ? 1 : 0);
