// v3.17.0: icono definitivo
const fs = require('fs'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const P = __dirname + '/../public/';
const dim = f => { const b = fs.readFileSync(P + f); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };
ok(dim('icon-192.png') === '192x192', 'icon-192 mide 192x192');
ok(dim('icon-512.png') === '512x512', 'icon-512 mide 512x512');
ok(dim('icon-maskable-512.png') === '512x512', 'icono adaptable 512x512');
ok(dim('apple-touch-icon.png') === '180x180', 'icono de iPhone 180x180');
const m = JSON.parse(fs.readFileSync(P + 'manifest.webmanifest', 'utf8'));
ok(m.name === 'Aventura de almas' && m.icons.some(i => i.purpose === 'maskable'), 'manifiesto con nombre e icono adaptable');
console.log(bad ? 'FALLÓ ' + bad : 'Todo bien'); process.exit(bad ? 1 : 0);
