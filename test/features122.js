// v3.30.0: gremios de Tierras Rotas
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js');
const w = T.create(5, null), mk = (pid, name, key) => { const f = T.join(w, pid, name, C.newBuild('guardian', 'espada'), null, { key }); f.x = T.CX; f.y = T.CY; T.gdSync(w, f); return f; };
const a = mk(1, 'Ana', 'ka'), b = mk(2, 'Beto', 'kb'), c = mk(3, 'Cleo', 'kc');
const bad = r => /^!/.test(r);
assert(bad(T.gdCreate(w, a, 'Alma', 'AL')), 'sin oro'); a.b.gold = 600;
assert(bad(T.gdCreate(w, a, 'Al', 'AL')), 'nombre corto'); assert(bad(T.gdCreate(w, a, 'Almas', 'A')), 'etiqueta corta');
let r = T.gdCreate(w, a, 'Almas Libres', 'alma'); assert(!bad(r), r); assert.strictEqual(a.b.gold, 100); assert.strictEqual(a.gtag, 'ALMA'); assert(a.gid > 0);
assert(bad(T.gdCreate(w, b, 'almas libres', 'XX')) && bad(T.gdCreate(w, b, 'Otro', 'ALMA')), 'nombre y etiqueta únicos');
// invitar y aceptar
assert(bad(T.gdInvite(w, b, 'Cleo')), 'solo el líder'); assert(bad(T.gdInvite(w, a, 'Nadie'))); r = T.gdInvite(w, a, 'beto'); assert(!bad(r), r); assert(w.gdMsg.length === 1);
assert(T.gdView(w, b).inv.tag === 'ALMA'); r = T.gdAccept(w, b); assert(!bad(r), r); assert.strictEqual(b.gid, a.gid); assert(bad(T.gdAccept(w, b)));
// sin fuego amigo (aun en la Desolación) y bono de experiencia
const SP = require('./_spot.js')(T.R2 + 300); a.x = b.x = SP.x; a.y = b.y = SP.y; c.x = a.x; c.y = a.y;
assert(w.s.nohit(a, b), 'compañeros no se golpean'); assert(!w.s.nohit(a, c), 'otros sí en PvP');
const E = () => { const e = C._i.mkEnemy(w.s, 'lobo', 3, a.x + 5, a.y, false, false); e.xpv = 100; w.s.F.push(e); e.dead = true; e.dtime = w.s.t; return e; };
a.b.gold = 0; w.s.onKill(w.s, E(), a); const g1 = a.b.gold; a.b.gold = 0; b.x = a.x + 3000 > T.WW ? 10 : a.x + 3000; b.y = 10; w.s.onKill(w.s, E(), a); const g2 = a.b.gold; assert(g1 > g2, 'con compañero cerca gana más ' + g1 + ' vs ' + g2);
// expulsar, salir y traspaso de liderazgo
assert(bad(T.gdKick(w, b, 'Ana'))); r = T.gdKick(w, a, 'Beto'); assert(!bad(r), r); assert.strictEqual(b.gid, 0);
T.gdInvite(w, a, 'Beto'); T.gdAccept(w, b); r = T.gdLeave(w, a); assert(!bad(r)); assert(T.gdView(w, b).me.lead === 1, 'el líder pasó a Beto');
T.gdLeave(w, b); assert.strictEqual(T.gdView(w, c).top.length, 0, 'el gremio vacío se disuelve');
// límite de 8 y guardado
b.b.gold = 600; T.gdCreate(w, b, 'Los Ocho', 'OCHO'); const gs = []; for (let i = 0; i < 7; i++) { const f = mk(10 + i, 'P' + i, 'kp' + i); T.gdInvite(w, b, 'P' + i); assert(!bad(T.gdAccept(w, f))); gs.push(f); }
assert(bad(T.gdInvite(w, b, 'Cleo')) && /lleno/.test(T.gdInvite(w, b, 'Cleo')), 'máx. 8');
const w2 = T.create(5, JSON.parse(JSON.stringify(T.serialize(w)))); const x = T.join(w2, 99, 'Beto', C.newBuild('guardian', 'espada'), null, { key: 'kb' }); T.gdSync(w2, x); assert.strictEqual(x.gtag, 'OCHO'); assert.strictEqual(T.gdView(w2, x).me.mem.length, 8);
console.log('Todo bien');
