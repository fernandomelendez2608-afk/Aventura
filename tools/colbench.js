// Banco del Coliseo clásico: partidas de bots (y opcionalmente un «entrenador» que usa entrenar/fichar). Uso: node tools/colbench.js [bots=4] [colEvery=10] [colSeasons=8] [semillas=3] [entrenador=0|1]
require('../test/seed.js');
const E = require('../engine.js'), S = require('../shared.js');
const nb = +process.argv[2] || 4, ev = +process.argv[3] || 10, se = +process.argv[4] || 8, ns = +process.argv[5] || 3, tr = +process.argv[6] || 0;
const wins = {}; let sumGap = 0, sumTrainerPos = 0;
for (let i = 0; i < ns; i++) {
  const g = E.createGame('CL' + i, 'Humano', 't'); g.cfg.mode = 'coliseo'; g.cfg.sim = true; g.cfg.colEvery = ev; g.cfg.colSeasons = se; const pers = ['granjero', 'conquistador', 'equilibrado', 'cazador', 'mercader', 'saqueador', 'defensor', 'estratega'];
  for (let k = 0; k < nb; k++) E.addBot(g, pers[k % pers.length]); const er = E.startGame(g); if (er) throw new Error(er);
  const t0 = Date.now(); let bought = 0, trained = 0, errs = 0;
  for (let t = 0; t < ev * se + 20 && g.status !== 'over'; t++) {
    if (tr) { // el jugador 0 entrena a sus mejores gladiadores y ficha lo que pueda pagar
      const me = g.players[0], mine = g.units.filter(u => u.o === 0 && !u.aux).sort((a, b) => b.lv - a.lv);
      for (const u of mine.slice(0, 14)) { const r = E.cmd(g, 0, { a: 'coltrain', u: u.id }); if (r && !r.err) trained++; }
      const info = E.colInfo ? null : null; for (const c of ((g.col && g.col.mk[0]) || []).slice().sort((a, b) => b.lv - a.lv)) { const r = E.cmd(g, 0, { a: 'colbuy', id: c.id }); if (r && !r.err) bought++; }
    }
    if (tr) g.players[0].auto = true; // el bot lo dirige (cazar, forjar, equipar) y él solo añade entrenar y fichar
    try { E.advanceTurn(g); } catch (e) { errs++; console.log('ERROR turno', g.turn, e.message); break; }
  }
  const C = g.col, order = g.players.slice().sort((a, b) => (C.glory[b.id] || 0) - (C.glory[a.id] || 0));
  const gl = order.map(p => (C.glory[p.id] || 0)), pos = order.findIndex(p => p.id === 0) + 1;
  sumGap += gl[0] - gl[gl.length - 1]; sumTrainerPos += pos; wins[order[0].name] = (wins[order[0].name] || 0) + 1;
  const units = g.players.map(p => g.units.filter(u => u.o === p.id && !u.aux).length), lv = g.players.map(p => { const us = g.units.filter(u => u.o === p.id && !u.aux); return us.length ? Math.round(us.reduce((a, u) => a + u.lv, 0) / us.length * 10) / 10 : 0; });
  console.log(`semilla ${i}: turno ${g.turn} · torneos ${C.n}/${C.total} · ${g.status} · gloria ${order.map(p => p.name + ' ' + (C.glory[p.id] || 0)).join(', ')} · unidades ${units.join('/')} · nivel medio ${lv.join('/')}${tr ? ` · entrenador: puesto ${pos}, entrenó ${trained}, fichó ${bought}` : ''} · ${Date.now() - t0} ms${errs ? ' · ERRORES ' + errs : ''}`);
}
console.log('campeones:', JSON.stringify(wins), '· diferencia media 1.º-último:', (sumGap / ns).toFixed(1) + (tr ? ' · puesto medio del entrenador: ' + (sumTrainerPos / ns).toFixed(1) : ''));
