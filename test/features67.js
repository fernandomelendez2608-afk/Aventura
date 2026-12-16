// v1.89.0 — mundos grandes: el índice de posiciones se mantiene al día sin rehacerse (turnos mucho más rápidos) y el cliente dibuja el terreno por trozos
require('./seed.js');
const fs = require('fs'), E = require('../engine.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const keysOf = m => [...m.keys()].sort((a, b) => a - b).join(',');
function rebuilt(g) { const w = g.map.w, U = new Map(), C = new Map(), T = new Map(); for (const u of g.units) U.set(u.y * w + u.x, u); for (const c of g.creatures) C.set(c.y * w + c.x, c); for (const c of g.cities) T.set(c.y * w + c.x, c); return { U, C, T }; }
function check(g, label) {
  const ix = g._ix; if (!ix || g._iv !== g._v) return true; // índice invalidado: se rehará al pedirlo, no hay nada que comparar
  const r = rebuilt(g); return keysOf(ix.C) === keysOf(r.C) && keysOf(ix.U) === keysOf(r.U) && keysOf(ix.T) === keysOf(r.T) && [...ix.C].every(([k, c]) => r.C.get(k) === c);
}
for (const mode of ['mundo', 'clasico', 'ciudadela']) {
  const g = E.createGame('IX' + mode, 'Ana', 'tok'); g.cfg.mode = mode; if (mode !== 'mundo') { E.addBot(g, 'granjero'); E.addBot(g, 'guerrero'); } if (mode === 'ciudadela') g.cfg.sim = true;
  const err = E.startGame(g); if (err) throw new Error(err); if (mode === 'mundo') { E.joinWorld(g, 'Beto', 't2'); g.cfg.worldSize = 'grande'; }
  let allOk = true, valid = 0, n = mode === 'ciudadela' ? 30 : 60;
  for (let t = 0; t < n; t++) { for (const p of g.players) p.ready = true; E.advanceTurn(g); E.idx(g); if (!check(g)) { allOk = false; break; } if (g._ix && g._iv === g._v) valid++; }
  ok(allOk && valid > 0, mode + ': tras ' + n + ' turnos el índice de criaturas, unidades y ciudades coincide con uno rehecho desde cero');
}
// criaturas que se crean, se mueven y se quitan mantienen el índice
{
  const g = E.createGame('IX2', 'Ana', 'tok'); g.cfg.mode = 'mundo'; g.cfg.worldMap = 'azar'; E.startGame(g); E.idx(g);
  const before = g.creatures.length; let spot = null; for (let y = 5; y < 40 && !spot; y++) for (let x = 5; x < 40 && !spot; x++) if ('g'.includes(g.map.t.charAt(y * g.map.w + x)) && !E.idx(g).C.has(y * g.map.w + x) && !E.idx(g).U.has(y * g.map.w + x) && !E.idx(g).T.has(y * g.map.w + x)) spot = { x, y };
  const c = E.spawnCreature(g, 'lobo', spot.x, spot.y, 1);
  ok(g.creatures.length === before + 1 && g._iv === g._v && E.idx(g).C.get(spot.y * g.map.w + spot.x) === c, 'una criatura nueva entra en el índice sin rehacerlo');
  const v0 = g._v; for (const p of g.players) p.ready = true; E.advanceTurn(g); E.idx(g);
  ok(check(g) && g._v > v0, 'tras un turno sigue coincidiendo');
}
// cliente
const html = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
ok(/const TCH = 32/.test(html) && /function tcChunk\(/.test(html) && /function tcChunksSync\(/.test(html) && /tcc\.chunked/.test(html), 'el cliente dibuja el terreno de los mapas grandes por trozos de 32×32');
ok(/TCH_MAX = 48/.test(html) && /TCK\.m\.delete\(TCK\.m\.keys\(\)\.next\(\)\.value\)/.test(html), 'hay un máximo de trozos en memoria (los menos usados se descartan)');
ok(/w \* hh \* TCZ \* TCZ > 14e6\) return tcGetChunked\(\)/.test(html), 'los mapas pequeños siguen usando el lienzo único de siempre');
process.exit(bad ? 1 : 0);
