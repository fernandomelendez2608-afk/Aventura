// v1.91.0 — Civilización: cultura, territorio de las ciudades y puntos de interés con recursos
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const turn = g => { if (g.players[0] && !g.players[0].bot) { g.players[0].auto = false; g.players[0].idle = 0; } for (const p of g.players) p.ready = true; E.advanceTurn(g); };
const g = E.createGame('TR1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'granjero'); E.addBot(g, 'sabio'); E.startGame(g); g.cfg.sim = true;
const caps = g.cities.filter(c => c.cap);
ok(g.pois.length >= 8 && g.pois.every(q => S.CIV.res[q.r]), 'hay puntos de interés repartidos (' + g.pois.length + ')');
ok(caps.every(c => g.pois.filter(q => q.r === 'cuero' && S.cheb(q, c) >= 4 && S.cheb(q, c) <= 6).length >= 1 && g.pois.some(q => q.r === 'hueso' && S.cheb(q, c) <= 6)), 'cada capital tiene cerca cacería y osario');
ok(g.pois.every(q => !g.cities.some(c => S.cheb(c, q) < 3) && 'gfh'.includes(g.map.t.charAt(q.y * g.map.w + q.x))), 'ninguno cae dentro de una ciudad ni en agua');
ok(g.pois.every(q => q.o === null), 'al empezar nadie controla ninguno');
const me = g.cities.find(c => c.owner === 0), snap0 = E.snapshot(g, 0);
ok(snap0.cities.find(c => c.id === me.id).rad === 2 && snap0.cities.find(c => c.id === me.id).cul === 0, 'el territorio inicial es de radio 2');
// cultura: crece con técnicos y unidades cercanas
for (let t = 0; t < 5; t++) turn(g);
const c5 = me.cul; ok(c5 > 5, 'la cultura sube cada turno (' + c5.toFixed(1) + ' en 5 turnos)');
const civ = g.players[0].civ; civ.t = { fuego: 1, pieles: 1, lanza: 1, honda: 1 }; const a = me.cul; turn(g); const d1 = me.cul - a;
civ.t = {}; const b = me.cul; turn(g); const d0 = me.cul - b;
ok(d1 > d0 + 1.5, 'más tecnologías investigadas → más cultura por turno (' + d1.toFixed(2) + ' vs ' + d0.toFixed(2) + ')');
// radio por umbrales
me.cul = 24; ok(E.snapshot(g, 0).cities.find(c => c.id === me.id).rad === 2, 'con 24 de cultura sigue el radio 2');
me.cul = 26; ok(E.snapshot(g, 0).cities.find(c => c.id === me.id).rad === 3, 'con 26 pasa al radio 3');
me.cul = 400; ok(E.snapshot(g, 0).cities.find(c => c.id === me.id).rad === 6, 'el radio máximo es 6');
// un recurso dentro del territorio produce; fuera no
const q = g.pois.find(x => x.r === 'cuero'); q.x = me.x + 4; q.y = me.y; q.o = null; q.imp = 1; g.map.t = g.map.t.substring(0, q.y * g.map.w + q.x) + 'g' + g.map.t.substring(q.y * g.map.w + q.x + 1);
me.cul = 0; me.st.m.cuero = 0; g._trk = null; turn(g);
ok(q.o === null && (me.st.m.cuero || 0) < 8, 'fuera del territorio no produce y no tiene dueño');
me.cul = 80; const c0 = me.st.m.cuero || 0; g._trk = null; turn(g);
ok(q.o === 0 && (me.st.m.cuero || 0) >= c0 + 2, 'al entrar en tu territorio es tuyo y produce cuero (+' + ((me.st.m.cuero || 0) - c0) + ')');
ok(g.events.some(e => e.to && e.to.includes(0) && /Tu territorio alcanza: .*Cacer/.test(e.text)), 'se avisa al jugador');
ok(E.snapshot(g, 0).pois.find(x => x.id === q.id).ok === 1, 'el cliente sabe que lo aprovechas');
// recurso con tecnología: la mina no produce sin Metalurgia
g.cfg.idleTurns = 0; g.players[0].auto = false; g.players[0].bot = false; for (const c of g.cities) c.pop = 8; // sin bot que gaste ni ciudades que crezcan
const m = g.pois.find(x => x.r === 'hierro') || g.pois.find(x => x.r !== 'cuero' && x.r !== 'hueso'); m.r = 'hierro'; m.x = me.x; m.y = me.y + 4; m.o = null; m.imp = 1; g.map.t = g.map.t.substring(0, m.y * g.map.w + m.x) + 'g' + g.map.t.substring(m.y * g.map.w + m.x + 1);
const fe = () => g.cities.filter(c => c.owner === 0).reduce((a, c) => a + (c.st.m.hierro || 0), 0), fz = () => { for (const c of g.cities) c.st.m.hierro = 0; };
me.cul = 80; civ.t = {}; fz(); g._trk = null; turn(g); const h0 = fe();
ok(m.o === 0 && h0 < 3, 'la mina de hierro es tuya pero no rinde sin Metalurgia del bronce (' + h0 + ')');
civ.t = { bronce: 1 }; fz(); turn(g); ok(fe() >= 2, 'con Metalurgia del bronce produce hierro (' + fe() + ')');
// ruinas dan investigación
const r = g.pois[0]; r.r = 'ruinas'; r.x = me.x + 3; r.y = me.y + 3; r.o = null; r.imp = 1; g.map.t = g.map.t.substring(0, r.y * g.map.w + r.x) + 'g' + g.map.t.substring(r.y * g.map.w + r.x + 1);
civ.t = { escritura: 1 }; civ.cur = null; me.cul = 80; g._trk = null; turn(g); // primer turno: reclama
g.players[0].auto = false; g.players[0].bot = false; civ.cl = {}; civ.cp = 0; civ.fx = E.civCalc(civ.t, civ.cl); civ.rp = 0; const sc = E.snapshot(g, 0).cv.sci; turn(g);
ok(r.o === 0 && Math.abs(civ.rp - (sc + 4)) < 0.6, 'las ruinas dan +4 de investigación por turno (' + Math.round(civ.rp) + ' = ' + sc + ' + 4)');
// territorio disputado: gana la ciudad más cercana, y a igual distancia la de más cultura
const other = g.cities.find(c => c.owner === 1); other.x = me.x + 10; other.y = me.y; other.cul = 500; me.cul = 400;
const A = g.pois[1], B = g.pois[2]; for (const [q, dx] of [[A, 3], [B, 5]]) { q.r = 'cuero'; q.x = me.x + dx; q.y = me.y; q.o = null; g.map.t = g.map.t.substring(0, q.y * g.map.w + q.x) + 'g' + g.map.t.substring(q.y * g.map.w + q.x + 1); }
g._trk = null; turn(g);
ok(A.o === 0 && B.o === 1, 'territorio disputado: lo cercano es tuyo y el empate lo gana la ciudad con más cultura (' + A.o + ',' + B.o + ')');
// serialización y bots
const g2 = E.deserialize(E.serialize(g)); ok(g2.pois.length === g.pois.length && g2.cities.find(c => c.id === me.id).cul === me.cul, 'se guarda y se recupera');
// partida larga con bots: reclaman recursos y las ciudades crecen
const h = E.createGame('TR2', 'Ana', 'tok'); h.cfg.mode = 'civ'; h.cfg.sim = true; for (let i = 0; i < 3; i++) E.addBot(h, ''); E.startGame(h); for (let t = 0; t < 70; t++) turn(h);
ok(h.pois.some(q => q.o !== null && q.o !== 0) && Math.max(...h.cities.map(c => c.cul || 0)) > 75, 'en una partida larga los bots reclaman recursos y sus ciudades se expanden (' + h.pois.filter(q => q.o !== null).length + '/' + h.pois.length + ' ocupados)');
console.log(bad ? '\n' + bad + ' pruebas fallaron' : '\nTodo bien'); process.exit(bad ? 1 : 0);
