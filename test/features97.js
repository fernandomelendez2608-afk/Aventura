// v3.6.0 — Coliseo en el móvil: cámara con zoom que te sigue, auto-ataque, ajustes, HUD compacto
const fs = require('fs'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const h = fs.readFileSync(__dirname + '/../public/coliseo.html', 'utf8');
ok(/function camera\(\)/.test(h) && /camera\(\); \$\('bS'\)/.test(h), 'la cámara se recalcula en cada cuadro');
ok(/ada_co_set/.test(h) && /try \{ Object\.assign\(set, JSON\.parse/.test(h) && /try \{ localStorage\.setItem\('ada_co_set'/.test(h), 'los ajustes se guardan con try/catch');
ok(/data-s="zoom"/.test(h) && /data-s="auto"/.test(h) && /data-s="small"/.test(h) && /data-s="light"/.test(h), 'hay 4 ajustes: zoom, auto-ataque, botones y gráficos');
ok(/set\.auto && touch/.test(h) && /nfDist/.test(h), 'el auto-ataque usa la distancia al enemigo más cercano');
ok(/body\.sm \.btn/.test(h) && /set\.light \? 1/.test(h), 'botones pequeños y gráficos ligeros');
ok(/if \(set\.zoom > 0\)/.test(h) && /ctx\.lineTo\(-6, -6\)/.test(h), 'flechas hacia los enemigos fuera de pantalla');
ok(/TOPH = 50/.test(h) && !/const top = 62/.test(h), 'el HUD es más bajo (50 px)');
// la cámara no se sale de la arena: misma matemática que el cliente
const W = 320, H = 192, TOPH = 50;
function cam(vw, vhFull, zoom, cx, cy) { const vh = vhFull - TOPH, fit = Math.min(vw / W, vh / H), T = Math.max(1.5, fit * (vh > vw ? [1.2, 1.6, 2][zoom] : [1, 1.4, 1.8][zoom]));
  const ox = W * T <= vw ? (vw - W * T) / 2 : Math.max(vw - W * T, Math.min(0, vw / 2 - cx * T)), oy = H * T <= vh ? TOPH + (vh - H * T) / 2 : Math.max(TOPH + vh - H * T, Math.min(TOPH, TOPH + vh / 2 - cy * T)); return { T, ox, oy, vw, vh }; }
let allIn = true, grows = true; for (const [vw, vh] of [[390, 664], [844, 390], [360, 740], [1280, 720]]) for (const z of [0, 1, 2]) for (const [cx, cy] of [[14, 22], [306, 178], [160, 96], [14, 178]]) { const c = cam(vw, vh, z, cx, cy);
  if (c.ox > 0.001 && W * c.T > vw) allIn = false; if (c.ox + W * c.T < vw - 0.001 && W * c.T > vw) allIn = false; if (c.oy > TOPH + .001 && H * c.T > c.vh) allIn = false; if (c.oy + H * c.T < TOPH + c.vh - .001 && H * c.T > c.vh) allIn = false;
  if (z > 0 && cam(vw, vh, z, 160, 96).T <= cam(vw, vh, z - 1, 160, 96).T) grows = false; }
ok(allIn, 'la cámara nunca deja ver fuera del mapa en 4 pantallas y 3 zooms'); ok(grows, 'más zoom = más escala');
const portrait = cam(390, 664, 1, 160, 96); ok(portrait.T > 390 / W * 1.5, 'en vertical el zoom «Cerca» agranda la arena más de 1,5 veces (T=' + portrait.T.toFixed(2) + ')');
console.log(bad ? '\nFALLOS: ' + bad : '\nTodo bien'); process.exit(bad ? 1 : 0);
