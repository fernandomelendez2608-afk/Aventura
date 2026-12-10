// v1.82.0 — Ciudadela: los bots reparten el 50 % de la experiencia con sus unidades más débiles cercanas (los humanos no)
require('./seed.js');
const E = require('../engine.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const g = E.createGame('XPS1', 'H', 't'); Object.assign(g.cfg, { mode: 'ciudadela', sim: true, idleTurns: 0 }); E.addBot(g, 'azar'); E.startGame(g); g.cw.next = 999999;
const mine = o => g.units.filter(u => u.o === o && !u.gr && !u.sm && !u.cart);
const b = mine(1), h = mine(0);
const A = b[0], B = b[1]; A.lv = 10; A.xp = 0; B.lv = 3; B.xp = 0; B.x = A.x + 1; B.y = A.y; const xb = B.xp, lb = B.lv;
E.gainXp(g, A, 20); ok(B.lv > lb || B.xp > xb, 'la unidad débil del bot cercana recibe experiencia (lv ' + B.lv + ' xp ' + B.xp + ')');
const C = b[2]; C.lv = 3; C.xp = 0; C.x = A.x + 9; C.y = A.y; E.gainXp(g, A, 20); ok(C.xp === 0 && C.lv === 3, 'la lejana no recibe');
const H1 = h[0], H2 = h[1]; H1.lv = 10; H2.lv = 3; H2.xp = 0; H2.x = H1.x + 1; H2.y = H1.y; E.gainXp(g, H1, 20); ok(H2.xp === 0 && H2.lv === 3, 'las unidades humanas no reparten');
process.exit(bad ? 1 : 0);
