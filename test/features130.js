// v3.38.0: ciudades jugables del mapa y reclamación por asedio
'use strict';
const assert = require('assert'), T = require('../public/tierras.js'), C = require('../public/coliseo.js');
const TS = 16, bad = r => /^!/.test(r), run = (w, secs, inp) => { for (let i = 0; i < secs * 30; i++) T.step(w, inp || {}, 1 / 30); };
assert(T.TOWNS.length > 40 && T.TOWNS[0].id === 0 && T.TOWNS.filter(t => t.cap).length > 20, 'hay ciudades jugables: ' + T.TOWNS.length);
for (let i = 0; i < T.TOWNS.length; i++) { const a = T.TOWNS[i]; assert(a.x % 16 === 0 && a.y % 16 === 0 && !T.isWater(a.x, a.y), 'ciudad en tierra'); for (let j = i + 1; j < T.TOWNS.length; j++) assert(Math.hypot(a.x - T.TOWNS[j].x, a.y - T.TOWNS[j].y) >= 400, 'sin solaparse'); }
const cty = T.TOWNS.find(t => t.id > 0 && t.cap), sm = T.TOWNS.find(t => t.id > 0 && !t.cap);
assert(T.inTown(cty.x, cty.y) && T.inTown(cty.x + 200, cty.y) && !T.inTown(cty.x + 400, cty.y), 'zona segura de cada ciudad'); assert.strictEqual(T.zoneOf(cty.x, cty.y).id, 'pueblo');
// las murallas de cada ciudad sirven: el muro oeste es sólido, la calle del norte está libre
const wx = cty.tx0, wy = cty.ty0 + 5; assert(T.blockedAt(wx * TS + 8, wy * TS + 8, 4, {}), 'muro de la ciudad'); assert(!T.blockedAt(cty.x, cty.y + 60, 4, {}), 'plaza libre');
// no se construye dentro de una ciudad
const w = T.create(9, null), mk = (pid, name, key) => T.join(w, pid, name, C.newBuild('guardian', 'espada'), null, { key, mats: { madera: 99, piedra: 99, hierro: 50 } });
const a = mk(1, 'Ana', 'ka'), b = mk(2, 'Beto', 'kb'), c = mk(3, 'Cleo', 'kc');
a.x = cty.x + 150; a.y = cty.y; assert(bad(T.build(w, a, 'place', 'suelo', Math.floor((cty.x + 160) / TS), Math.floor(cty.y / TS))), 'sin obras en la ciudad');
// pozo en cada ciudad
assert(w.nodes.some(n => n.well && Math.abs(n.x - cty.x) < 10 && Math.abs(n.y - cty.y - 52) < 10), 'pozo en la ciudad');
// sin gremio / sin ser líder / pueblo inicial / lejos de la plaza
const at = (f, t) => { f.x = t.x + 20; f.y = t.y + 20; f.hp = f.maxHp = 1e9; }; a.b.gold = 5000; b.b.gold = 100;
at(a, cty); assert(bad(T.claimStart(w, a)), 'sin gremio'); T.gdCreate(w, a, 'Almas Libres', 'ALMA'); T.gdInvite(w, a, 'Beto'); T.gdAccept(w, b);
at(b, cty); assert(/líder/.test(T.claimStart(w, b))); at(a, T.TOWNS[0]); assert(/inicial/.test(T.claimStart(w, a)));
a.x = cty.x + 200; a.y = cty.y + 100; at(b, cty); assert(/plaza/.test(T.claimStart(w, a)));
at(a, cty); b.x = cty.x + 900; assert(/2 miembros/.test(T.claimStart(w, a)), 'hacen falta 2'); at(b, cty); a.b.gold = 100; assert(/cuesta/.test(T.claimStart(w, a))); a.b.gold = 5000;
// asedio
const g0 = a.b.gold; let r = T.claimStart(w, a); assert(!bad(r), r); assert.strictEqual(a.b.gold, g0 - T.SG_COST * 3, 'una capital cuesta ×3'); assert(bad(T.claimStart(w, a)), 'solo un asedio a la vez'); assert(w.sg[cty.id]);
const view = T.gdView(w, a); assert.strictEqual(view.town.id, cty.id); assert.strictEqual(view.town.sg, 1);
run(w, 2); const w1 = w.s.F.filter(e => e.siege === cty.id); assert(w1.length >= 6, 'primera oleada: ' + w1.length);
// los asediadores sí pueden hacer daño dentro de la ciudad (el pueblo es seguro para los jugadores salvo en asedio)
assert(!w.s.nohit(w1[0], a) , 'las criaturas del asedio hieren en la ciudad'); assert(w.s.nohit({ kind: 'e', x: cty.x, y: cty.y, team: 1 }, a), 'las demás no');
// las criaturas del asedio no son expulsadas del pueblo
run(w, 3); assert(w.s.F.filter(e => e.siege === cty.id && !e.dead).some(e => T.inTown(e.x, e.y) || Math.hypot(e.x - cty.x, e.y - cty.y) < 300), 'se quedan en la ciudad');
// vencer las oleadas: se matan todas las criaturas a cada paso
for (let i = 0; i < 160 * 30 && w.sg[cty.id]; i++) { for (const e of w.s.F) if (e.siege === cty.id && !e.dead) { e.hp = 0; e.dead = true; e.dtime = w.s.t; } a.x = cty.x + 20; a.y = cty.y + 20; b.x = cty.x + 30; b.y = cty.y; a.hp = b.hp = 1e9; T.step(w, {}, 1 / 30); }
assert(!w.sg[cty.id], 'asedio terminado'); assert(w.tc[cty.id] && w.tc[cty.id].gid === a.gid, 'la ciudad es del gremio'); assert(T.townOwner(w, cty.id).tag === 'ALMA'); assert(w.s.F.filter(e => e.siege === cty.id && !e.dead).length === 0);
assert(w.s.F.every(e => !e.siege || e.dead) );
const v2 = T.gdView(w, a); assert(v2.cities.includes(cty.name) && v2.town.mine === true); assert(bad(T.claimStart(w, a)), 'ya es tuya');
// guardado y recarga
const sv = JSON.parse(JSON.stringify(T.serialize(w))); assert(sv.tc.length === 1); const w2 = T.create(9, sv); assert(w2.tc[cty.id] && w2.tc[cty.id].gid === a.gid, 'dueño guardado');
// tributo: cada 5 min a los conectados
a.b.gold = 0; b.b.gold = 0; run(w, 305); assert(a.b.gold >= 120 && b.b.gold >= 120, 'tributo de capital (3 × 40): ' + a.b.gold); assert(w.news.some(n => /pagan/.test(n)));
// otro gremio la ataca: el asedio es más duro y un fracaso deja enfriamiento
w.sgCd = {}; c.b.gold = 5000; const d = mk(4, 'Dani', 'kd'); T.gdCreate(w, c, 'Lobos', 'LOBO'); T.gdInvite(w, c, 'Dani'); T.gdAccept(w, d); at(c, cty); at(d, cty); c.x += 5; r = T.claimStart(w, c); assert(!bad(r), r); assert.strictEqual(w.sg[cty.id].own, a.gid, 'contra el dueño actual');
run(w, 1); const n2 = w.s.F.filter(e => e.siege === cty.id).length; assert(n2 > w1.length, 'oleada reforzada: ' + n2 + ' > ' + w1.length);
c.x = d.x = cty.x + 2000; run(w, 40); assert(!w.sg[cty.id], 'sin atacantes presentes, falla'); assert(w.tc[cty.id].gid === a.gid, 'sigue siendo de ALMA'); assert(w.s.F.every(e => e.siege !== cty.id), 'se retiran las criaturas'); at(c, cty); at(d, cty); assert(/espera/.test(T.claimStart(w, c)), 'enfriamiento');
// abandono: sin visitas se libera
w.tc[cty.id].seen = Date.now() - 11 * 86400000; a.x = b.x = T.CX; a.y = b.y = T.CY; run(w, 6); assert(!w.tc[cty.id], 'ciudad abandonada'); assert(w.news.some(n => /sin dueño/.test(n)));
console.log('Todo bien: ciudades y asedios');
