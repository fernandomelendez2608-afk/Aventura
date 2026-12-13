// v1.96.2 — sala: cada ajuste solo se muestra en los modos donde sirve (con botón para ver todos)
const fs = require('fs'), S = require('../shared.js'); const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
ok(/id="lOptTog"/.test(h) && /data-wk=/.test(h) && /function applyOptFilter/.test(h), 'hay botón y filtro de ajustes por modo');
const m = h.match(/const OPT_ONLY = (\{.*?\});\nconst OPT_NOT = (\{.*?\});/s); ok(!!m, 'tablas de ajustes por modo');
const ONLY = eval('(' + m[1] + ')'), NOT = eval('(' + m[2] + ')');
ok(Object.keys(ONLY).concat(...Object.values(NOT)).every(k => S.WORLD_OPTS[k]), 'todos los ajustes citados existen');
ok(Object.values(ONLY).every(a => a.every(md => S.WORLD_OPTS.mode.o[md])) && Object.keys(NOT).every(md => S.WORLD_OPTS.mode.o[md]), 'todos los modos citados existen');
const shown = (k, md) => (!ONLY[k] || ONLY[k].includes(md)) && !((NOT[md] || []).includes(k));
ok(!shown('colEvery', 'civ') && shown('colEvery', 'coliseo') && !shown('breed', 'civ') && shown('mapSize', 'civ') && shown('mode', 'civ'), 'Civilización oculta crías/torneos y mantiene mapa y bioma');
ok(Object.keys(S.WORLD_OPTS).every(k => Object.keys(S.WORLD_OPTS.mode.o).every(md => k !== 'mode' || shown(k, md))), 'el selector de modo nunca se oculta');
if (bad) { console.log(bad + ' pruebas fallaron'); process.exit(1); } console.log('\nTodo bien');
