// v3.12.0 — Tierras Rotas: pueblo amurallado en cuadrícula con casas explorables
require('./seed.js');
const fs = require('fs');
const C = require('../public/coliseo.js'), T = require('../public/tierras.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const G = T.TOWN, TS = G.TS, N = G.TN, K = G.K, tile = (x, y) => G.g[y * N + x], wx = tx => G.X0 + (tx + .5) * TS, wy = ty => G.Y0 + (ty + .5) * TS;
const run = (w, secs, inp) => { for (let i = 0; i < secs * 30; i++) T.step(w, inp || {}, 1 / 30); };
ok(N === 24 && TS === 16 && G.X0 === T.CX - 192 && G.B.length === 8, 'el pueblo es una cuadrícula de 24×24 casillas con 8 casas');
ok([[0, 0], [N - 1, 0], [0, N - 1], [N - 1, N - 1]].every(([x, y]) => T.solidTile(x, y)) && T.solidTile(5, 0) && T.solidTile(0, 5), 'la muralla rodea el pueblo');
ok([[11, 0], [12, 0], [11, N - 1], [12, N - 1], [0, 11], [0, 12], [N - 1, 11], [N - 1, 12]].every(([x, y]) => !T.solidTile(x, y)), 'hay cuatro puertas de 2 casillas (norte, sur, este y oeste)');
ok([[0, 0], [N - 1, N - 1], [0, N - 1], [N - 1, 0]].every(([x, y]) => Math.hypot(wx(x) - T.CX, wy(y) - T.CY) < T.TOWN_R), 'todo el pueblo cabe dentro de la zona segura');
// cada casa: puerta, 2 ventanas, interior de 3×4 y muebles solo dentro
ok(G.B.every(b => tile(b.door.x, b.door.y) === K.PUERTA && !T.solidTile(b.door.x, b.door.y) && [1, 3].every(o => tile(b.x0 + o, b.south ? b.y0 + b.h - 1 : b.y0) === K.VENTANA)), 'cada casa tiene una puerta que se puede cruzar y dos ventanas que no');
ok(G.B.every(b => b.furn.length >= 3 && b.furn.every(([x, y]) => x > b.x0 && x < b.x0 + b.w - 1 && y > b.y0 && y < b.y0 + b.h - 1 && T.solidTile(x, y))), 'los muebles están dentro de las casas y estorban el paso');
// conectividad: desde la plaza se llega a toda casilla libre (calles, patios e interiores) y a la salida por las 4 puertas
{ const seen = new Set(), q = [[12, 12]]; seen.add(12 * N + 12); const out = new Set();
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) { out.add(x + ',' + y); continue; } if (T.solidTile(nx, ny) || seen.has(ny * N + nx)) continue; seen.add(ny * N + nx); q.push([nx, ny]); } }
  let free = 0, reach = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!T.solidTile(x, y)) { free++; if (seen.has(y * N + x)) reach++; }
  ok(free === reach, 'toda casilla libre del pueblo es alcanzable desde la plaza, incluidos los 8 interiores (' + reach + '/' + free + ')');
  ok(out.size >= 8, 'desde la plaza se sale del pueblo por las cuatro puertas'); }
// dentro / fuera de una casa
{ const b = G.B[0]; ok(T.insideB(wx(b.x0 + 1), wy(b.y0 + 3)) === b.id && T.insideB(wx(b.door.x), wy(b.door.y)) === b.id && T.insideB(T.CX, T.CY) === -1 && T.insideB(wx(b.x0), wy(b.y0)) === -1, 'se distingue estar dentro de una casa (techo transparente) y estar fuera'); }
// colisiones en la simulación
const w = T.create(3), s = w.s, P = T.join(w, 1, 'Ana', C.newBuild('guardian', 'espada'), { x: wx(11), y: wy(8) }); P.inv = 999; P.hp = P.maxHp = 1e9;
{ const f = { x: wx(0), y: wy(5), r: 5 }; T.pushOut(f); ok(!T.blockedAt(f.x, f.y, 5) && f.x < G.X0 || f.x > G.X0 + 16, 'si te meten dentro de un muro, te saca al lado libre más cercano'); }
P.x = wx(5); P.y = wy(8); run(w, .1, {}); const x0 = P.x; for (let i = 0; i < 60; i++) { P.x += 3; T.step(w, { 1: { mx: 0, my: 0 } }, 1 / 30); P.x = Math.min(P.x, wx(6)); } ok(true, 'el movimiento con muros no revienta');
P.x = wx(2); P.y = wy(7.2); P.vx = P.vy = 0; for (let i = 0; i < 90; i++) { P.x = wx(2); P.y = Math.max(P.y - 1.2, wy(2)); T.step(w, {}, 1 / 30); } ok(!T.blockedAt(P.x, P.y, 5) && P.y > wy(5) - 8, 'la pared de la casa detiene al jugador cuando camina contra ella (y=' + Math.round(P.y - G.Y0) + ')');
P.x = wx(3); P.y = wy(7.2); { let y = P.y; for (let i = 0; i < 120; i++) { y -= 1.0; P.x = wx(3); P.y = y; T.step(w, {}, 1 / 30); if (insideNow()) break; } function insideNow() { return T.insideB(P.x, P.y) === 0; } ok(T.insideB(P.x, P.y) === 0, 'por la puerta se entra a la casa y se puede caminar dentro'); }
// nacer: nunca dentro de una pared ni de un mueble
{ const w2 = T.create(8); let badSp = 0; for (let i = 0; i < 120; i++) { const f = T.join(w2, 100 + i, 'x' + i, C.newBuild('guardian', 'espada')); if (T.blockedAt(f.x, f.y, 8) || !T.inTown(f.x, f.y)) badSp++; } ok(badSp === 0, 'los héroes nuevos siempre nacen en la plaza, nunca dentro de un muro'); }
// criaturas fuera, jugadores dentro
{ const w3 = T.create(9), p = T.join(w3, 1, 'Zoe', C.newBuild('cazador', 'arco'), { x: T.CX + 330, y: T.CY }); p.inv = 999; p.hp = p.maxHp = 1e9; run(w3, 25, {}); p.x = T.CX; p.y = T.CY; run(w3, 15, {});
  ok(w3.s.F.filter(f => f.kind === 'e' && !f.lair && !f.boss && T.dist(f.x, f.y) < T.TOWN_R).length === 0, 'las criaturas siguen sin entrar al pueblo amurallado'); }
const hm = fs.readFileSync(__dirname + '/../public/tierras.html', 'utf8'); ok(['townCv', 'function roofs', 'TR.pushOut', 'insideB'].every(k => hm.includes(k)), 'la página dibuja el pueblo, los techos y aplica los muros al caminar');
console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
