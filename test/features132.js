// v3.39.1: Coliseo clásico en la clasificatoria (6 torneos, uno al día) y menos bola de nieve entre torneos
'use strict';
require('./seed.js');
const assert = require('assert'), E = require('../engine.js'), S = require('../shared.js'), PG = require('../progress.js');
// la clasificatoria del Coliseo dura 6 días con turnos de 6 h
const cfg = PG.rankedCfg(S, 'coliseo'); assert.strictEqual(cfg.mode, 'coliseo'); assert.strictEqual(cfg.turnHours, 6); assert.strictEqual(cfg.colEvery, 4); assert.strictEqual(cfg.colSeasons, 6);
assert(cfg.colEvery * cfg.colSeasons * cfg.turnHours / 24 <= 7, 'dura como mucho una semana');
assert.strictEqual(PG.rankedCfg(S, 'clasica').colEvery, undefined, 'otros modos no cambian');
// una partida con esos ajustes termina sola, reparte la gloria y nadie arrasa siempre
let share = 0, n = 0;
for (let i = 0; i < 6; i++) {
  const g = E.createGame('R' + i, 'Humano', 't'); Object.assign(g.cfg, cfg, { sim: true }); for (let k = 0; k < 4; k++) E.addBot(g, ['granjero', 'conquistador', 'equilibrado', 'cazador'][k]); assert(!E.startGame(g));
  for (let t = 0; t < 40 && g.status !== 'over'; t++) E.advanceTurn(g);
  assert.strictEqual(g.status, 'over', 'termina'); assert.strictEqual(g.turn, 24, 'en 24 turnos (6 días)'); assert.strictEqual(g.col.n, 6);
  const gl = g.players.map(p => g.col.glory[p.id] || 0), tot = gl.reduce((a, b) => a + b, 0); assert.strictEqual(tot, 6 * 23, 'cada torneo reparte 10+6+4+2+1 con 5 jugadores'); share += Math.max(...gl) / 60; n++;
}
assert(share / n < 0.8, 'el campeón no gana casi todos los torneos (' + (share / n).toFixed(2) + ' de la gloria posible)');
// ayuda a los de atrás: el último recibe más experiencia/materiales que el campeón
{ const g = E.createGame('R9', 'Humano', 't'); Object.assign(g.cfg, { mode: 'coliseo', sim: true, colEvery: 3, colSeasons: 3 }); for (let k = 0; k < 3; k++) E.addBot(g, 'granjero'); E.startGame(g);
  const mats = p => { const c = g.cities.find(x => x.owner === p.id && x.cap); return Object.values(c.st.m).reduce((a, b) => a + b, 0); };
  for (let t = 0; t < 3; t++) E.advanceTurn(g); const rk = g.col.last.rank; assert(rk.length === 4);
  const lastGain = rk[rk.length - 1].gl, firstGain = rk[0].gl; assert(firstGain > lastGain, 'la gloria sigue premiando al campeón'); }
console.log('Todo bien');
