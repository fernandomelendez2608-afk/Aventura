// v1.82.0: Ciudadela — oleadas que no se atascan, juego en solitario, tope de unidades de bots, forja x3, Infierno más duro
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { if (!c) { console.log('FALLA', m); bad++; } };
const mk = (code, nb, o) => { const g = E.createGame(code, 'H', 't'); g.cfg.mode = 'ciudadela'; g.cfg.sim = !!(o && o.sim); g.cfg.waveGap = 10; Object.assign(g.cfg, o || {}); for (let i = 0; i < nb; i++) E.addBot(g, 'azar'); return g; };
// 1) solitario
{ const g = mk('S1', 0); const e = E.startGame(g); ok(!e, 'Ciudadela en solitario arranca: ' + e); ok(g.status === 'playing' && g.cw, 'estado jugando');
  const g2 = E.createGame('S2', 'H', 't'); g2.cfg.mode = 'normal'; ok(typeof E.startGame(g2) === 'string', 'otros modos siguen pidiendo 2 jugadores'); }
// 2) una criatura atascada o con el plazo vencido no bloquea la oleada siguiente
{ const g = mk('S3', 1); E.startGame(g); const w = g.cw; w.next = g.turn + 1; E.advanceTurn(g); E.advanceTurn(g);
  ok(w.n === 1 && w.ids.length > 0, 'oleada 1 en marcha');
  const keep = g.creatures.find(c => w.ids.includes(c.id)); for (const c of g.creatures.slice()) if (w.ids.includes(c.id) && c !== keep) g.creatures.splice(g.creatures.indexOf(c), 1);
  keep.ttl = 1; E.advanceTurn(g); E.advanceTurn(g);
  ok(w.cleared === 1, 'la rezagada con plazo vencido ya no retiene la oleada (cleared=' + w.cleared + ')'); ok(w.next > g.turn, 'se programó la oleada siguiente'); }
// 3) tope de unidades de los bots al criar
{ const g = mk('S4', 2, { sim: true }); E.startGame(g); const bot = g.players.find(p => p.bot);
  ok(S.CIT.botUnits === 16, 'botUnits'); for (let t = 0; t < 250 && g.status === 'playing'; t++) E.advanceTurn(g);
  const n = g.units.filter(u => u.o === bot.id && !u.gr && !u.sm && !u.cart).length; ok(n <= 40, 'bot con demasiadas unidades: ' + n); }
// 4) forja x3 en la ciudad compartida; Infierno: stats por oleada
{ const g = mk('S5', 1); E.startGame(g); const c = g.cities.find(q => q.cit); const s0 = E.snapshot(g, 0); const o = s0.cities.find(q => q.cit); ok(o && o.cm >= 12, 'forja por turno x3: ' + (o && o.cm)); }
{ const g = mk('S6', 1, { citDiff: 'infierno' }); E.startGame(g); g.cw.n = 29; g.cw.cleared = 29; g.cw.next = g.turn; E.advanceTurn(g); const c = g.creatures.find(q => g.cw.ids.includes(q.id)); ok(c && c.hm > 2.6, 'hm de Infierno oleada 30: ' + (c && c.hm)); ok(c && c.hp === E.cstats(c, g).mhp, 'vida inicial con hm'); }
if (bad) process.exit(1); console.log('features53 OK');
