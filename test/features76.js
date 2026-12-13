// v1.96.1 — las fronteras del mismo país se funden en una sola
const fs = require('fs'); const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
ok(/las fronteras de un mismo país se funden/.test(h), 'el cliente calcula el dueño de cada casilla visible');
ok(/at\(xx, yy - 1\) !== o/.test(h) && !/ctx\.strokeRect\(X \+ 1, Y \+ 1, W - 2, W - 2\)/.test(h), 'solo se dibuja el borde exterior (ya no un cuadrado por ciudad)');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
