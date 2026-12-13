// v1.91.0 — Civilización: todos empiezan en paz; para atacar hay que declarar la guerra
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const g = E.createGame('PZ1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'conquistador'); E.addBot(g, 'pacifista'); E.startGame(g); g.cfg.sim = true;
ok(g.players.every(a => g.players.every(b => a === b || g.dip[a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id] === 'paz')), 'al empezar todos están en paz');
const snap = E.snapshot(g, 0); ok(snap.dip[1] === 'paz' && snap.dip[2] === 'paz', 'el cliente ve la paz');
// una unidad enemiga pegada a una de Ana
const mine = g.units.find(u => u.o === 0 && !u.col && !u.bld), foe = g.units.find(u => u.o === 1 && !u.bld);
foe.x = mine.x + 1; foe.y = mine.y; mine.mp = 99; mine.acted = false; mine.atk = 0;
let r = E.cmd(g, 0, { a: 'attack', u: mine.id, tt: 'u', id: foe.id });
ok(r.err, 'en paz no se puede atacar: ' + (r.err || 'SIN ERROR'));
r = E.cmd(g, 0, { a: 'dip', d: 'break', to: 1 });
ok(!r.err && /Guerra declarada/.test(r.msg || ''), 'declarar la guerra: ' + (r.msg || r.err));
ok(g.events.some(e => /declara la guerra a/.test(e.text)), 'se avisa a todos de la declaración');
r = E.cmd(g, 0, { a: 'attack', u: mine.id, tt: 'u', id: foe.id });
ok(r.err, 'la guerra no empieza hasta pasar 2 turnos');
turn(g); turn(g); turn(g);
ok(!g.dip['0-1'], 'tras 2 turnos están en guerra');
ok(g.dip['0-2'] === 'paz', 'con los demás sigue la paz');
const mine2 = g.units.find(u => u.o === 0 && !u.col && !u.bld), foe2 = g.units.find(u => u.o === 1 && !u.bld);
foe2.x = mine2.x + 1; foe2.y = mine2.y; mine2.mp = 99; mine2.acted = false; mine2.atk = 0; mine2.hp = 999;
r = E.cmd(g, 0, { a: 'attack', u: mine2.id, tt: 'u', id: foe2.id });
ok(!r.err, 'en guerra ya se puede atacar' + (r.err ? ': ' + r.err : ''));
// paz y alianza siguen funcionando
r = E.cmd(g, 0, { a: 'dip', d: 'offer', to: 2, k: 'alianza' }); ok(!r.err, 'se puede proponer alianza a alguien en paz');
// bots: en una partida larga hay bots que declaran guerra y bots que se alían
const h = E.createGame('PZ2', 'Ana', 'tok'); h.cfg.mode = 'civ'; h.cfg.sim = true; for (let i = 0; i < 12; i++) E.addBot(h, ''); E.startGame(h);
for (let t = 0; t < 80; t++) turn(h);
const ev = h.events.concat(h.chron || []), war = h.events.filter(e => /declara la guerra a/.test(e.text)).length, al = h.events.filter(e => /forman una alianza/.test(e.text)).length;
const st = Object.values(h.dip), wars = 78 - st.length; ok(wars > 0, 'los bots declaran guerras (' + wars + ' parejas en guerra de 78)');
ok(st.includes('alianza') || al > 0, 'los bots llegan a formar alianzas (' + st.filter(x => x === 'alianza').length + ')');
// escudos: el cliente recibe la clave de unidad también de las ajenas y el dibujo en escudo está en el cliente
{ const h2 = E.createGame('PZ3', 'Ana', 'tok'); h2.cfg.mode = 'civ'; E.addBot(h2, ''); E.startGame(h2); const f = h2.units.find(u => u.o === 1 && !u.bld); const me = h2.units.find(u => u.o === 0 && !u.bld); f.x = me.x + 1; f.y = me.y;
  const sn = E.snapshot(h2, 0), row = sn.others.find(o => o.id === f.id); ok(row && row.ck === 'garrote' && row.ac === 0, 'las unidades ajenas llevan su tipo (ck) y su armadura (ac) para dibujar el escudo');
  const html = require('fs').readFileSync(__dirname + '/../public/index.html', 'utf8'); ok(/function drawShield/.test(html) && /CIV_SHIELD/.test(html), 'el cliente dibuja los regimientos como escudos en Civilización'); }
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
