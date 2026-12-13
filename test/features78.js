// v1.97.0 — Civilización: 41 civilizaciones fijas con bonificaciones; el jugador elige a cuál reemplaza
require('./seed.js');
const E = require('../engine.js'), S = require('../shared.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const N = S.NATIONS;
ok(N.length === 41 && new Set(N.map(x => x.id)).size === 41 && new Set(N.map(x => x.n)).size === 41, '41 civilizaciones distintas');
ok(N.every(x => Object.keys(x.fx).length >= 1 && x.txt.length === 2 && x.e && x.n), 'todas tienen bonificaciones y descripción');
ok(new Set(N.map(x => Object.entries(x.fx).sort().join())).size >= 38, 'las bonificaciones son casi todas diferentes (' + new Set(N.map(x => Object.entries(x.fx).sort().join())).size + ' combinaciones)');
ok(N.every(x => Object.keys(x.fx).every(k => S.NATIONS && typeof x.fx[k] === 'number' && E.civCalc({}, {}, x.id)[k] === x.fx[k])), 'civCalc aplica cada bonificación');
ok(E.civCalc({}, {}, 'mongoles').mv === 1 && E.civCalc({}, {}, 'romanos').rc === 0.12 && E.civCalc({}, {}, null).mv === 0, 'ejemplos: mongoles +1 mov, romanos −12% reclutar, sin civilización nada');
const g = E.createGame('NAT1', 'Ana', 'tok'); g.cfg.mode = 'civ'; E.addBot(g, 'sabio'); E.addBot(g, 'berserker'); E.addBot(g, 'granjero');
ok(E.civSetNation(g, 0, 'vikingos') === null && g.players[0].nat === 'vikingos', 'el anfitrión elige a los vikingos');
ok(typeof E.civSetNation(g, 0, 'inventada') === 'string', 'civilización desconocida rechazada');
ok(E.snapshot(g, 0).players[0].nat === 'vikingos', 'el cliente ve la elección en la sala');
E.startGame(g); g.cfg.sim = true;
ok(g.players[0].nat === 'vikingos' && g.players[0].name === 'Ana', 'el humano conserva su civilización y su nombre');
const bots = g.players.filter(p => p.bot);
ok(bots.every(p => p.nat && p.nat !== 'vikingos') && new Set(g.players.map(p => p.nat)).size === 4, 'los bots reciben civilizaciones libres y distintas');
ok(bots.every(p => p.name.includes(S.natOf(p.nat).n)), 'los bots se llaman como su civilización (' + bots.map(p => p.name).join(', ') + ')');
const fx = E.civFxOf(g, 0); ok(fx.dm === 0.10 && fx.hp === 0.06, 'los vikingos tienen +10% daño y +6% vida (' + fx.dm + ', ' + fx.hp + ')');
const sn = E.snapshot(g, 0); ok(sn.cv.nat === 'vikingos', 'la hoja de investigación sabe tu civilización');
// el bono sobrevive a investigar y a subir cultura
const civ = g.players[0].civ; civ.t = { herramientas: 1 }; civ.cp = 40; g.cfg.sim = true;
E.cmd(g, 0, { a: 'cultura', k: 'marcial' }); ok(Math.abs(E.civFxOf(g, 0).dm - 0.14) < 1e-9, 'la cultura Marcial se suma al bono de civilización (' + E.civFxOf(g, 0).dm + ')');
const g2 = E.deserialize(E.serialize(g)); ok(g2.players[0].nat === 'vikingos' && g2.players[0].civ.nat === 'vikingos', 'se guarda y se recarga');
// un jugador no puede quitarle la civilización a otro
const h = E.createGame('NAT2', 'Ana', 'a'); h.cfg.mode = 'civ'; const p2 = E.addPlayer(h, 'Beto', false, 'b');
E.civSetNation(h, 0, 'romanos'); ok(typeof E.civSetNation(h, p2.id, 'romanos') === 'string', 'dos humanos no pueden tener la misma');
E.civSetNation(h, 0, ''); ok(h.players[0].nat === null && E.civSetNation(h, p2.id, 'romanos') === null, 'al soltarla, otro puede tomarla');
E.addBot(h, 'sabio'); E.startGame(h); ok(h.players.every(p => p.nat) && new Set(h.players.map(p => p.nat)).size === 3, 'sin elegir, los humanos reciben una al azar y sin repetir');
ok(typeof E.civSetNation(h, 0, 'persas') === 'string', 'no se puede cambiar ya empezada la partida');
// el relevo de un bot hereda su civilización
const r = E.replaceableSlots(h)[0]; ok(r && S.natOf(r.nat), 'al relevar a un bot se ve su civilización');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
