// v3.1.0 — Coliseo en vivo, fase 2: cuenta, tienda, mochila, subclases, invocadores y torneos
require('./seed.js');
const fs = require('fs'), C = require('../public/coliseo.js'), R = require('../coliseo-rooms.js'), SH = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const bot = (s, f) => { const T = s.F.filter(x => !x.dead && x.team !== f.team).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!T) return {}; const dx = T.x - f.x, dy = T.y - f.y, d = Math.hypot(dx, dy), w = f.ranged ? 90 : 16; return { aim: Math.atan2(dy, dx), mx: d > w ? dx / d : 0, my: d > w ? dy / d : 0, atk: d < (f.ranged ? 200 : 35), summon: true }; };
const run = (s, secs, hook) => { for (let i = 0; i < secs * 30 && !s.over; i++) { const inp = []; for (const f of C.players(s)) inp[f.pid] = f.dead ? {} : bot(s, f); if (hook) hook(s); C.step(s, inp, 1 / 30); } };
// mochila y tienda
{ const b = C.newBuild('duelista', 'espada'); b.gold = 5000; b.lvl = 12; const of = C.shopOffers(b, 100); ok(of.length === 6 && of.every(o => o.p > 0), 'la tienda ofrece 6 artículos con precio');
  ok(JSON.stringify(of.map(o => [o.k, o.q])) === JSON.stringify(C.shopOffers(b, 100).map(o => [o.k, o.q])), 'la tienda es la misma todo el día');
  const g0 = b.gold; ok(C.buyItem(b, 100, 0) === null && b.gold < g0 && b.inv.length === 1, 'comprar descuenta el oro y llena la mochila'); ok(C.buyItem(b, 100, 0) !== null, 'no se compra dos veces lo mismo');
  const p = { gold: 1, inv: [], lvl: 1, sk: {}, w: { k: 'espada', t: 0 }, sh: 0, g: {} }; ok(C.buyItem(Object.assign(C.newBuild('guardian', 'espada'), { gold: 1 }), 100, 0) !== null, 'sin oro no se compra');
  const w0 = b.w.k, it = b.inv[0]; b.inv = [{ t: 'w', k: 'hacha', q: 2 }]; C.equipItem(b, 0); ok(b.w.k === 'hacha' && b.w.t === 2 && b.inv.some(x => x.k === w0), 'equipar cambia el arma y guarda la anterior');
  b.inv = [{ t: 'w', k: 'arco', q: 1 }]; b.sh = 3; C.equipItem(b, 0); ok(b.sh === null && b.inv.some(x => x.t === 's' && x.q === 3), 'un arma de dos manos guarda el escudo en la mochila');
  b.inv = [{ t: 's', k: 'escudo', q: 2 }]; ok(C.equipItem(b, 0) !== null, 'no se equipa escudo con arma de dos manos');
  b.inv = [{ t: 'g', k: 'casco', q: 4 }]; const gl = b.gold; C.sellItem(b, 0); ok(b.gold > gl && !b.inv.length, 'vender da oro'); }
// subclase y reinicio
{ const b = C.newBuild('paladin', 'maza'); ok(C.chooseSub(b, 'cruzado') !== null, 'la subclase pide nivel ' + C.SUBLV); b.lvl = C.SUBLV; const d0 = C.derive(b).prot; ok(C.chooseSub(b, 'cruzado') === null && b.sub === 'cruzado', 'se elige la subclase'); ok(C.derive(b).prot > d0, 'la subclase aplica sus bonos'); ok(C.chooseSub(b, 'inquebrantable') !== null, 'solo una subclase');
  b.sk.dano = 3; b.gold = 10000; ok(C.respecBuild(b) === null && !b.sk.dano && !b.sub && b.pts === 3, 'reiniciar devuelve puntos y subclase por oro'); }
// guardado
{ const b = C.newBuild('cazador', 'arco'); b.lvl = 20; b.gold = 77; b.sk.dano = 4; b.g.casco = 3; b.inv.push({ t: 'g', k: 'botas', q: 2 });
  const s2 = C.saveBuild(b), l = C.loadBuild(JSON.parse(JSON.stringify(s2))); ok(l && l.lvl === 20 && l.gold === 77 && l.sk.dano === 4 && l.g.casco === 3 && l.inv.length === 1 && l.w.k === 'arco', 'la ficha se guarda y se recupera igual');
  const evil = C.loadBuild({ cls: 'cazador', lvl: 99999, gold: -5, sk: { dano: 999, hack: 5 }, w: { k: 'laser', t: 99 }, g: { casco: 999 }, inv: [{ t: 'w', k: 'x', q: 1 }, { t: 'g', k: 'casco', q: 99 }], sub: 'nada' });
  ok(evil && evil.lvl <= 1000 && evil.gold >= 0 && evil.sk.dano <= C.capOf('dano') && !evil.sk.hack && C.WP[evil.w.k] && evil.w.t <= 9 && evil.g.casco <= 9 && evil.inv.length === 1 && !evil.sub, 'lo guardado se valida: nada de números imposibles'); ok(C.loadBuild({ cls: 'inventada' }) === null, 'clase inexistente rechazada'); }
// invocadores
{ const s = C.create(5, { mode: 'coop', players: [{ name: 'N', cls: 'nigromante', weapon: 'calavera' }, { name: 'I', cls: 'invocador', weapon: 'silbato' }] }); let mx = 0, own = true;
  run(s, 25, ss => { const ms = ss.F.filter(f => f.kind === 'm' && !f.dead); mx = Math.max(mx, ms.length); }); ok(mx >= 2, 'los invocadores llaman criaturas (' + mx + ' a la vez)'); ok(s.F.filter(f => f.kind === 'm').every(m => SH.CREATURES[m.eid] && m.team === 0), 'las invocaciones son criaturas del juego y pelean de tu lado');
  ok(C.players(s).reduce((a, f) => a + f.kills, 0) > 0, 'las muertes de las invocaciones cuentan para su dueño'); }
{ const s = C.create(5, { mode: 'coop', players: [{ name: 'N', cls: 'nigromante', weapon: 'calavera' }] }); const f = C.players(s)[0]; s.phase = 'fight'; s.pend = []; for (let i = 0; i < 80; i++) C.step(s, [{ summon: true }], 1 / 30); ok(s.F.filter(x => x.kind === 'm').length <= 2, 'máximo de invocaciones a la vez'); }
// oro
{ const s = C.create(5, { mode: 'coop', players: [{ name: 'A', cls: 'guardian', weapon: 'espada' }] }); const f = C.players(s)[0]; s.phase = 'fight'; s.pend = []; const e = C.mkEnemy(s, 'lobo', 3, 100, 100); s.F.push(e); C.hit(s, f, e, 99999, 'tajo', { env: true }); ok(f.b.gold > 0, 'matar enemigos da oro'); }
// torneo
{ const s = C.create(9, { mode: 'torneo', players: ['guardian', 'duelista', 'cazador', 'asesino', 'mago'].map((c, i) => ({ name: 'P' + i, cls: c, weapon: ['espada', 'hacha', 'arco', 'daga', 'varita'][i] })) });
  s.F[0].b.lvl = 30; C.refresh(s.F[0]); const hp0 = s.F[0].maxHp; run(s, 600); ok(s.over && s.over.tour && s.over.winner >= 0, 'el torneo termina con campeón'); ok(s.br.hist.length === 4, 'una eliminatoria de 5 jugadores tiene 4 combates (' + s.br.hist.length + ')');
  const ch = s.F.find(f => f.pid === s.over.winner); ok(ch.b.tr === 1 && s.over.prize > 0, 'el campeón recibe trofeo y premio');
  ok(C.players(s).every(f => f.lvOv === 1), 'el torneo es nivelado: todos pelean con el nivel del más bajo'); }
// cuenta: se guarda y se recarga en otra sala
{ const store = { gl: undefined }, acc = { d: () => store, save: async () => { store.saved = (store.saved || 0) + 1; } }, mkc = () => ({ sent: [], send(x) { this.sent.push(JSON.parse(x)); } });
  const a = mkc(); R.handle(a, { t: 'co', a: 'create', name: 'Ana' }, acc); const code = a.sent.find(x => x.a === 'joined').code, rm = R.rooms.get(code);
  R.handle(a, { t: 'co', a: 'pick', cls: 'duelista', weapon: 'hacha' }, acc); ok(rm.pls[0].build.cls === 'duelista' && rm.pls[0].build.w.k === 'hacha', 'un gladiador nuevo elige clase y arma');
  rm.pls[0].build.gold = 5000; rm.pls[0].build.lvl = 12; R.handle(a, { t: 'co', a: 'buy', i: 0 }, acc); ok(store.gl && store.gl.inv.length === 1 && store.saved >= 1, 'comprar en la sala se guarda en la cuenta');
  R.handle(a, { t: 'co', a: 'pick', cls: 'mago', weapon: 'varita' }, acc); ok(rm.pls[0].build.cls === 'duelista', 'con progreso ya no se cambia de clase');
  R.handle(a, { t: 'co', a: 'start' }, acc); for (let i = 0; i < 200; i++) R.tickRoom(rm, 1 / 30);
  const sn = a.sent.filter(x => x.a === 's').pop(); ok(sn && sn.me && typeof sn.me.gold === 'number', 'el estado trae tu oro');
  R.close(a); R.rooms.clear(); R.byConn.clear();
  const b2 = mkc(); R.handle(b2, { t: 'co', a: 'create', name: 'Ana' }, acc); const r2 = R.rooms.get(b2.sent.find(x => x.a === 'joined').code); ok(r2.pls[0].build.lvl === 12 && r2.pls[0].build.inv.length === 1, 'al volver a entrar, el gladiador sigue ahí');
  const room = b2.sent.filter(x => x.a === 'room').pop(); ok(room.gl && !room.gl.fresh && room.gl.shop.length === 6, 'la sala manda tu panel (mochila y tienda)');
  R.handle(b2, { t: 'co', a: 'reset' }, acc); ok(!store.gl && R.rooms.get(r2.code).pls[0].build.lvl === 1, 'empezar un gladiador nuevo borra el guardado');
  const gst = mkc(); R.handle(gst, { t: 'co', a: 'create', name: 'Invitado' }); ok(gst.sent.some(x => x.a === 'joined'), 'un invitado sin cuenta también puede jugar');
  const tr = mkc(); R.handle(tr, { t: 'co', a: 'cfg', mode: 'torneo' }); R.handle(gst, { t: 'co', a: 'cfg', mode: 'torneo' }); R.handle(gst, { t: 'co', a: 'start' }); const gr = [...R.rooms.values()].find(x => x.pls[0].name === 'Invitado'); ok(gr.mode === 'torneo' && gr.phase === 'lobby', 'el torneo necesita al menos 2 jugadores');
  R.rooms.clear(); R.byConn.clear(); R.stop(); }
const h = fs.readFileSync(__dirname + '/../public/coliseo.html', 'utf8');
ok(/glPanel/.test(h) && /data-op/.test(h) && /Torneo 1 contra 1/.test(h) && /bU/.test(h), 'el cliente tiene mochila, tienda, torneo e invocar');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
