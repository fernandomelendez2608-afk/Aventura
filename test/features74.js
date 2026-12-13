// v1.95.0 — Civilización: hospital y sanadores de bot que acompañan al grupo desde atrás
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const C = S.CIV, turn = g => { for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const all = () => Object.fromEntries(Object.keys(C.techs).map(t => [t, 1]));
ok(S.BUILDINGS.hospital.civ && C.techs.medicina.fx.bld.includes('hospital') && S.BUILD_ORDER.includes('hospital'), 'el hospital existe y lo desbloquea Medicina y hospitales');
const g = E.createGame('HO1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'granjero'); E.startGame(g); g.cfg.sim = true;
const me = g.cities.find(c => c.owner === 0), p = g.players[0]; me.st.m = { cuero: 99, hueso: 99, hierro: 99 };
let r = E.cmd(g, 0, { a: 'build', c: me.id, k: 'hospital' }); ok(r.err && /no has investigado/i.test(r.err), 'sin la tecnología no se construye: ' + (r.err || 'SIN ERROR'));
p.civ.t = all(); p.civ.fx = E.civCalc(p.civ.t);
r = E.cmd(g, 0, { a: 'build', c: me.id, k: 'hospital' }); ok(!r.err && me.b.hospital === 1, 'con la tecnología se construye: ' + (r.err || 'ok'));
const u = g.units.find(x => x.o === 0 && x.ck === 'garrote'), far = g.units.find(x => x.o === 0 && x.ck === 'garrote' && x !== u), mh = E.eff(g, u).maxHp;
g.units.filter(x => x.o === 1).forEach(x => { x.x = 0; x.y = 0; });
u.x = me.x; u.y = me.y; u.hp = 10; far.x = me.x + 6; far.y = me.y; far.hp = 10;
E.civTick(g); ok(u.hp === 10 + Math.round(mh * 0.15), 'el hospital nivel 1 cura 15% de la vida a quien está dentro (+' + (u.hp - 10) + ')');
ok(far.hp === 10, 'y no a quien está fuera de la ciudad');
me.built = 0; E.cmd(g, 0, { a: 'build', c: me.id, k: 'hospital' }); u.hp = 10; E.civTick(g); ok(me.b.hospital === 2 && u.hp === 10 + Math.round(mh * 0.30), 'el nivel 2 cura 30%');
// no existe en los otros modos
const k = E.createGame('HO2', 'Ana', 'tok'); E.addBot(k, ''); E.startGame(k); const kc = k.cities.find(c => c.owner === 0); kc.st.m = { cuero: 99, hueso: 99, hierro: 99, acero: 99 };
r = E.cmd(k, 0, { a: 'build', c: kc.id, k: 'hospital' }); ok(r.err && /Civilización/.test(r.err), 'en los otros modos no se puede construir: ' + (r.err || 'SIN ERROR'));
// el bot construye hospital
const h = E.createGame('HO3', 'Ana', 'tok'); h.cfg.mode = 'civ'; h.cfg.sim = true; E.addBot(h, 'defensor'); E.startGame(h);
const bp = h.players[1]; bp.civ.t = all(); bp.civ.fx = E.civCalc(bp.civ.t);
for (let t = 0; t < 60; t++) { for (const c of h.cities.filter(c => c.owner === 1)) c.st.m = { cuero: 999, hueso: 999, hierro: 999 }; turn(h); }
ok(h.cities.some(c => c.owner === 1 && c.b && c.b.hospital), 'los bots construyen hospitales');
// sanador de bot: acompaña al grupo, no pelea, se acerca al herido
const m = E.createGame('HO4', 'Ana', 'tok'); m.cfg.mode = 'civ'; m.cfg.sim = true; E.addBot(m, 'granjero'); E.startGame(m);
const b = m.players[1]; b.civ.t = all(); b.civ.fx = E.civCalc(b.civ.t);
const fighters = m.units.filter(x => x.o === 1 && x.ck === 'garrote'); const c1 = m.cities.find(c => c.owner === 1); c1.st.m = { cuero: 99, hueso: 99, hierro: 99 };
E.civRecruit && 0;
const sn = m.units.find(x => x.o === 1) && (() => { const q = E.cmd(m, 1, { a: 'recruit', c: c1.id, k: 'sanador' }); return m.units[m.units.length - 1]; })();
ok(sn && sn.ck === 'sanador', 'hay un sanador del bot');
m.units.filter(x => x.o === 0).forEach(x => { x.x = 0; x.y = 0; });
sn.x = c1.x + 2; sn.y = c1.y + 3; sn.mp = 99; sn.at = 5; const hurt = fighters[0]; hurt.x = c1.x - 3; hurt.y = c1.y + 3; hurt.hp = 8; fighters[1].x = c1.x - 3; fighters[1].y = c1.y + 4;
const ids0 = m.units.filter(x => x.o === 0).map(x => x.id), hpEnemy = m.units.filter(x => ids0.includes(x.id)).map(x => x.id + ':' + x.hp).join();
E.civBotStep ? 0 : 0;
for (let t = 0; t < 4; t++) turn(m);
ok(hurt.hp > 8, 'el sanador del bot cura al herido (' + hurt.hp + ')');
const now = m.units.filter(x => ids0.includes(x.id)).map(x => x.id + ':' + x.hp).join(); if (now !== hpEnemy) console.log(hpEnemy, '\n', now);
ok(now === hpEnemy, 'y no ataca a nadie');
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
