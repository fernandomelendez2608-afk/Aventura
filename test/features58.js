// v1.82.0 — oleadas con calendario fijo: la n llega en el turno n×separación, esté o no superada la anterior
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const g = E.createGame('CAL1', 'H', 't'); Object.assign(g.cfg, { mode: 'ciudadela', sim: true, waveGap: 25, idleTurns: 0 });
E.addBot(g, 'azar'); E.startGame(g); g.cit.hp = g.cit.max = 999999;
ok(g.cw.next === 25, 'la primera llega en el turno 25');
const seen = [];
for (let i = 0; i < 80 && g.status === 'playing'; i++) { const n0 = g.cw.n; E.advanceTurn(g); if (g.cw.n > n0) seen.push([g.cw.n, g.turn]); g.creatures.forEach(c => { if (c.tg) c.hp = Math.max(c.hp, 1); }); }
ok(seen.length >= 3, 'llegaron varias oleadas (' + JSON.stringify(seen) + ')');
ok(seen.every(([n, t]) => t >= n * 25 && t <= n * 25 + 1), 'cada oleada n en el turno ~n×25 aunque la anterior siga viva');
ok(g.cw.next === (g.cw.n + 1) * 25, 'la siguiente ya está en el calendario (' + g.cw.next + ')');
process.exit(bad ? 1 : 0);
