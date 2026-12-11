// Regenera public/sprites.js a partir de la sección de sprites de public/index.html (de «const SPR = {};» hasta antes de «const SPR_TIER»).
const fs = require('fs'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const a = h.indexOf('const SPR = {};'), b = h.indexOf('const SPR_TIER');
if (a < 0 || b < a) { console.error('No encuentro la sección de sprites'); process.exit(1); }
const out = '/* Aventura de almas — sprites de 16×16 compartidos (v1.84). Copia de la sección de sprites de index.html para que el Duelo use los mismos dibujos.\n   Si cambias un sprite en index.html, regenera este archivo (tools/mksprites.js). */\nwindow.ADA_SPR = (function () {\n' + h.slice(a, b) + '\nreturn { SPR: SPR, SPR_PAL: SPR_PAL, CRE_LOOK: CRE_LOOK, creSpr: creSpr };\n})();\n';
fs.writeFileSync(path.join(__dirname, '../public/sprites.js'), out); console.log('public/sprites.js regenerado (' + out.length + ' bytes)');
