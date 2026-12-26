// v3.14.0 — Tierras Rotas: HUD en pixel art y botón de construir (había un id repetido)
require('./seed.js');
const fs = require('fs');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const hm = fs.readFileSync(__dirname + '/../public/tierras.html', 'utf8'), body = hm.slice(hm.indexOf('<body'), hm.indexOf('<script'));
const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), dup = ids.filter((x, i) => ids.indexOf(x) !== i);
ok(dup.length === 0, 'ningún id de la página está repetido' + (dup.length ? ': ' + dup.join(', ') : ''));
ok(/id="bBd"/.test(body) && /\$\('bBd'\)\.onclick/.test(hm) && !/\$\('bB'\)/.test(hm), 'el botón 🔨 es el único con su id y la guardia conserva el suyo (bB)');
ok(['id="hHp"', 'id="hHpT"', 'id="hSt"', 'id="hXp"', 'id="hHg"', 'id="hTh"', 'id="hChips"', 'id="hQc"', 'id="mmw"', 'id="side"'].every(k => body.includes(k)), 'la HUD tiene vida con número, estamina, experiencia, hambre, sed, estados, misión, minimapa y columna de botones');
ok(['id="bP"', 'id="bBd"', 'id="bC"', 'id="bS"'].every(k => /id="side"[\s\S]*<\/div>\s*<div class="btn t" id="bA"/.test(body) && body.slice(body.indexOf('id="side"'), body.indexOf('id="bA"')).includes(k)), 'mochila, construir, chat y ajustes están juntos en una columna');
ok(/function minimap/.test(hm) && /mmBig/.test(hm) && /atan2\(dy, dx\)/.test(hm), 'el minimapa se centra en ti, se agranda al tocarlo y señala hacia el pueblo');
ok(/\.px\{/.test(hm) && /clip-path:polygon/.test(hm) && /classList\.toggle\('low'/.test(hm), 'marcos de madera pixelados y barras que parpadean cuando estás en peligro');
ok(/body\.building \.btn\.t\{display:none/.test(hm), 'al construir se ocultan los botones de combate para no estorbar');
console.log(bad ? '\n' + bad + ' fallos' : '\nTodo bien'); process.exit(bad ? 1 : 0);
