// v1.86.0 — el personaje del Duelo es tu protagonista (aspecto guardado por el juego y leído por el Duelo)
const fs = require('fs');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const idx = fs.readFileSync(__dirname + '/../public/index.html', 'utf8'), du = fs.readFileSync(__dirname + '/../public/duelo.html', 'utf8');
ok(/function saveHeroLook/.test(idx) && /localStorage\.setItem\('ada-hero-look'/.test(idx) && /saveHeroLook\(\)/.test(idx.split('function onState')[1] || ''), 'el juego guarda el retrato del protagonista al recibir el estado');
ok(/ptCache\.set\(key \+ '\|raw'/.test(idx), 'ptDraw deja el retrato 32×48 sin ampliar para reutilizarlo');
ok(/ada-hero-look/.test(du) && /function heroDraw/.test(du) && /heroDraw\(p,/.test(du), 'el Duelo lee el retrato y lo dibuja como personaje');
ok(/sprite\(\['unit', 'w_espada'\]/.test(du), 'sin protagonista guardado conserva el soldado de siempre');
ok(/data:image\/png/.test(du), 'el Duelo solo acepta una imagen PNG guardada (no pinta cualquier cosa)');
// la jugabilidad no cambia: el aspecto es solo cosmético
const D = require('../public/duelo.js'), a = D.create(5), b = D.create(5);
ok(a.pl.hp === b.pl.hp && !('look' in a.pl), 'el aspecto no cambia las estadísticas');
process.exit(bad ? 1 : 0);
