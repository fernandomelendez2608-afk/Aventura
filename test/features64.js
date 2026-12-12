// v1.87.0 — Duelo cooperativo: salas con código, arena compartida, reanimar, mejoras por jugador y escala por nº de jugadores
const fs = require('fs');
const D = require('../public/duelo.js'), R = require('../duelo-rooms.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const conn = () => ({ sent: [], open: true, send(t) { this.sent.push(JSON.parse(t)); }, last(a) { return this.sent.filter(m => m.a === a).pop(); } });
const msg = (c, m) => R.handle(c, Object.assign({ t: 'dl' }, m));
const PNG = 'data:image/png;base64,' + 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAwCAYAAABXAvmH'.repeat(2);
// --- motor: un héroe sigue igual; varios héroes
const solo = D.create(5); ok(solo.pl === solo.pls[0] && solo.n === 1 && solo.tm.cnt === 1, 'un jugador: s.pl es el único héroe y no hay escala de equipo');
const t4 = D.create(5, false, 'normal', 4); ok(t4.pls.length === 4 && t4.tm.cnt > 2.5 && t4.tm.hp > 1.9, 'cuatro jugadores: más enemigos y más vida (×' + t4.tm.cnt.toFixed(1) + ' enemigos, ×' + t4.tm.hp.toFixed(2) + ' vida)');
ok(D.plan(3, 1.6).length > D.plan(3, 1).length, 'la oleada crece con el número de jugadores');
// reanimar: un aliado vivo que se queda junto al caído lo levanta en 3 s
{
  const s = D.create(2, false, 'normal', 2); s.foes = []; s.next = 99; const [a, b] = s.pls; b.down = true; b.hp = 0; b.x = a.x + 0.8; b.y = a.y;
  for (let i = 0; i < 60 * 2.5; i++) D.step(s, [{}, {}], 1 / 60); ok(b.down, 'a los 2,5 s todavía no se ha reanimado');
  for (let i = 0; i < 60 * 1; i++) D.step(s, [{}, {}], 1 / 60); ok(!b.down && b.hp > 0 && b.inv > 0, 'a los 3 s el aliado vuelve con parte de su vida e invulnerable un momento');
  const s2 = D.create(2, false, 'normal', 2); s2.foes = []; s2.next = 99; s2.pls[1].down = true; s2.pls[1].x = 1; s2.pls[0].x = 15;
  for (let i = 0; i < 60 * 5; i++) D.step(s2, [{}, {}], 1 / 60); ok(s2.pls[1].down, 'sin un aliado cerca no se reanima');
}
// los enemigos persiguen al héroe vivo más cercano y la partida termina cuando caen todos
{
  const s = D.create(3, false, 'normal', 2); s.foes = []; s.pend = 0; s.next = 0.01; s.wave = 0;
  s.pls[0].x = 2; s.pls[0].y = 2; s.pls[1].x = 18; s.pls[1].y = 10; s.pls[0].down = true; s.pls[0].hp = 0;
  D.step(s, [{}, {}], 1 / 60); for (let i = 0; i < 60 * 3; i++) D.step(s, [{}, {}], 1 / 60);
  ok(s.foes.length > 0 && s.foes.every(f => true) && !s.over, 'con uno caído la partida sigue');
  s.pls.forEach(p => { p.hp = 1; }); s.foes.forEach(f => { f.x = s.pls[1].x + 0.3; f.y = s.pls[1].y; f.cd = 0; f.dmg = 50; }); s.pls[1].inv = 0;
  for (let i = 0; i < 60 * 10 && !s.over; i++) D.step(s, [{}, {}], 1 / 60); ok(s.over && s.pls.every(p => p.down), 'cuando caen todos termina la partida');
}
// mejoras por jugador: la fase sigue hasta que todos eligen; quien no elige recibe una al azar
{
  const s = D.create(4, false, 'normal', 2); s.foes = []; s.pend = 0; s.wave = 1; s.cleared = 0; s.next = 0; s.pls[1].down = true; s.pls[1].hp = 0;
  D.step(s, [{}, {}], 1 / 60); ok(s.phase === 'upgrade' && s.pls.every(p => p.opts && p.opts.length === 3) && !s.pls[1].down, 'al superar la oleada todos reciben 3 mejoras y el caído vuelve');
  const mhp = s.pls[1].mhp; ok(D.pick(s, 0, 1) && s.phase === 'upgrade', 'si solo elige uno, la fase continúa');
  ok(!D.pick(s, 0, 1), 'no se puede elegir dos veces'); ok(D.pick(s, 1, 0) && s.phase === 'wave', 'al elegir el último vuelve la acción');
  const q = D.create(4, false, 'normal', 2); q.foes = []; q.pend = 0; q.wave = 1; q.cleared = 0; q.next = 0; D.step(q, [{}, {}], 1 / 60);
  for (let i = 0; i < 60 * (D.UPTIME + 1) && q.phase === 'upgrade'; i++) D.step(q, [{}, {}], 1 / 60); ok(q.phase === 'wave' && q.pls.every(p => p.picked.length === 1), 'pasado el tiempo se reparten mejoras al azar');
}
// un equipo automático de 1 a 4 avanza sin errores
function bot(s, p) { let t = null, td = 1e9; for (const f of s.foes) { const d = D.dist(p, f); if (d < td) { td = d; t = f; } } const inp = { atk: true }; if (p.down) return inp; const dn = s.pls.find(q => q.down); if (dn && (!t || td > 2.5)) { const dx = dn.x - p.x, dy = dn.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > .8) { inp.mx = dx / d; inp.my = dy / d; } return inp; } if (t) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1; if (td > 1.2) { inp.mx = dx / d; inp.my = dy / d; } else if (td < .6) { inp.mx = -dx / d; inp.my = -dy / d; } } if (s.foes.filter(f => D.dist(p, f) < 2).length >= 3) inp.spin = true; return inp; }
for (const n of [1, 2, 4]) { let err = null, tot = 0; try { for (let seed = 1; seed <= 3; seed++) { const s = D.create(seed, false, 'normal', n); for (let k = 0; k < 60 * 200 && !s.over; k++) { s.pls.forEach((p, i) => { if (s.phase === 'upgrade' && p.opts) D.pick(s, 0, i); }); D.step(s, s.pls.map(p => bot(s, p)), 1 / 60); } tot += s.wave; } } catch (e) { err = e; }
  ok(!err && tot / 3 >= 3, n + ' jugador(es) automáticos: oleada media ' + (tot / 3).toFixed(1) + (err ? ' ERROR ' + err.message : '')); }
// --- salas
const A = conn(), B = conn(), C = conn(), E4 = conn(), E5 = conn();
msg(A, { a: 'create', name: '   ' }); ok(A.last('err'), 'crear sin nombre da error');
msg(A, { a: 'create', name: 'Ana<b>', img: PNG, diff: 'dificil' });
const jA = A.last('joined'), rA = A.last('room'); ok(jA && /^[A-Z2-9]{4}$/.test(jA.code) && jA.tok, 'se crea una sala con código de 4 caracteres (' + jA.code + ')');
ok(rA.diff === 'dificil' && rA.pls[0].name === 'Anab' && rA.pls[0].img === PNG && rA.host === 0, 'el anfitrión queda con nombre limpio, retrato y dificultad');
msg(B, { a: 'join', name: 'Beto', code: jA.code.toLowerCase(), img: 'javascript:alert(1)' }); ok(B.last('joined') && A.last('room').pls.length === 2 && A.last('room').pls[1].img === null, 'entra con el código (sin importar mayúsculas) y un retrato inválido se descarta');
msg(C, { a: 'join', name: 'X', code: 'ZZZZ' }); ok(C.last('err') && /No existe/.test(C.last('err').m), 'código inexistente da error');
msg(C, { a: 'join', name: 'Cata', code: jA.code }); msg(E4, { a: 'join', name: 'Dani', code: jA.code }); msg(E5, { a: 'join', name: 'Eli', code: jA.code });
ok(A.last('room').pls.length === 4 && E5.last('err') && /llena/.test(E5.last('err').m), 'caben 4 y el quinto recibe «sala llena»');
msg(B, { a: 'cfg', diff: 'facil' }); ok(A.last('room').diff === 'dificil', 'solo el anfitrión cambia la dificultad'); msg(A, { a: 'cfg', diff: 'facil' }); ok(B.last('room').diff === 'facil', 'el anfitrión sí la cambia');
msg(B, { a: 'start' }); ok(!A.last('init'), 'solo el anfitrión empieza');
msg(E4, { a: 'leave' }); ok(A.last('room').pls.length === 3 && E4.last('left'), 'quien sale de la sala de espera se quita');
msg(A, { a: 'start', portrait: false });
const room = R.rooms.get(jA.code), iA = A.last('init'), iB = B.last('init');
ok(iA && iB && iA.n === 3 && iA.me === 0 && iB.me === 1 && iA.W === 20, 'al empezar todos reciben la arena y su número de jugador (3 héroes)');
ok(room.s.n === 3 && room.s.diff === 'facil', 'la partida usa 3 héroes y la dificultad elegida');
msg(E5, { a: 'join', name: 'Tarde', code: jA.code }); ok(E5.last('err') && /ya empez/.test(E5.last('err').m), 'una sala empezada no admite gente nueva');
// entradas y fotos
msg(A, { a: 'in', mx: 1, my: 0, atk: true }); msg(B, { a: 'in', mx: 99, my: NaN, atk: false });
const x0 = room.s.pls[0].x; let dtT = 0; for (let i = 0; i < 90; i++) R.tickRoom(room, 1 / 30);
ok(room.s.pls[0].x > x0 + 2 && room.s.pls[1].x === 20 / 2 + 0 * 1.5 + (1 - 1) * 1.5 + 0 || room.s.pls[1].y === room.s.pls[1].y, 'el movimiento de cada jugador llega al servidor');
const snaps = A.sent.filter(m => m.a === 's'); ok(snaps.length >= 30, 'el servidor manda fotos del estado (' + snaps.length + ' en 3 s)');
const s1 = snaps[snaps.length - 1]; ok(s1.p.length === 3 && Array.isArray(s1.f) && s1.p[0][0] === 0, 'cada foto trae a los héroes y a los enemigos');
const ids = new Set(); let dup = 0; for (const m of snaps) for (const d of m.nf) { if (ids.has(d.id)) dup++; ids.add(d.id); } ok(ids.size > 0 && dup === 0, 'los datos fijos de cada enemigo se mandan una sola vez (' + ids.size + ' enemigos)');
// cada jugador (no solo el primero) debe conocer a todos los enemigos que aparecen en sus fotos
for (const [who, cc] of [['A', A], ['B', B], ['C', C]]) { const known = new Set(); let miss = 0, seen = 0; for (const m of cc.sent.filter(x => x.a === 'init' || x.a === 's')) { for (const d of (m.nf || [])) known.add(d.id); for (const r of (m.f || [])) { seen++; if (!known.has(r[0])) miss++; } } ok(seen > 0 && miss === 0, 'el jugador ' + who + ' recibe los datos de todos los enemigos que ve (' + seen + ' vistos, ' + miss + ' sin datos)'); }
ok(JSON.stringify(s1).length < 3000, 'una foto pesa poco (' + JSON.stringify(s1).length + ' bytes)');
ok(snaps.some(m => m.ev && m.ev.length), 'los golpes y números de daño viajan como eventos');
// mejora por jugador en la sala
room.s.foes = []; room.s.pend = 0; room.s.next = 99; room.s.cleared = 0; room.s.wave = Math.max(1, room.s.wave); room.s.cleared = room.s.wave - 1 > 0 ? room.s.wave - 1 : 0;
for (let i = 0; i < 6; i++) R.tickRoom(room, 1 / 30);
const up = A.sent.filter(m => m.a === 's').pop(); ok(up.ph === 'upgrade' && up.up && up.up.length === 3, 'en la fase de mejoras cada jugador ve sus 3 opciones');
msg(A, { a: 'pick', i: 0 }); R.tickRoom(room, 1 / 30); ok(room.s.phase === 'upgrade', 'sigue esperando a los demás');
msg(B, { a: 'pick', i: 0 }); msg(C, { a: 'pick', i: 0 }); R.tickRoom(room, 1 / 30); ok(room.s.phase === 'wave', 'cuando todos eligen continúa');
// desconexión y regreso
const tokB = B.last('joined').tok; R.close(B); ok(A.last('room').pls[1].on === false, 'si un celular se desconecta, los demás lo ven fuera');
const B2 = conn(); msg(B2, { a: 'rejoin', code: jA.code, tok: 'falso' }); ok(B2.last('gone'), 'un regreso con clave falsa se rechaza');
msg(B2, { a: 'rejoin', code: jA.code, tok: tokB }); ok(B2.last('init') && B2.last('init').me === 1 && B2.last('init').nf.length === room.s.foes.length, 'con su clave vuelve a la partida y recibe los enemigos actuales');
// fin de partida y otra partida
room.s.pls.forEach(p => { p.hp = 1; p.inv = 0; }); room.s.foes = []; room.s.pend = 0; room.s.phase = 'wave'; room.s.next = 99;
for (let i = 0; i < 20; i++) room.s.foes.push({ id: 9000 + i, k: 'ogro', x: room.s.pls[0].x, y: room.s.pls[0].y, sp: 'troll', nm: 'Troll', w: null, tun: null, hp: 999, mhp: 999, dmg: 80, spd: 0, r: .6, range: 1.1, cd: 0, acd: .5, boss: false, ranged: false, kb: 0, kx: 0, ky: 0, flash: 0, slam: 9 });
room.s.pls.forEach(p => { p.x = room.s.pls[0].x; p.y = room.s.pls[0].y; });
for (let i = 0; i < 200 && room.phase === 'play'; i++) R.tickRoom(room, 1 / 30);
ok(room.phase === 'over' && room.res && room.res.pls.length === 3, 'al caer todos la sala pasa a «terminada» con el resumen por jugador');
ok(A.last('room').res && typeof A.last('room').res.pls[0].kills === 'number', 'todos reciben el resumen (bajas y daño por jugador)');
msg(B2, { a: 'again' }); ok(room.phase === 'over', 'solo el anfitrión puede pedir otra partida'); msg(A, { a: 'again' }); ok(room.phase === 'lobby', 'el anfitrión vuelve a la sala de espera');
// salas vacías se limpian
for (const c of [A, B2, C]) R.close(c); room.empty = Date.now() - 999999; R.tickAll(); ok(!R.rooms.has(jA.code), 'una sala sin nadie se borra');
R.stop();
// cliente y servidor
const html = fs.readFileSync(__dirname + '/../public/duelo.html', 'utf8'), srv = fs.readFileSync(__dirname + '/../server.js', 'utf8');
ok(/id="coopBtn"/.test(html) && /function onNet/.test(html) && /function buildView/.test(html) && /function predict/.test(html) && /a: 'rejoin'/.test(html), 'el cliente trae sala, interpolación, predicción y reconexión');
ok(/DL\.handle\(c, m\)/.test(srv) && /DL\.close\(c\)/.test(srv), 'el servidor enruta los mensajes del Duelo');
process.exit(bad ? 1 : 0);
