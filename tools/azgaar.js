// Importador de mapas de Azgaar's Fantasy Map Generator (JSON completo) → world/<nombre>.json (v2.3.0)
// Uso: node tools/azgaar.js mapa.json world/kersazamin.json [ancho_en_casillas=800]
'use strict';
const fs = require('fs');
const [, , inp, out, wArg] = process.argv;
if (!inp || !out) { console.log('Uso: node tools/azgaar.js mapa.json world/nombre.json [ancho=800]'); process.exit(1); }
const d = JSON.parse(fs.readFileSync(inp, 'utf8')), P = d.pack;
const MW = d.info.width, MH = d.info.height, W = Math.max(200, Math.min(1200, +wArg || 800)), K = MW / W, H = Math.ceil(MH / K);
const cells = P.cells;
const rleEnc = str => { const o = []; for (let i = 0; i < str.length;) { const c = str.charAt(i); let j = i + 1; while (j < str.length && str.charAt(j) === c) j++; o.push(c + (j - i)); i = j; } return o.join(''); };
// índice espacial de celdas por su punto
const GS = 12, gx = Math.ceil(MW / GS), gy = Math.ceil(MH / GS), grid = Array.from({ length: gx * gy }, () => []);
for (const c of cells) grid[Math.min(gy - 1, Math.max(0, (c.p[1] / GS) | 0)) * gx + Math.min(gx - 1, Math.max(0, (c.p[0] / GS) | 0))].push(c);
const nearest = (x, y) => {
  const cx = Math.min(gx - 1, Math.max(0, (x / GS) | 0)), cy = Math.min(gy - 1, Math.max(0, (y / GS) | 0));
  for (let r = 1; r < 8; r++) {
    let best = null, bd = 1e18;
    for (let j = Math.max(0, cy - r); j <= Math.min(gy - 1, cy + r); j++) for (let i = Math.max(0, cx - r); i <= Math.min(gx - 1, cx + r); i++) for (const c of grid[j * gx + i]) { const dd = (c.p[0] - x) ** 2 + (c.p[1] - y) ** 2; if (dd < bd) { bd = dd; best = c; } }
    if (best && bd <= ((r - 1) * GS) ** 2 + 1e9 * 0 && r >= 2) return best; if (best && r >= 3) return best;
  }
  return cells[0];
};
// ruido de valor determinista para repartir bosques dentro de un bioma
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = t => t * t * (3 - 2 * t); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), e = hash(xi + 1, yi + 1); return (a + (b - a) * s(fx)) * (1 - s(fy)) + (c + (e - c) * s(fx)) * s(fy); };
const terrOf = (c, x, y) => {
  if (c.h < 20) return 'w';
  if (c.h >= 65) return 'm';
  const b = c.biome, n = vnoise(x / 5, y / 5) * 0.7 + vnoise(x / 2.2, y / 2.2) * 0.3;
  if (c.h >= 45) return 'h';
  if (b === 1 || b === 2) return 'd';
  if (b === 11) return 'h';
  if (b === 8 || b === 7) return n > 0.42 ? 'f' : 'g';
  if (b === 5 || b === 9) return n > 0.5 ? 'f' : 'g';
  if (b === 6) return n > 0.58 ? 'f' : 'g';
  return 'g';
};
const t = new Array(W * H), st = new Array(W * H), pv = new Array(W * H), cellAt = new Int32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const c = nearest((x + 0.5) * K, (y + 0.5) * K), k = y * W + x;
  t[k] = terrOf(c, x, y); st[k] = c.h < 20 ? '-' : String.fromCharCode(65 + (c.state || 0)); cellAt[k] = c.i; pv[k] = c.h < 20 || !c.province ? '.' : String.fromCharCode(0x100 + c.province);
}
const tile = (mx, my) => [Math.max(1, Math.min(W - 2, Math.round(mx / K - 0.5))), Math.max(1, Math.min(H - 2, Math.round(my / K - 0.5)))];
const land = (x, y) => 'gfhd'.includes(t[y * W + x]);
// ciudades: si la casilla es agua (puertos), busca la tierra más cercana
const burgs = [];
for (const b of P.burgs) {
  if (!b || !b.i || b.removed) continue;
  let [x, y] = tile(b.x, b.y);
  if (!land(x, y)) { let f = null; for (let r = 1; r <= 5 && !f; r++) for (let dy = -r; dy <= r && !f; dy++) for (let dx = -r; dx <= r && !f; dx++) { const X = x + dx, Y = y + dy; if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && land(X, Y)) f = [X, Y]; } if (!f) continue; [x, y] = f; }
  burgs.push({ i: b.i, n: b.name, x, y, s: b.state || 0, p: Math.round((b.population || 0) * 10) / 10, c: b.capital ? 1 : 0, po: b.port ? 1 : 0, w: b.walls ? 1 : 0, ci: b.citadel ? 1 : 0, tp: b.temple ? 1 : 0, cu: b.culture || 0 });
}
const bi = Object.fromEntries(burgs.map(b => [b.i, b]));
const states = P.states.filter(s => s && s.i && !s.removed).map(s => ({ i: s.i, n: s.name, full: s.fullName, form: s.form, type: s.type, color: s.color, cap: s.capital, cu: s.culture, neigh: s.neighbors || [], dip: s.diplomacy || [], pop: Math.round((s.urban || 0) + (s.rural || 0)), burgs: s.burgs || 0 }));
const provinces = P.provinces.filter(p => p && p.i && !p.removed).map(p => ({ i: p.i, s: p.state, n: p.name, full: p.fullName, b: p.burg || 0, color: p.color }));
const markers = P.markers.map(m => { const [x, y] = tile(m.x, m.y); return { t: m.type, n: m.name || '', x, y, note: (m.note || '').slice(0, 160) }; }).filter(m => land(m.x, m.y));
const routes = P.routes.filter(r => r.group === 'roads' || r.group === 'trails').map(r => ({ g: r.group === 'roads' ? 1 : 0, pts: r.points.map(p => tile(p[0], p[1])) }));
const cultures = P.cultures.filter(c => c && c.i).map(c => ({ i: c.i, n: c.name, base: c.base }));
const stLayer = st.join('');
const res = { name: d.info.mapName, seed: d.info.seed, w: W, h: H, scale: K, km: (d.settings.distanceScale || 3) * K, t: rleEnc(t.join('')), st: rleEnc(stLayer), pv: rleEnc(pv.join('')), states, provinces, burgs, markers, routes, cultures };
fs.writeFileSync(out, JSON.stringify(res));
const cnt = {}; for (const ch of t) cnt[ch] = (cnt[ch] || 0) + 1;
console.log(`${d.info.mapName}: ${W}×${H} casillas (1 casilla ≈ ${(K * (d.settings.distanceScale || 3)).toFixed(1)} ${d.settings.distanceUnit}), ${burgs.length} ciudades, ${states.length} reinos, ${provinces.length} provincias, ${markers.length} marcadores, ${routes.length} rutas`);
console.log('terreno', cnt, 'archivo', Math.round(fs.statSync(out).size / 1024) + ' KB');
