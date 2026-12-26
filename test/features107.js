// v3.16.0: letra pixel art en todas las pantallas
const fs = require('fs'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
for (const f of ['index', 'duelo', 'coliseo', 'tierras']) {
  const h = fs.readFileSync(__dirname + '/../public/' + f + '.html', 'utf8');
  ok((h.match(/@font-face/g) || []).length === 3, f + ': 3 fuentes incrustadas');
  ok(/font-family:'ADA Pixel'/.test(h) && /body \*\{font-family:'ADA Pixel'/.test(h), f + ': letra pixel aplicada al texto');
  ok(/ADA Pixel Title/.test(h) && /font-variant-ligatures:none/.test(h), f + ': títulos pixel y sin ligaduras');
  ok(!/googleapis|gstatic/.test(h), f + ': sin fuentes externas (funciona sin conexión)');
  ok(/ADA_BUILD:3\.17\.0/.test(h), f + ': versión 3.17.0');
}
console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
