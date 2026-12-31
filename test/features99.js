// v3.8.0 — Tierras Rotas: un mundo único con muerte permanente
require('./seed.js');
const fs = require('fs'), http = require('http'), { spawn } = require('child_process');
const C = require('../public/coliseo.js'), T = require('../public/tierras.js'), TR = require('../tierras-rooms.js'), SH = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const I = C._i, sleep = ms => new Promise(r => setTimeout(r, ms));
const run = (w, secs, inp) => { let dead = []; for (let i = 0; i < secs * 30; i++) dead = dead.concat(T.step(w, inp || {}, 1 / 30)); return dead; };
// ---- zonas
const spx = require('./_spot.js'), P1 = spx(700, { rad: 100 }), P2 = spx(1700, { rad: 100 }), P3 = spx(3100, { rad: 100 });
ok(T.zoneOf(T.CX, T.CY).id === 'pueblo' && T.zoneOf(P1.x, P1.y).id === 'pradera' && T.zoneOf(P2.x, P2.y).id === 'bosque' && T.zoneOf(P3.x, P3.y).id === 'desolacion', 'pueblo, pradera, bosque y desolación según la distancia');
ok(T.isPvp(P3.x, P3.y) && !T.isPvp(P2.x, P2.y) && !T.isPvp(T.CX, T.CY), 'el PvP solo existe en la Desolación');
{ const q = [spx(500, { rad: 60 }), spx(900, { rad: 60 }), spx(1200, { rad: 60 })].sort((a, b) => T.dist(a.x, a.y) - T.dist(b.x, b.y)); ok(T.lvlAt(q[0].x, q[0].y) < T.lvlAt(q[1].x, q[1].y) && T.lvlAt(q[1].x, q[1].y) < T.lvlAt(q[2].x, q[2].y) && T.lvlAt(T.CX, T.CY) === 0, 'cuanto más lejos del pueblo, más nivel tienen las criaturas'); }
// ---- mundo
const w = T.create(5), s = w.s;
ok(w.bossSpots.length === 4 && s.F.filter(f => f.boss && !f.lair).length === 4 && s.F.filter(f => f.boss && !f.lair).every(f => T.zoneOf(f.x, f.y).id === 'desolacion'), 'hay 4 jefes del mundo en la Desolación');
const A = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada')), B = T.join(w, 2, 'Beto', C.newBuild('guardian', 'espada'));
ok(T.inTown(A.x, A.y) && A.team !== B.team && A.team >= 2, 'los héroes nacen en el pueblo, cada uno en su propio bando');
// pueblo seguro y PvP por zonas
A.x = T.CX; A.y = T.CY; B.x = T.CX + 10; B.y = T.CY; const hp0 = B.hp; I.emit; C.hit(s, A, B, 30, 'tajo', {});
ok(s.nohit(A, B) === true, 'en el pueblo nadie puede herir a otro jugador');
const en = I.mkEnemy(s, 'lobo', 3, T.CX + 5, T.CY); ok(s.nohit(en, A) === true, 'las criaturas no pueden herir a quien está en el pueblo');
A.x = B.x = P1.x; A.y = B.y = P1.y; ok(s.nohit(A, B) === true, 'en la pradera los jugadores no se hieren entre sí');
A.x = P3.x; B.x = P3.x + 10; A.y = B.y = P3.y; ok(s.nohit(A, B) === false, 'en la Desolación sí pueden pelear');
A.x = P3.x; A.y = P3.y; B.x = P2.x; B.y = P2.y; ok(s.nohit(A, B) === true, 'si uno de los dos está fuera de la Desolación, no cuenta');
// aparición de criaturas
{ const w2 = T.create(9), p = T.join(w2, 1, 'Cai', C.newBuild('cazador', 'arco'), { x: P1.x, y: P1.y }); p.inv = 999; p.hp = p.maxHp = 1e9;
  run(w2, 20, {}); const foes = w2.s.F.filter(f => f.kind === 'e' && !f.boss && !f.lair);
  ok(foes.length >= 3 && foes.length <= 12, 'cerca de un jugador aparecen criaturas (' + foes.length + ')');
  ok(foes.every(f => T.dist(f.x, f.y) >= T.TOWN_R), 'ninguna criatura aparece ni entra en el pueblo');
  ok(foes.every(f => f.lvl <= 12), 'en la pradera las criaturas son de nivel bajo (máx ' + Math.max(...foes.map(f => f.lvl)) + ')');
  p.x = T.CX; p.y = T.CY; run(w2, 15, {}); ok(w2.s.F.filter(f => f.kind === 'e' && !f.boss && T.dist(f.x, f.y) < T.TOWN_R).length === 0, 'las criaturas no entran en el pueblo aunque te persigan');
  p.x = T.CX + 1500; p.y = T.CY + 900; run(w2, 5, {}); ok(w2.s.F.filter(f => f.kind === 'e' && !f.boss && !f.lair).every(f => Math.abs(f.x - p.x) < 800), 'las criaturas lejanas desaparecen (el mundo no se llena)'); }
// ---- muerte permanente y tumba
{ const w3 = T.create(11), s3 = w3.s, a = T.join(w3, 1, 'Dani', C.newBuild('guardian', 'hacha'), { x: T.CX + 400, y: T.CY }), z = T.join(w3, 2, 'Eli', C.newBuild('guardian', 'espada'), { x: T.CX + 405, y: T.CY });
  a.b.gold = 123; a.b.inv.push({ t: 'g', k: 'casco', q: 3 }); a.b.lvl = 4; C.refresh(a); const killer = I.mkEnemy(s3, 'orco', 5, a.x + 8, a.y); s3.F.push(killer); a.inv = 0;
  C.hit(s3, killer, a, 1e9, 'tajo', { env: true }); const dead = run(w3, 1, {});
  ok(dead.length === 1 && dead[0].f === a && dead[0].rec.n === 'Dani' && /Orco/i.test(dead[0].rec.by), 'al morir, el paso devuelve la muerte y quién la causó (' + (dead[0] && dead[0].rec.by) + ')');
  const tomb = w3.tombs.find(t => t.kind === 'tomb'); ok(tomb && tomb.gold === 123 && tomb.items.length >= 3 && tomb.items.some(o => o.k === 'casco' && o.q === 3) && tomb.items.some(o => o.t === 'w' && o.k === 'hacha'), 'la tumba guarda el oro, el arma, la armadura y la mochila (' + (tomb && tomb.items.length) + ' objetos)');
  ok(!s3.F.some(f => f.kind === 'p' && f.pid === 1) && w3.cem.length === 1 && w3.cem[0].lvl === 4, 'el héroe desaparece del mundo y queda en el cementerio');
  z.x = tomb.x + 80; ok(/Acércate/.test(T.lootTomb(w3, z, tomb.id)), 'no se puede saquear desde lejos');
  z.x = tomb.x + 5; z.y = tomb.y; const g0 = z.b.gold, n0 = z.b.inv.length; const msg = T.lootTomb(w3, z, tomb.id);
  ok(z.b.gold === g0 + 123 && z.b.inv.length > n0 - 1 && /Recogiste/.test(msg) && !w3.tombs.includes(tomb), 'otro jugador saquea la tumba: se lleva el oro y el equipo, y la tumba desaparece');
  ok(/Ya no está/.test(T.lootTomb(w3, z, tomb.id)), 'una tumba vacía ya no existe');
  // mochila llena: lo que no cabe se queda
  const t2 = { id: 99, kind: 'tomb', x: z.x, y: z.y, name: 'X', cls: 'guardian', lvl: 1, by: '', items: [{ t: 'g', k: 'botas', q: 1 }, { t: 'g', k: 'botas', q: 1 }], gold: 0, t0: s3.t }; w3.tombs.push(t2);
  z.b.inv = Array.from({ length: C.MAXINV - 1 }, () => ({ t: 'g', k: 'guantes', q: 0 })); const m2 = T.lootTomb(w3, z, 99); ok(t2.items.length === 1 && w3.tombs.includes(t2) && /llena/.test(m2), 'con la mochila casi llena, lo que no cabe se queda en la tumba');
  // persistencia del mundo
  const sv = JSON.parse(JSON.stringify(T.serialize(w3))), w4 = T.create(3, sv); ok(w4.tombs.length === w3.tombs.filter(t => t.kind === 'tomb').length && w4.cem.length === 1, 'las tumbas y el cementerio se guardan y se cargan'); }
// ---- servidor del mundo (sin red)
(async () => {
  const mem = new Map(), store = { get: async k => mem.get(k) || null, set: async (k, v) => { mem.set(k, v); } };
  await TR.init(store);
  const mkc = () => { const q = []; return { q, send: m => q.push(JSON.parse(m)) }; };
  const acc = { key: 'k1' }, ctx = { d: () => acc, save: () => Promise.resolve() }, ctx0 = { d: () => null, save: () => Promise.resolve() };
  const c0 = mkc(); TR.handle(c0, { t: 'tr', a: 'hello' }, ctx0); ok(c0.q[0].a === 'hello' && c0.q[0].acct === false && c0.q[0].ready, 'sin cuenta, el mundo lo pide (acct=false)');
  TR.handle(c0, { t: 'tr', a: 'enter', name: 'X', cls: 'guardian', weapon: 'espada' }, ctx0); ok(c0.q.some(m => m.a === 'err' && /sesión/.test(m.m)), 'no se entra sin iniciar sesión');
  const c1 = mkc(); TR.handle(c1, { t: 'tr', a: 'hello' }, ctx); ok(c1.q[0].has === false && c1.q[0].acct === true, 'con cuenta y sin héroe se ofrece crear uno');
  TR.handle(c1, { t: 'tr', a: 'enter', name: '', cls: 'guardian', weapon: 'espada' }, ctx); ok(c1.q.some(m => m.a === 'err'), 'un héroe necesita nombre');
  TR.handle(c1, { t: 'tr', a: 'enter', name: 'Ana', cls: 'guardian', weapon: 'espada' }, ctx);
  ok(c1.q.some(m => m.a === 'init') && acc.tier && acc.tier.name === 'Ana' && acc.tier.b.lvl === 1, 'se crea el héroe, entra al mundo y queda guardado en la cuenta');
  await sleep(400); const snaps = c1.q.filter(m => m.a === 's'); ok(snaps.length >= 3 && snaps[0].me.town === 1 && snaps[0].me.gl && snaps[0].f.length >= 1 && snaps[0].nf.some(d => d.nm === 'Ana'), 'el servidor envía el estado del mundo (' + snaps.length + ' fotos en 0,4 s)');
  const p = [...TR._pls.values()][0], world = TR._w();
  TR.handle(c1, { t: 'tr', a: 'in', mx: 1, my: 0, aim: 0, atk: 0, block: 0 }, ctx); const x0 = p.f.x; await sleep(500); ok(p.f.x > x0 + 20, 'el héroe se mueve con las órdenes del celular');
  // tienda solo en el pueblo
  p.f.b.gold = 5000; TR.handle(c1, { t: 'tr', a: 'op', o: 'buy', i: 0 }, ctx); ok(p.f.b.inv.length === 1 || p.f.b.gold < 5000, 'en el pueblo se puede comprar');
  p.f.x = P1.x; p.f.y = P1.y; const n1 = p.f.b.inv.length; TR.handle(c1, { t: 'tr', a: 'op', o: 'buy', i: 1 }, ctx); ok(p.f.b.inv.length === n1 && c1.q.some(m => m.a === 'msg' && /pueblo/.test(m.m)), 'fuera del pueblo no se compra');
  TR.handle(c1, { t: 'tr', a: 'op', o: 'equip', i: 0 }, ctx);
  // segundo jugador y takeover
  const accB = { key: 'k2' }, ctxB = { d: () => accB, save: () => Promise.resolve() }, c2 = mkc();
  TR.handle(c2, { t: 'tr', a: 'enter', name: 'Beto', cls: 'cazador', weapon: 'arco' }, ctxB); await sleep(300);
  ok(c1.q.filter(m => m.a === 's').pop().on === 2, 'el mundo es el mismo para todos: 2 jugadores conectados');
  const c1b = mkc(); TR.handle(c1b, { t: 'tr', a: 'enter' }, ctx); ok(c1.q.some(m => m.a === 'kicked') && c1b.q.some(m => m.a === 'init') && TR._pls.size === 2, 'entrar con la misma cuenta desde otro dispositivo toma el control del mismo héroe');
  // muerte permanente
  p.f.x = T.CX + 300; p.f.y = T.CY; p.f.b.gold = 77; const kil = I.mkEnemy(world.s, 'troll', 6, p.f.x + 8, p.f.y); world.s.F.push(kil); p.f.inv = 0; C.hit(world.s, kil, p.f, 1e9, 'tajo', { env: true });
  await sleep(300);
  const dm = c1b.q.find(m => m.a === 'dead'); ok(dm && dm.rec.n === 'Ana' && /Troll/i.test(dm.rec.by), 'el jugador recibe el aviso de su muerte (' + (dm && dm.rec.by) + ')');
  ok(!acc.tier && acc.cem && acc.cem.length === 1 && acc.cem[0].n === 'Ana', 'el personaje se borra de la cuenta para siempre y queda en tu cementerio');
  ok(world.tombs.some(t => t.kind === 'tomb' && t.name === 'Ana' && t.gold === 77) && mem.has('tierras') && JSON.parse(mem.get('tierras')).tombs.length === 1, 'la tumba queda en el mapa y el mundo se guarda');
  const c3 = mkc(); TR.handle(c3, { t: 'tr', a: 'hello' }, ctx); ok(c3.q[0].has === false && c3.q[0].mine.length === 1 && c3.q[0].cem.length >= 1, 'tras morir hay que crear otro héroe; las lápidas se ven en el menú');
  // salir desde el pueblo guarda el héroe
  const pb = [...TR._pls.values()][0]; pb.f.x = T.CX; pb.f.y = T.CY; pb.f.b.gold = 321; TR.handle(c2, { t: 'tr', a: 'leave' }, ctxB); ok(c2.q.some(m => m.a === 'left') && accB.tier && accB.tier.b.gold === 321 && TR._pls.size === 0, 'salir desde el pueblo guarda al héroe y lo quita del mundo');
  const c4 = mkc(); TR.handle(c4, { t: 'tr', a: 'enter' }, ctxB); ok(c4.q.some(m => m.a === 'init') && [...TR._pls.values()][0].f.b.gold === 321 && [...TR._pls.values()][0].f.name === 'Beto', 'al volver, tu héroe sigue igual (nivel, oro y equipo)');
  // desconexión con peligro cerca: se queda un rato
  const pf = [...TR._pls.values()][0]; pf.f.x = P1.x; pf.f.y = P1.y; const ek = I.mkEnemy(world.s, 'lobo', 2, pf.f.x + 60, pf.f.y); world.s.F.push(ek); TR.close(c4); ok(TR._pls.size === 1 && pf.leaveAt > Date.now(), 'si te desconectas con enemigos cerca, tu héroe se queda dormido unos segundos (no se puede huir desconectando)');
  TR.stop();
  // ---- página y servidor real
  const html = fs.readFileSync(__dirname + '/../public/tierras.html', 'utf8');
  ok(/ADA_BUILD:3\.39\.1/.test(html) && /id="ovDead"/.test(html) && /tierras\.js/.test(html) && /saquear|Saquear/.test(html), 'la página de Tierras Rotas está completa');
  const port = 3990 + (process.pid % 9), dir = '/tmp/ada-f99'; fs.rmSync(dir, { recursive: true, force: true });
  const srv = spawn('node', ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, DATA_DIR: dir, PORT: String(port) }, stdio: 'ignore' });
  const get = p => new Promise(res => http.get({ port, path: p }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => res({ s: r.statusCode, b })); }).on('error', () => res({ s: 0, b: '' })));
  let r = { s: 0 }; for (let i = 0; i < 40 && r.s !== 200; i++) { await sleep(250); r = await get('/tierras'); }
  const j = await get('/tierras.js'), ver = await get('/api/version');
  ok(r.s === 200 && /Tierras Rotas/.test(r.b) && j.s === 200 && /Tierras/.test(j.b) && /tierras\.html/.test(ver.b), 'el servidor sirve /tierras, tierras.js y comprueba su versión');
  srv.kill(); console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
})();
