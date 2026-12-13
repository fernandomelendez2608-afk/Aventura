// v1.91.0 — Civilización con hasta 41 jugadores (40 bots) y 40 personalidades de bot
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js'), B = require('../botchat.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const keys = Object.keys(S.PERS);
ok(keys.length === 40 && new Set(keys.map(k => S.PERS[k].n)).size === 40, '40 personalidades con nombre distinto');
ok(keys.every(k => { const p = S.PERS[k], b = p.b; return p.e && p.d && ['need', 'paz', 'ali', 'cityVal', 'uVal', 'nCity'].every(x => typeof b[x] === 'number') && Array.isArray(b.order) && b.order.length === 4; }), 'todas tienen emoji, descripción y parámetros completos');
ok(keys.every(k => { const s = B.line(k, 'start', () => 0.5, {}, 1), h = B.line(k, 'hola', () => 0.5, { n: 'Ana' }, 1), pz = B.line(k, 'paz_si', () => 0.5, { n: 'Ana' }, 1); return s && h && pz && !/undefined/.test(s + h + pz); }), 'todas saben saludar y hablar de paz en el chat');
ok(new Set(keys.slice(9).map(k => B.line(k, 'start', () => 0, {}, 1))).size === 31, 'las 31 nuevas tienen su propia frase de presentación');
// lobby con 41
const g = E.createGame('M41', 'Ana', 'tok'); g.cfg.mode = 'civ'; let n = 0; while (E.addBot(g, '')) n++;
ok(n === 40 && g.players.length === 41 && E.maxPlayers(g) === 41, 'en Civilización caben 41 jugadores (40 bots)');
ok(new Set(g.players.filter(p => p.bot).map(p => p.pers)).size === 40, 'los 40 bots tienen personalidades distintas');
ok(new Set(g.players.map(p => p.name)).size === 41 && g.players.every(p => /^(Ana|Bot [A-Za-z]+)$/.test(p.name)), 'nombres únicos y con nombre propio (sin «Bot 17»)');
ok(new Set(g.players.map(p => p.color)).size === 41 && g.players.every((p, i) => p.id === i), '41 colores distintos');
ok(!E.addBot(g, ''), 'el bot 42 no cabe');
const g2 = E.createGame('M10', 'Ana', 'tok'); let n2 = 0; while (E.addBot(g2, '')) n2++; ok(n2 === 9 && E.maxPlayers(g2) === 10, 'en los demás modos el máximo sigue siendo 10');
{ const h = E.createGame('TRIM', 'Ana', 'tok'); h.cfg.mode = 'civ'; while (E.addBot(h, '')); h.cfg.mode = 'clasico'; const q = E.trimPlayers(h); ok(q === 31 && h.players.length === 10 && h.players[0].name === 'Ana' && h.players.every((p, i) => p.id === i), 'al salir de Civilización se quitan los bots que sobran (' + q + ')'); }
// mapa y partida
const t0 = Date.now(); const err = E.startGame(g); ok(!err, 'la partida de 41 arranca (' + (Date.now() - t0) + ' ms)');
ok(g.map.w >= 100 && g.map.h === g.map.w && g.dungeons.length === 0, 'mapa grande y cuadrado, sin banda de mazmorras (' + g.map.w + '×' + g.map.h + ')');
const caps = g.cities.filter(c => c.cap); let mind = 1e9; for (const a of caps) for (const b of caps) if (a !== b) mind = Math.min(mind, S.cheb(a, b));
ok(caps.length === 41 && mind >= 6, '41 capitales repartidas por todo el mapa (distancia mínima ' + mind + ')');
{ // todas las capitales se alcanzan caminando
  const w = g.map.w, seen = new Uint8Array(w * g.map.h), q = [caps[0].y * w + caps[0].x]; seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) { const x = q[i] % w, y = (q[i] / w) | 0; for (const [dx, dy] of S.DIRS) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= g.map.h) continue; const k = Y * w + X; if (!seen[k] && S.TERR[g.map.t[k]].c < 99) { seen[k] = 1; q.push(k); } } }
  ok(caps.every(c => seen[c.y * w + c.x]), 'todas las capitales están conectadas por tierra');
}
ok(g.units.length === 41 * 5 && g.units.filter(u => u.bld).length === 41 && g.creatures.length === 0, 'cada civilización empieza con 4 unidades y un constructor, sin monstruos');
g.cfg.sim = true; const T = []; for (let t = 0; t < 25; t++) { for (const p of g.players) p.ready = true; const a = Date.now(); E.advanceTurn(g); T.push(Date.now() - a); }
const avg = T.reduce((x, y) => x + y) / T.length;
ok(avg < 3000 && Math.max(...T) < 6000, 'un turno con 40 bots tarda poco (media ' + Math.round(avg) + ' ms, máx ' + Math.max(...T) + ' ms)');
ok(g.players.filter(p => p.bot).every(p => Object.keys(p.civ.t).length >= 2) && g.units.length > 164, 'los 40 bots investigan y reclutan');
// investigación según personalidad
{ const mil = Object.keys(S.PERS).filter(k => S.PERS[k].b.rs === 'mil').length, eco = Object.keys(S.PERS).filter(k => S.PERS[k].b.rs === 'eco').length;
  ok(mil >= 5 && eco >= 5, 'hay personalidades militares (' + mil + ') y científicas (' + eco + ')');
  const h = E.createGame('RS', 'Ana', 'tok'); h.cfg.mode = 'civ'; E.addBot(h, 'berserker'); E.addBot(h, 'sabio'); E.startGame(h); for (let t = 0; t < 30; t++) { for (const p of h.players) p.ready = true; E.advanceTurn(h); }
  const [b1, b2] = [h.players[1], h.players[2]], f = p => E.civFxOf(h, p.id);
  ok(f(b1).wp + f(b1).ar >= f(b2).wp + f(b2).ar && Object.keys(b2.civ.t).some(id => S.CIV.techs[id].fx.sci), 'el berserker prioriza armas y armadura; el sabio, ciencia'); }
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
