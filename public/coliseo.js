/* ADA_BUILD:3.39.1 */
/* Aventura de almas — Coliseo en vivo (v3.39.1).
   Motor de combate en tiempo real basado en «Hierro y Arena» (ataque con arco, esquiva con invulnerabilidad, guardia con parada,
   aguante, golpes por la espalda y a enemigos expuestos, tajo/perforante/contundente) con los datos de Aventura de almas:
   armas, equipo, clases, habilidades, niveles y criaturas.
   Lógica pura (sin DOM): la corre el servidor (coliseo-rooms.js), y también la usa el navegador para los datos y en Node para las pruebas.
   Unidades: píxeles de una arena de 320×192; tiempo en segundos. Modos: 'coop' (oleadas contra criaturas) y 'ffa' (todos contra todos). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../shared.js')); else root.Coliseo = factory(root.SH);
})(typeof self !== 'undefined' ? self : this, function (SH) {
  'use strict';
  const W = 320, H = 192, AR0 = { x0: 14, y0: 22, x1: 306, y1: 178 };
  const AR = AR0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = L => Math.pow(1 + L / 5, 1.15);                       // escala de poder por nivel (como Hierro y Arena)
  const xpNext = L => Math.floor(20 + 4 * Math.pow(L, 1.3));
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const turnTo = (a, b, m) => { const d = angDiff(a, b); return Math.abs(d) <= m ? b : a + Math.sign(d) * m; };
  const r1 = v => Math.round(v * 10) / 10;

  // ---------- datos: armas de Aventura de almas traducidas a combate en vivo ----------
  const TYPES = { tajo: 'Tajo', perf: 'Perforante', cont: 'Contundente', fuego: 'Mágico' };
  const WP = { // t: tipo de daño · dmg · cd (s entre golpes) · reach/arc (cuerpo a cuerpo) · st: aguante · rng: velocidad del proyectil (a distancia)
    daga:         { t: 'perf', dmg: 7,  cd: .30, reach: 16, arc: 70,  st: 6, cert: .25 },
    espada:       { t: 'tajo', dmg: 11, cd: .48, reach: 23, arc: 115, st: 11 },
    hacha:        { t: 'tajo', dmg: 13, cd: .60, reach: 22, arc: 130, st: 14 },
    katana:       { t: 'tajo', dmg: 10, cd: .40, reach: 24, arc: 100, st: 9, cert: .2 },
    hachabatalla: { t: 'tajo', dmg: 22, cd: .95, reach: 26, arc: 150, st: 24, two: 1, cert: .15 },
    lanza:        { t: 'perf', dmg: 10, cd: .62, reach: 36, arc: 40,  st: 13, two: 1 },
    estoque:      { t: 'perf', dmg: 9,  cd: .32, reach: 27, arc: 45,  st: 8 },
    maza:         { t: 'cont', dmg: 17, cd: .85, reach: 21, arc: 100, st: 20 },
    latigo:       { t: 'tajo', dmg: 8,  cd: .50, reach: 38, arc: 35,  st: 9 },
    guadana:      { t: 'tajo', dmg: 20, cd: 1.0, reach: 28, arc: 160, st: 26, two: 1 },
    arco:         { t: 'perf', dmg: 10, cd: .75, rng: 170, st: 9,  two: 1 },
    arcolargo:    { t: 'perf', dmg: 14, cd: 1.0, rng: 230, st: 12, two: 1 },
    ballesta:     { t: 'perf', dmg: 18, cd: 1.3, rng: 260, st: 14, two: 1, cert: .15 },
    varita:       { t: 'fuego', dmg: 8, cd: .55, rng: 140, st: 8, mag: 1, cert: .2 },
    baston:       { t: 'fuego', dmg: 12, cd: .85, rng: 130, st: 12, two: 1, mag: 1, cert: .2 },
    orbe:         { t: 'fuego', dmg: 9, cd: .65, rng: 150, st: 9, mag: 1, cert: .15 },
    calavera:     { t: 'fuego', dmg: 9, cd: .65, rng: 150, st: 9, mag: 1, cert: .2 },
    silbato:      { t: 'perf', dmg: 4, cd: .35, rng: 120, st: 5 },
    cimitarra:    { t: 'tajo', dmg: 10, cd: .42, reach: 24, arc: 120, st: 10, exe: .2 },
    garras:       { t: 'tajo', dmg: 5,  cd: .22, reach: 14, arc: 70,  st: 4 },
    pico:         { t: 'perf', dmg: 16, cd: .80, reach: 27, arc: 60,  st: 18, two: 1, cert: .3 },
    mangual:      { t: 'cont', dmg: 14, cd: .70, reach: 25, arc: 110, st: 16 },
    shuriken:     { t: 'perf', dmg: 5,  cd: .30, rng: 130, st: 4 },
  };
  const WEAPON_KINDS = Object.keys(WP);
  const GEAR = { // defensa base de cada pieza (de Aventura de almas)
    casco: 2, guantes: 1, hombreras: 2, pechera: 4, pantalones: 3, botas: 1,
  };
  const GEAR_SLOTS = Object.keys(GEAR);
  // accesorios (v3.39.1): un anillo y un amuleto con un efecto propio; el efecto crece con el material (q)
  const ACC = {
    vigor: { s: 'anillo', n: 'Anillo de vigor', e: '💍', m: { hpPct: .05 }, d: '+salud' }, filo: { s: 'anillo', n: 'Anillo de filo', e: '💍', m: { dmgPct: .05 }, d: '+daño' },
    celeridad: { s: 'anillo', n: 'Anillo de celeridad', e: '💍', m: { mov: .7 }, d: '+velocidad' }, sangre: { s: 'anillo', n: 'Anillo de sangre', e: '💍', m: { vida: .03 }, d: 'roba vida al golpear' },
    fortuna: { s: 'anillo', n: 'Anillo de fortuna', e: '💍', x: { oro: .12 }, d: '+oro de las criaturas' },
    guardia: { s: 'amuleto', n: 'Amuleto de guardia', e: '📿', m: { def: 1.5 }, d: '+defensa' }, savia: { s: 'amuleto', n: 'Amuleto de savia', e: '📿', m: { regen: .04 }, d: 'regeneras salud' },
    espinas: { s: 'amuleto', n: 'Amuleto de espinas', e: '📿', m: { espinas: .06 }, d: 'devuelves daño cuerpo a cuerpo' }, sabio: { s: 'amuleto', n: 'Amuleto del sabio', e: '📿', x: { xp: .08 }, d: '+experiencia de las criaturas' },
    viajero: { s: 'amuleto', n: 'Amuleto del viajero', e: '📿', x: { sup: .1 }, d: 'hambre y sed bajan más lento' },
    // v3.39.1: más anillos, amuletos y un tercer espacio, el talismán
    punteria: { s: 'anillo', n: 'Anillo de puntería', e: '💍', m: { certero: .04 }, d: 'ignora defensa' }, ferocidad: { s: 'anillo', n: 'Anillo de ferocidad', e: '💍', m: { first: .06 }, d: '+daño del primer golpe' },
    verdugo: { s: 'anillo', n: 'Anillo del verdugo', e: '💍', m: { execute: .06 }, d: '+daño a enemigos heridos' }, ceniza: { s: 'anillo', n: 'Anillo de ceniza', e: '💍', m: { fuego: .05 }, d: 'tus golpes queman' },
    arcano: { s: 'anillo', n: 'Anillo arcano', e: '💍', m: { magic: .06 }, d: '+daño con armas mágicas' },
    escarcha: { s: 'amuleto', n: 'Amuleto de escarcha', e: '📿', m: { hielo: .08 }, d: 'tus golpes pueden ralentizar' }, vibora: { s: 'amuleto', n: 'Amuleto de la víbora', e: '📿', m: { veneno: .04 }, d: 'tus golpes envenenan' },
    cazador: { s: 'amuleto', n: 'Amuleto del cazador', e: '📿', m: { vsCre: .06 }, d: '+daño a criaturas' }, vida: { s: 'amuleto', n: 'Amuleto de la vida', e: '📿', m: { medico: .4 }, d: 'curas a los aliados cercanos' },
    sombra: { s: 'talisman', n: 'Talismán de la sombra', e: '🧿', m: { esq: .03 }, d: 'a veces esquivas los golpes' }, gigante: { s: 'talisman', n: 'Talismán del gigante', e: '🧿', m: { hpPct: .03, dmgPct: .03 }, d: '+salud y +daño' },
    estandarte: { s: 'talisman', n: 'Talismán del estandarte', e: '🧿', m: { aura: .03 }, d: 'tus aliados cercanos pegan más fuerte' }, domador: { s: 'talisman', n: 'Talismán del domador', e: '🧿', m: { sumHp: .08, sumDmg: .08 }, d: 'tus invocaciones, más fuertes' },
    bestia: { s: 'talisman', n: 'Talismán de la bestia', e: '🧿', m: { vsCre: .05, vida: .015 }, d: '+daño a criaturas y robo de vida' } };
  const ACC_SLOTS = ['anillo', 'amuleto', 'talisman'], accF = q => 1 + q * .3;
  const accVal = (b, k) => { let v = 0; for (const sl of ACC_SLOTS) { const a = b.ac && b.ac[sl], d = a && ACC[a.k]; if (d && d.x && d.x[k]) v += d.x[k] * accF(a.q); } return v; };
  const accMods = (b, m) => { for (const sl of ACC_SLOTS) { const a = b.ac && b.ac[sl], d = a && ACC[a.k]; if (d && d.m) for (const k in d.m) m[k] = (m[k] || 0) + d.m[k] * accF(a.q); } return m; };
  const SHIELD = { def: 4, blk: .6 };
  const TIERS = [{ n: 'Chatarra', c: '#8a5a3c' }, { n: 'Hierro', c: '#9ea4aa' }, { n: 'Acero', c: '#c7d0d9' }, { n: 'Acero Negro', c: '#5d6878' }, { n: 'Obsidiana', c: '#8a63c4' },
    { n: 'Mitril', c: '#6fd6cb' }, { n: 'Hueso de Dragón', c: '#e0663a' }, { n: 'Estrella Caída', c: '#f5da72' }, { n: 'Abismo', c: '#4a79e0' }, { n: 'Luz Divina', c: '#fff4c2' }];
  const MAXTIER = TIERS.length - 1;
  const CLS = Object.keys((SH && SH.CLASSES) || {}), SUBLV = 10, MAXINV = 24;
  const sumsOf = k => (SH.CLASSES[k] && SH.CLASSES[k].summons) || null;
  const SKILL_ON = ['dano', 'salud', 'defensa', 'movilidad', 'medico', 'doble', 'alcance', 'esquiva', 'contra', 'regen', 'embestida'];
  const SKILL_TXT = { dano: '+6% de daño por punto', salud: '+5% de vida por punto', defensa: '+2 de defensa por punto (menos daño recibido)', movilidad: '+4% de velocidad por punto',
    medico: 'Cura a los aliados cercanos un 1,2% de su vida por segundo por punto', doble: 'Tras cada golpe cuerpo a cuerpo, un segundo golpe rápido al 60%', alcance: 'Más alcance: +3 px cuerpo a cuerpo, +6% a distancia por punto',
    esquiva: '+5% de probabilidad de evitar un golpe por punto', contra: 'Al recibir un golpe cuerpo a cuerpo, contraataca (cada 2,5 s)', regen: 'Recuperas un 0,7% de tu vida por segundo por punto', embestida: 'Tras esquivar, tu siguiente golpe hace +12% por punto' };
  const capOf = k => (SH && SH.SKILLS && SH.SKILLS[k] ? SH.SKILLS[k].cap : 15);

  // ---------- enemigos: criaturas de Aventura de almas ----------
  const A = {
    swing: { k: 'swing', wu: .55, rec: .7, range: 20 }, lunge: { k: 'lunge', wu: .45, rec: .7, range: 54, dist: 42 }, slam: { k: 'slam', wu: 1.0, rec: 1.15, range: 30, rad: 26 },
    shoot: { k: 'shoot', wu: .8, rec: .6, range: 140 }, pillar: { k: 'pillar', wu: .9, rec: .7, range: 140, rad: 16 }, spin: { k: 'spin', wu: .9, rec: 1.0, range: 30, rad: 28 },
    charge: { k: 'charge', wu: .75, rec: .9, range: 92, dist: 70 }, bigswing: { k: 'swing', wu: .8, rec: .9, range: 30, arc: 130 },
  };
  const R = (t, p, c) => ({ tajo: t, perf: p, cont: c, fuego: 1 });
  // id de criatura → ola mínima, ataques, resistencias, escudo, tamaño. Las estadísticas (vida, daño, velocidad, experiencia) salen de SH.CREATURES.
  const FOES = {
    lobo:       { min: 1, atk: ['lunge'], res: R(1, 1.4, 1.1) },
    bandido:    { min: 1, atk: ['swing'], res: R(1.25, 1, 1) },
    goblin:     { min: 1, atk: ['swing'], res: R(1, 1, 1) },
    murcielago: { min: 2, atk: ['lunge'], res: R(1, 1.3, 1) },
    serpiente:  { min: 2, atk: ['lunge'], res: R(1, 1, 1) },
    esqueleto:  { min: 3, atk: ['swing'], res: R(.4, .3, 2) },
    arana:      { min: 3, atk: ['lunge'], res: R(1, 1.2, 1) },
    escorpion:  { min: 4, atk: ['swing', 'lunge'], res: R(.8, 1, 1.2) },
    diablillo:  { min: 4, atk: ['shoot'], ranged: 1, res: R(1.1, 1, 1) },
    orco:       { min: 5, atk: ['swing', 'charge'], res: R(.7, .9, 1.2), shield: .6 },
    zombi:      { min: 6, atk: ['swing'], res: R(1, .8, 1.2) },
    troll:      { min: 7, atk: ['slam'], res: R(1, .8, .7), big: 1.5 },
    espectro:   { min: 8, atk: ['pillar'], ranged: 1, res: R(1, 1, 1.3) },
    golem:      { min: 10, atk: ['slam'], res: R(.3, .3, 1.7), big: 2 },
    gargola:    { min: 11, atk: ['lunge', 'swing'], res: R(.4, .5, 1.6) },
    wyvern:     { min: 13, atk: ['lunge', 'swing'], res: R(.8, 1, 1.2) },
    // fase 3: más criaturas de Aventura de almas
    lgris:      { min: 1, atk: ['lunge'], res: R(1, 1.3, 1.1) },
    hormiga:    { min: 2, atk: ['swing'], res: R(1, .9, 1.1) },
    avispa:     { min: 3, atk: ['lunge'], res: R(1, 1.2, 1) },
    mantis:     { min: 4, atk: ['swing', 'lunge'], res: R(1.2, 1, .9) },
    lsomb:      { min: 5, atk: ['lunge', 'swing'], res: R(1, 1.3, 1) },
    zombierr:   { min: 5, atk: ['swing'], res: R(1, .8, 1.2) },
    esqguer:    { min: 6, atk: ['swing', 'charge'], res: R(.4, .3, 2), shield: .5 },
    ciempies:   { min: 6, atk: ['lunge'], res: R(1, 1, 1) },
    escarab:    { min: 7, atk: ['swing'], res: R(.4, .6, 1.6), shield: .7 },
    necrofago:  { min: 7, atk: ['lunge', 'swing'], res: R(1, .9, 1.1) },
    banshee:    { min: 8, atk: ['pillar'], ranged: 1, res: R(1, 1, 1.3) },
    jabpiedra:  { min: 8, atk: ['charge', 'swing'], res: R(.7, .8, 1.3) },
    ospardo:    { min: 9, atk: ['swing', 'slam'], res: R(.9, .9, 1), big: 1.2 },
    lceniza:    { min: 9, atk: ['lunge', 'swing'], res: R(1, 1.2, 1) },
    lichem:     { min: 10, atk: ['pillar', 'swing'], ranged: 1, res: R(1, 1, 1.3) },
    rino:       { min: 11, atk: ['charge', 'swing'], res: R(.5, .6, 1.4), big: 1.4, shield: .6 },
    drake:      { min: 12, atk: ['lunge', 'swing'], res: R(.8, .9, 1.2) },
    salamandra: { min: 12, atk: ['shoot', 'swing'], ranged: 1, res: R(.9, .9, 1) },
    lhierro:    { min: 13, atk: ['lunge', 'swing'], res: R(.4, .5, 1.5) },
    cabmuerte:  { min: 14, atk: ['swing', 'charge', 'spin'], res: R(.5, .5, 1.5), shield: .6 },
    mamut:      { min: 15, atk: ['slam', 'charge'], res: R(.8, .8, 1.2), big: 1.8 },
    dracoroca:  { min: 16, atk: ['bigswing', 'lunge'], res: R(.3, .4, 1.6), big: 1.5 },
  };
  const BOSS = { // jefe cada 5 oleadas
    reylobo:    { atk: ['swing', 'lunge', 'spin'], res: R(1, 1.2, 1) },
    minotauro:  { atk: ['swing', 'charge', 'slam'], res: R(.8, .9, 1.1), shield: .6 },
    hidra:      { atk: ['swing', 'spin', 'lunge'], res: R(1.1, 1, 1) },
    coloso:     { atk: ['slam', 'spin'], res: R(.4, .4, 1.6), big: 2 },
    conde:      { atk: ['swing', 'lunge', 'pillar'], res: R(.8, .8, 1.2) },
    liche:      { atk: ['pillar', 'swing'], res: R(1, 1, 1.3), ranged: 1 },
    dragon:     { atk: ['bigswing', 'spin', 'pillar', 'charge'], res: R(.6, .6, 1.1), big: 2 },
    // fase 3: jefes nuevos. hpx/dmx escalan a las criaturas que no son jefes de por sí; call = llama refuerzos
    alfa:       { atk: ['lunge', 'swing', 'spin'], res: R(1, 1.1, 1), hpx: 1.7, dmx: 1.25, call: 'lgris' },
    reina:      { atk: ['swing', 'pillar', 'lunge'], res: R(1, .9, 1.1), hpx: 1.9, dmx: 1.4, call: 'avispa', big: 1.4 },
    cabmuerte:  { atk: ['swing', 'charge', 'spin', 'pillar'], res: R(.5, .5, 1.5), shield: .6, hpx: 1.9, dmx: 1.3 },
    behemot:    { atk: ['slam', 'charge', 'swing'], res: R(.7, .7, 1.2), hpx: 1.3, dmx: 1.2, big: 2 },
    dracoroca:  { atk: ['bigswing', 'lunge', 'slam'], res: R(.3, .4, 1.6), hpx: 2.3, dmx: 1.3, big: 1.8 },
  };
  const BOSS_ORDER = ['reylobo', 'minotauro', 'hidra', 'coloso', 'conde', 'liche', 'dragon', 'alfa', 'reina', 'cabmuerte', 'behemot', 'dracoroca'];
  const foeOk = id => !!(SH && SH.CREATURES && SH.CREATURES[id]);

  // ---------- campaña: de esclavo a rey (contratos al estilo de Hierro y Arena) ----------
  const RANKS = ['Esclavo', 'Hombre libre', 'Mercenario', 'Capitán', 'Señor de la guerra', 'Rey'];
  const RANK_PRICE = [1.6, 1, .95, .9, .85, .8];
  const CONTRACTS = {
    fosos:   { n: 'Los fosos', e: '⛓️', rk: 0, waves: 5, off: -3, m: .6, bm: .55, theme: ['goblin', 'bandido', 'lobo', 'serpiente', 'hormiga', 'lgris'], bosses: { 5: 'alfa' }, d: 'Pelea por tu libertad. Solo para esclavos.' },
    escolta: { n: 'Escolta de caravana', e: '🐪', rk: 1, waves: 5, off: -2, m: .8, bm: .8, theme: ['bandido', 'lobo', 'lgris', 'goblin', 'avispa', 'jabpiedra'], bosses: { 5: 'reylobo' }, d: 'Emboscadas en el camino.' },
    caceria: { n: 'Cacería de bandidos', e: '🏹', rk: 1, waves: 6, off: 0, m: 1, theme: ['bandido', 'goblin', 'orco', 'lsomb', 'mantis', 'zombierr'], bosses: { 3: 'alfa', 6: 'reylobo' }, d: 'Limpia los bosques de saqueadores.' },
    asalto:  { n: 'Asalto a la fortaleza', e: '🏰', rk: 2, waves: 8, off: 4, m: 1.8, theme: ['orco', 'troll', 'golem', 'esqguer', 'gargola', 'bandido', 'rino'], bosses: { 4: 'minotauro', 8: 'coloso' }, d: 'Muros, orcos y un coloso. Pide 2 contratos hechos.' },
    bestias: { n: 'Caza de bestias mayores', e: '🦏', rk: 2, waves: 6, off: 3, m: 1.5, theme: ['ospardo', 'mamut', 'rino', 'jabpiedra', 'lsomb', 'lceniza'], bosses: { 6: 'behemot' }, d: 'Las bestias que nadie se atreve a cazar.' },
    duelo:   { n: 'Duelo de campeones', e: '⚔️', rk: 3, waves: 4, off: 8, m: 2, theme: ['esqguer', 'cabmuerte', 'rino', 'drake'], bosses: { 2: 'minotauro', 4: 'cabmuerte' }, d: 'Pocos enemigos, todos de élite.' },
    asedio:  { n: 'Asedio al castillo', e: '🏯', rk: 3, waves: 9, off: 7, m: 2.4, theme: ['golem', 'gargola', 'esqguer', 'orco', 'troll', 'rino'], bosses: { 5: 'coloso', 9: 'conde' }, d: 'Derriba las murallas del conde.' },
    cripta:  { n: 'Cripta maldita', e: '⚰️', rk: 3, waves: 10, off: 9, m: 3.2, theme: ['esqueleto', 'zombierr', 'necrofago', 'banshee', 'espectro', 'lichem', 'esqguer'], bosses: { 5: 'cabmuerte', 10: 'liche' }, d: 'Un ejército de muertos.' },
    c1: { n: 'Conquista: Las Marcas del Sur', e: '🚩', rk: 4, conq: 1, waves: 8, off: 13, m: 4, theme: ['lsomb', 'mantis', 'ospardo', 'jabpiedra', 'drake', 'bandido'], bosses: { 4: 'alfa', 8: 'minotauro' }, d: 'Primer territorio.' },
    c2: { n: 'Conquista: La Costa de Coralshire', e: '🚩', rk: 4, conq: 1, waves: 9, off: 17, m: 5, theme: ['drake', 'salamandra', 'escarab', 'ciempies', 'wyvern', 'serpiente'], bosses: { 5: 'hidra', 9: 'reina' }, d: 'Segundo territorio.' },
    c3: { n: 'Conquista: El Corazón Imperial', e: '🚩', rk: 4, conq: 1, waves: 10, off: 21, m: 6.5, theme: ['esqguer', 'cabmuerte', 'rino', 'golem', 'lichem', 'gargola'], bosses: { 5: 'cabmuerte', 10: 'conde' }, d: 'Tercer territorio.' },
    c4: { n: 'Conquista: La Marca Oriental', e: '🚩', rk: 4, conq: 1, waves: 11, off: 25, m: 8, theme: ['mamut', 'rino', 'jabpiedra', 'ospardo', 'lceniza', 'lhierro'], bosses: { 5: 'behemot', 11: 'coloso' }, d: 'Cuarto territorio.' },
    c5: { n: "Conquista: El Valle de Ras'zhia", e: '👑', rk: 4, conq: 1, waves: 12, off: 29, m: 10, theme: ['dracoroca', 'wyvern', 'salamandra', 'drake', 'cabmuerte', 'lichem', 'mamut'], bosses: { 6: 'dracoroca', 12: 'dragon' }, d: 'El último territorio: el trono.' },
  };
  const CT_ORDER = ['fosos', 'escolta', 'caceria', 'bestias', 'asalto', 'duelo', 'asedio', 'cripta', 'c1', 'c2', 'c3', 'c4', 'c5'], CONQ = ['c1', 'c2', 'c3', 'c4', 'c5'];
  // compañeros mercenarios: aliados con IA que se contratan con oro (rango Mercenario o más) y pelean en las oleadas cooperativas
  const COMPS = {
    lancero: { n: 'Lancero', e: '🗡️', c: 'bandido', cost: 120, d: 'Rápido y barato' },
    bruto:   { n: 'Bruto', e: '🪓', c: 'orco', cost: 260, d: 'Aguanta golpes' },
    piro:    { n: 'Pirómano', e: '🔥', c: 'salamandra', cost: 380, d: 'Ataca de lejos' },
    bruja:   { n: 'Hechicera', e: '🔮', c: 'banshee', cost: 520, d: 'Pilares mágicos' },
    campeon: { n: 'Campeón', e: '🛡️', c: 'esqguer', cost: 700, d: 'Escudo y carga' },
  };
  const maxComps = b => Math.max(0, Math.min(3, camp(b).rk - 1));
  const compCost = (b, id) => Math.round(COMPS[id].cost * (1 + b.lvl / 10));
  function hireComp(b, id) {
    const c = camp(b); if (!COMPS[id]) return 'No existe'; if (!c.cmp) c.cmp = [];
    if (c.cmp.length >= maxComps(b)) return maxComps(b) ? 'No tienes sitio para más compañeros' : 'Necesitas ser Mercenario para contratar';
    const p = compCost(b, id); if (b.gold < p) return 'No te alcanza el oro'; b.gold -= p; c.cmp.push(id); return null;
  }
  function fireComp(b, i) { const c = camp(b); if (!c.cmp || !c.cmp[i]) return 'No existe'; c.cmp.splice(i, 1); return null; }
  function ensureComps(s) { // al empezar cada oleada: los compañeros caídos vuelven
    for (const f of players(s)) { if (!f.b.camp || !f.b.camp.cmp) continue;
      f.b.camp.cmp.forEach((id, i) => { if (s.F.some(x => x.kind === 'm' && x.own === f.pid && x.comp === i + 1 && !x.dead)) return; s.F = s.F.filter(x => !(x.kind === 'm' && x.own === f.pid && x.comp === i + 1));
        const m = mkMinion(s, f, COMPS[id].c); m.comp = i + 1; m.name = COMPS[id].n; m.maxHp *= 1.3; m.hp = m.maxHp; m.dmg *= 1.15; m.x = clamp(f.x + 14 * (i + 1) * (i % 2 ? -1 : 1), AR.x0 + 6, AR.x1 - 6); s.F.push(m); }); }
  }
  const camp = b => b.camp || (b.camp = { rk: 0, done: {}, conq: [] });
  const goldMul = b => 1 + .05 * camp(b).conq.length;
  function ctOk(b, id) { // null si este gladiador puede jugar el contrato; si no, el motivo
    const ct = CONTRACTS[id], c = camp(b); if (!ct) return 'No existe';
    if (id === 'fosos') return c.rk === 0 ? null : 'Ya eres libre';
    if (c.rk < ct.rk) return 'Requiere rango ' + RANKS[ct.rk];
    if (ct.conq) { const i = CONQ.indexOf(id); if (i > 0 && !c.conq.includes(CONQ[i - 1])) return 'Primero conquista el territorio anterior'; }
    return null;
  }
  function ctPrize(ct, L0) { return Math.round(ct.m * (50 * ct.waves * S(L0) * .6 + 80)); }
  function ctWin(b, id, L0, pm) { // aplica la victoria a la ficha: premio, rango y territorios. Devuelve {prize, msgs}
    const ct = CONTRACTS[id], c = camp(b), msgs = []; c.done[id] = (c.done[id] || 0) + 1;
    const prize = Math.round(ctPrize(ct, L0) * goldMul(b) * (pm || 1)); b.gold += prize; const rk0 = c.rk;
    if (id === 'fosos' && c.rk < 1) { c.rk = 1; msgs.push('¡Has comprado tu libertad! Ahora eres Hombre libre'); }
    if (c.rk === 1 && (c.done.escolta || 0) + (c.done.caceria || 0) >= 2) { c.rk = 2; msgs.push('¡Los capitanes te contratan: Mercenario!'); }
    if (id === 'asalto' && c.rk === 2) { c.rk = 3; msgs.push('¡La fortaleza cae! Ascendido a Capitán'); }
    if (id === 'cripta' && c.rk === 3) { c.rk = 4; msgs.push('¡Cripta purgada! Eres Señor de la guerra'); }
    if (ct.conq && !c.conq.includes(id)) { c.conq.push(id); msgs.push('¡Territorio conquistado! (+5% de oro para siempre)'); }
    if (c.conq.length >= 5 && c.rk === 4) { c.rk = 5; msgs.push('¡Todo el reino es tuyo: eres REY!'); }
    return { prize, msgs, rk: c.rk, up: c.rk > rk0 };
  }
  function loadCamp(o, b) { // ficha de campaña guardada → válida. Sin campaña guardada: quien ya jugó se considera libre
    const c = camp(b), n = (v, lo, hi) => clamp(Math.floor(+v || 0), lo, hi);
    if (o && o.camp && typeof o.camp === 'object') {
      c.rk = n(o.camp.rk, 0, 5); for (const id of CT_ORDER) if (o.camp.done && o.camp.done[id]) c.done[id] = n(o.camp.done[id], 0, 9999);
      c.conq = CONQ.filter(id => Array.isArray(o.camp.conq) && o.camp.conq.includes(id));
      c.cmp = (Array.isArray(o.camp.cmp) ? o.camp.cmp : []).filter(id => COMPS[id]).slice(0, maxComps(b));
      const fl = o.camp.flag; if (fl && typeof fl.c === 'string' && /^[A-Z0-9]{3,8}$/.test(fl.c) && Number.isInteger(fl.k) && fl.k >= 0 && fl.k < 1000) c.flag = { c: fl.c, k: fl.k };
    } else c.rk = (b.lvl > 1 || b.xp > 0 || b.gold > 0 || b.inv.length) ? 1 : 0;
  }

  // ---------- arenas con trampas y eventos especiales ----------
  const ARENAS = {
    clasica: { n: 'Arena clásica', e: '🏟️', col: '#c9a874', d: 'Sin trampas.' },
    pinchos: { n: 'Fosa de pinchos', e: '🗡️', col: '#9a9ea6', d: 'Pinchos que salen del suelo: avisan 1 s antes y hieren a todos.', trap: { every: 2.4, r: 15, warn: 1.1, k: .28, aim: .5 } },
    volcan:  { n: 'Volcán', e: '🌋', col: '#8a5645', d: 'Géiseres de fuego más grandes y frecuentes.', trap: { every: 1.6, r: 20, warn: 1, k: .3, aim: .35 } },
  };
  const EVENTS = { elite: { n: '¡Élites!', e: '⭐', d: 'Enemigos élite: el doble de duros, el triple de recompensa' }, horda: { n: '¡Horda!', e: '🐀', d: 'Muchos más enemigos, pero más frágiles' },
    lluvia: { n: '¡Lluvia de fuego!', e: '☄️', d: 'Caen llamas del cielo sobre todos' }, luna: { n: '¡Luna roja!', e: '🌕', d: 'Enemigos más rápidos y fuertes, recompensas ×1,5' } };
  const STORM = { every: 1.1, r: 17, warn: .9, k: .22, aim: .5 };
  function trapTick(s, dt, tr) { // una trampa marcada en el suelo; hiere a todos los que sigan dentro cuando se activa
    s.trapT = (s.trapT === undefined ? 3 : s.trapT) - dt; if (s.trapT > 0) return; const rr = s.rng; s.trapT = tr.every * (.7 + .6 * rr());
    const fs = s.F.filter(f => !f.dead && !f.wait && f.team !== 9), pl = players(s).filter(f => !f.dead && !f.wait), avg = pl.length ? pl.reduce((a, f) => a + f.maxHp, 0) / pl.length : 50;
    let x = AR.x0 + 10 + rr() * (AR.x1 - AR.x0 - 20), y = AR.y0 + 10 + rr() * (AR.y1 - AR.y0 - 20);
    if (fs.length && rr() < tr.aim) { const t = fs[Math.floor(rr() * fs.length)]; x = t.x; y = t.y; }
    s.hz.push({ k: 'trap', x, y, r: tr.r, t: 0, warn: tr.warn, act: .25, dmg: avg * tr.k, from: s.env, fired: false });
  }
  // ---------- jugadores ----------
  const mkItem = (k, t) => ({ k, t: clamp(t | 0, 0, MAXTIER) });
  function newBuild(cls, weapon) {
    cls = CLS.includes(cls) ? cls : CLS[0]; weapon = WP[weapon] ? weapon : 'espada';
    const b = { cls, sub: null, ac: { anillo: null, amuleto: null, talisman: null }, gold: 0, inv: [], tr: 0, lvl: 1, xp: 0, pts: 0, sk: {}, w: mkItem(weapon, 0), sh: WP[weapon].two || WP[weapon].rng ? null : 0, g: {}, camp: { rk: 0, done: {}, conq: [] } };
    for (const k of GEAR_SLOTS) b.g[k] = (k === 'pechera' || k === 'casco' || k === 'botas' || k === 'pantalones') ? 0 : -1;
    return b;
  }
  const modsOf = b => { const c = (SH && SH.CLASSES && SH.CLASSES[b.cls]) || {}, m = Object.assign({}, c.mods || {}), sb = b.sub && c.sub && c.sub[b.sub]; if (sb) for (const k in sb.mods) m[k] = (m[k] || 0) + sb.mods[k]; return m; };
  function derive(b, lv) { // estadísticas de combate a partir del nivel, la clase, las habilidades y el equipo
    const m = accMods(b, modsOf(b)), sk = k => b.sk[k] || 0, wp = WP[b.w.k], sc = S(lv || b.lvl);
    let def = (m.def || 0) + sk('defensa') * 2;
    for (const k of GEAR_SLOTS) if (b.g[k] >= 0) def += GEAR[k] * (1 + b.g[k] * .12);
    if (b.sh !== null && b.sh >= 0) def += SHIELD.def * (1 + b.sh * .12);
    const prot = clamp(def * .0075, 0, .55);
    let dm = (1 + (m.dmgPct || 0) + sk('dano') * .06) * (wp.mag ? 1 + (m.magic || 0) + (b.w.k === 'calavera' ? m.calav || 0 : 0) : 1) * (1 + b.w.t * .3);
    const spd = 84 * (1 + (m.mov || 0) * .06 + sk('movilidad') * .04) * (wp.two ? .95 : 1) * (b.sh !== null && b.sh >= 0 ? .96 : 1);
    return {
      mhp: 40 * sc * (1 + (m.hpPct || 0) + sk('salud') * .05), dmg: wp.dmg * sc * dm, prot, spd, wp,
      reach: wp.reach ? wp.reach + sk('alcance') * 3 : 0, rng: wp.rng ? wp.rng * (1 + (m.range || 0) * .08 + sk('alcance') * .06) : 0,
      blk: b.sh !== null && b.sh >= 0 ? SHIELD.blk + Math.min(.25, b.sh * .03) : 0, regen: ((m.regen || 0) * .25 + sk('regen') * .007), heal: sk('medico') * .012 + (m.medico || 0) * .012,
      esq: clamp(sk('esquiva') * .05 + (m.esq || 0), 0, .6), cert: clamp((m.certero || 0) + (wp.cert || 0), 0, .6), veneno: m.veneno || 0, fuego: m.fuego || 0, hielo: m.hielo || 0, aura: m.aura || 0, contra: sk('contra') ? .3 + .2 * sk('contra') : 0, dbl: sk('doble') ? 1 : 0, emb: sk('embestida') * .12,
      sumHp: m.sumHp || 0, sumDmg: (m.sumDmg || 0) + (b.w.k === 'silbato' ? m.silb || 0 : 0), exe: (m.execute || 0) + (wp.exe || 0), vida: m.vida || 0, first: m.first || 0, espinas: m.espinas || 0, vsCre: m.vsCre || 0,
    };
  }
  function mkPlayer(s, pid, name, b, team) {
    const d = derive(b), wp = d.wp, a = wp.rng ? { k: 'shoot', wu: wp.cd * .3, act: .06, rec: wp.cd * .62, range: d.rng, dm: 1 } : { k: 'swing', wu: wp.cd * .28, act: .09, rec: wp.cd * .62, range: d.reach, arc: wp.arc, dm: 1 };
    const f = fstate(s);
    Object.assign(f, { id: s.fid++, team, kind: 'p', pid, name, b, lvl: b.lvl, x: 70 + (pid % 4) * 14, y: 80 + Math.floor(pid / 4) * 20 + (pid % 4) * 10, r: 5, d, maxHp: d.mhp, hp: d.mhp, maxSt: 100, stam: 100, spd: d.spd,
      dmg: d.dmg, type: wp.t, prot: d.prot, res: { tajo: 1, perf: 1, cont: 1, fuego: 1 }, blk: d.blk, atks: [a], turn: 7, stc: wp.st, ranged: !!wp.rng, kills: 0, dealt: 0, taken: 0, down: false, emb: 0, cc: 0, sumCd: 0, sumN: 0, f2: 0, lvOv: 0 });
    f.face = team === 0 ? 0 : Math.PI;
    return f;
  }
  function refresh(f) { // tras subir de nivel o cambiar el equipo: recalcula sin perder la proporción de vida
    const k = f.hp / f.maxHp, b = f.b, d = derive(b, f.lvOv), wp = d.wp;
    f.d = d; f.lvl = b.lvl; f.maxHp = d.mhp; f.hp = Math.min(d.mhp, d.mhp * k); f.spd = d.spd; f.dmg = d.dmg; f.type = wp.t; f.prot = d.prot; f.blk = d.blk; f.stc = wp.st; f.ranged = !!wp.rng;
    f.atks = [wp.rng ? { k: 'shoot', wu: wp.cd * .3, act: .06, rec: wp.cd * .62, range: d.rng, dm: 1 } : { k: 'swing', wu: wp.cd * .28, act: .09, rec: wp.cd * .62, range: d.reach, arc: wp.arc, dm: 1 }];
  }
  function mkMinion(s, o, id) { // criatura invocada por un jugador: pelea de su lado
    const c = SH.CREATURES[id], pr = FOES[id] || { atk: ['swing'], res: R(1, 1, 1) }, E = o.lvOv || o.b.lvl, sc = S(E), f = fstate(s), a = o.f2 || 0;
    Object.assign(f, { id: s.fid++, team: o.team, kind: 'm', own: o.pid, eid: id, name: c.n, lvl: E, x: o.x + Math.cos(a) * 12, y: o.y + Math.sin(a) * 12, r: 5 + (pr.big ? 2 : 0), face: o.face, big: pr.big || 0,
      maxHp: c.hp * .68 * sc * (1 + o.d.sumHp), dmg: c.dmg * .55 * sc * (1 + o.d.sumDmg), spd: (20 + c.mov * 13) * 1.05, type: 'tajo', res: pr.res, prot: 0, blk: 0, shielded: false, ranged: !!pr.ranged, turn: 6, wuMul: 1, atks: pr.atk.map(k => Object.assign({}, A[k])), xpv: 0 });
    f.hp = f.maxHp; return f;
  }
  function summon(s, f) {
    const ids = sumsOf(f.b.cls); if (!ids || f.sumCd > 0 || f.stam < 18) return;
    const mine = s.F.filter(x => x.kind === 'm' && x.own === f.pid && !x.dead && !x.comp), max = 2 + Math.floor((f.lvOv || f.b.lvl) / 15);
    f.sumCd = 4; if (mine.length >= max) { emit(s, 't', f.x, f.y - 20, 'Máximo de invocaciones', 5); return; }
    f.stam -= 18; f.sdel = .6; f.sumN = (f.sumN || 0) + 1; f.f2 = f.sumN * 2.1; const m = mkMinion(s, f, ids[(f.sumN - 1) % ids.length]); s.F.push(m); emit(s, 'k', m.x, m.y, 2); emit(s, 't', f.x, f.y - 20, '¡' + m.name + '!', 3);
  }
  function fstate(s) {
    const rr = s.rng;
    return { vx: 0, vy: 0, kx: 0, ky: 0, st: 'idle', t: 0, tmax: 0, atk: null, hit: new Set(), locked: false, inv: 0, flash: 0, blocking: false, blockT: 0, sdel: 0, cdt: .4 + rr() * .7, sd: rr() < .5 ? 1 : -1, sw: .5 + rr(),
      buf: { a: 0, d: 0 }, dead: false, exposed: 0, face: 0, xpv: 0, since: 9, ctr: 0, dbl2: 0 };
  }
  function mkEnemy(s, id, E, x, y, boss, elite) {
    const c = SH.CREATURES[id], pr = (boss ? BOSS : FOES)[id] || { atk: ['swing'], res: R(1, 1, 1) }, sc = S(E) * (boss ? 1.25 : 1), tm = s.tm;
    const big = pr.big || (boss ? 1.6 : 0), f = fstate(s);
    const atk = pr.atk.map(k => Object.assign({}, A[k]));
    Object.assign(f, { id: s.fid++, team: 1, kind: 'e', eid: id, name: c.n, lvl: E, x, y, r: 5 + (big ? Math.min(5, big * 2.5) : 0), face: Math.PI, boss: !!boss, big, maxHp: c.hp * .68 * sc * (boss ? 1.4 * (pr.hpx || 1) * (s.ct && s.ct.bm || 1) : 1) * tm.hp, dmg: c.dmg * .55 * sc * (boss ? (pr.dmx || 1) * (s.ct && s.ct.bm || 1) : 1), call: boss ? pr.call || null : null, callT: 9,
      spd: (20 + c.mov * 13) * (1 + Math.min(E, 300) * .0015) * (big ? .75 : 1), type: pr.atk.includes('pillar') ? 'fuego' : 'tajo', res: pr.res, prot: 0, blk: pr.shield || 0, shielded: !!pr.shield, ranged: !!pr.ranged, turn: big ? 2.5 : (pr.shield ? 3.5 : 6),
      wuMul: clamp(1 - E * .0008, .6, 1), atks: atk, xpv: c.xp * .55 * S(E) * (boss ? 1.5 : 1) * .5 });
    const ev = s.evt; if (elite) { f.elite = true; f.maxHp *= 2.2; f.dmg *= 1.3; f.xpv *= 2.5; f.r += 1; f.name = '★ ' + f.name; }
    if (ev === 'horda') f.maxHp *= .75; else if (ev === 'luna') { f.spd *= 1.2; f.dmg *= 1.2; f.xpv *= 1.5; }
    f.hp = f.maxHp; return f;
  }

  // ---------- partida ----------
  const teamMul = n => ({ cnt: 1 + .55 * (n - 1), hp: 1 + .3 * (n - 1) });
  function create(seed, opts) {
    opts = opts || {}; const ps = opts.players || [], n = Math.max(1, ps.length), mode = opts.mode === 'ffa' ? 'ffa' : opts.mode === 'torneo' ? 'torneo' : 'coop';
    const arena = ARENAS[opts.arena] ? opts.arena : 'clasica';
    const s = { arena, env: { x: 0, y: 0, team: 9, kind: 'env', dealt: 0 }, evt: null, seed: seed | 0, rng: mulberry(seed | 0 || 1), t: 0, mode, n, F: [], pj: [], hz: [], ev: [], fid: 1, wave: 0, phase: 'intro', pt: 3, over: null, kills: 0, tm: teamMul(n), score: {}, round: 0, offers: {}, rest: 0 };
    if (mode === 'coop' && opts.contract && CONTRACTS[opts.contract] && ps.every(p => p.build && !ctOk(p.build, opts.contract))) { s.ct = CONTRACTS[opts.contract]; s.ctId = opts.contract; s.L0 = Math.max(1, Math.round(ps.reduce((a, p) => a + p.build.lvl, 0) / n)); }
    ps.forEach((p, i) => { const f = mkPlayer(s, i, p.name || 'Gladiador ' + (i + 1), p.build || newBuild(p.cls, p.weapon), mode === 'coop' ? 0 : i + 2); f.patron = p.patron || 1; s.F.push(f); s.score[i] = 0; });
    if (mode === 'ffa') { s.phase = 'intro'; s.pt = 3; s.round = 1; placeFfa(s); }
    if (mode === 'torneo') { // todos pelean con el nivel del más bajo: gana la habilidad, no las horas de juego
      const lo = Math.min(...s.F.map(f => f.b.lvl)); for (const f of s.F) { f.lvOv = lo; refresh(f); f.hp = f.maxHp; }
      s.br = { alive: s.F.map(f => f.pid), round: 0, queue: [], m: null, hist: [], champ: null, lv: lo }; s.phase = 'intro'; s.pt = 3;
    }
    return s;
  }
  function placeFfa(s) {
    s.F = s.F.filter(f => f.kind !== 'm'); s.pj = [];
    const pl = s.F.filter(f => f.kind === 'p'), n = pl.length;
    pl.forEach((f, i) => { const a = i / n * Math.PI * 2; f.x = 160 + Math.cos(a) * 100; f.y = 100 + Math.sin(a) * 60; f.face = Math.atan2(100 - f.y, 160 - f.x); f.hp = f.maxHp; f.stam = f.maxSt; f.dead = f.down = false; f.st = 'idle'; f.atk = null; f.vx = f.vy = 0; f.kx = f.ky = 0; });
  }
  const players = s => s.F.filter(f => f.kind === 'p');
  const alivePl = s => players(s).filter(f => !f.dead);
  const emit = (s, ...a) => { if (s.ev.length < 120) s.ev.push(a); };
  const nearest = (s, f) => { let b = null, bd = 1e9; for (const t of s.F) if (!t.dead && t.team !== f.team && !(s.nohit && s.nohit(f, t))) { const d = (t.x - f.x) ** 2 + (t.y - f.y) ** 2; if (d < bd) { bd = d; b = t; } } return b; };

  function pickWave(s, w) { // lista de enemigos de la oleada w
    if (s.ct) { // contrato de la campaña: enemigos del tema, nivel según el grupo y jefes en las oleadas marcadas
      const ct = s.ct, rr = s.rng, E = ctLevel(s, w), out = [], bid = ct.bosses[w]; if (bid && foeOk(bid)) out.push({ id: bid, boss: 1 });
      const pool = ct.theme.filter(foeOk), n = Math.round((2 + w * .9) * s.tm.cnt * (bid ? .6 : 1));
      for (let i = 0; i < Math.min(n, 40); i++) out.push({ id: pool[Math.floor(rr() * pool.length)] });
      return { E, list: out };
    }
    const E = enemyLevel(w), rr = s.rng, out = [];
    if (w % 5 === 0) { const id = BOSS_ORDER[(w / 5 - 1) % BOSS_ORDER.length]; if (foeOk(id)) out.push({ id, boss: 1 }); }
    const pool = Object.keys(FOES).filter(k => foeOk(k) && FOES[k].min <= w), n = Math.round((2 + w * 1.15) * s.tm.cnt * (w % 5 === 0 ? .6 : 1));
    for (let i = 0; i < Math.min(n, 40); i++) out.push({ id: pool[Math.floor(rr() * pool.length)] });
    return { E, list: out };
  }
  const ctLevel = (s, w) => Math.max(1, Math.round(s.L0 + s.ct.off + (w - 1) * .7));
  const enemyLevel = w => Math.max(1, Math.round(1 + (w - 1) * 1.25));
  function startWave(s) {
    s.wave++; s.phase = 'fight'; s.evt = null;
    if (s.wave >= 3 && !(s.ct ? s.ct.bosses[s.wave] : s.wave % 5 === 0) && s.rng() < .4) { const ks = Object.keys(EVENTS); s.evt = ks[Math.floor(s.rng() * ks.length)]; }
    s.queue = pickWave(s, s.wave); applyEvt(s, s.queue.list); if (s.mode === 'coop') ensureComps(s); s.spawnT = 0; s.waveTot = s.queue.list.length; s.pend = s.queue.list.slice();
    emit(s, 'say', s.ct ? (s.ct.bosses[s.wave] ? '¡JEFE! ' : '') + 'Oleada ' + s.wave + '/' + s.ct.waves : s.wave % 5 === 0 ? '¡JEFE! Oleada ' + s.wave : 'Oleada ' + s.wave);
  }
  function applyEvt(s, list) {
    const ev = s.evt; if (!ev) return; const rr = s.rng, norm = list.filter(u => !u.boss);
    if (ev === 'elite') { const n = Math.min(norm.length, s.wave >= 10 ? 3 : 2); for (let i = 0; i < n; i++) norm[Math.floor(rr() * norm.length)].elite = 1; }
    else if (ev === 'horda') { const add = Math.min(Math.round(norm.length * .6), 40 - list.length); for (let i = 0; i < add; i++) list.push({ id: norm[Math.floor(rr() * norm.length)].id }); }
    emit(s, 'say', EVENTS[ev].e + ' ' + EVENTS[ev].n);
  }
  function spawnTick(s, dt) {
    if (!s.pend || !s.pend.length) return;
    s.spawnT -= dt; const live = s.F.filter(f => f.team === 1 && !f.dead).length;
    if (s.spawnT > 0 || live >= 5 + s.n * 3) return;
    s.spawnT = .5 + s.rng() * .6;
    const u = s.pend.shift(), side = s.rng(), x = side < .55 ? AR.x1 - 10 : side < .8 ? AR.x0 + 10 : 60 + s.rng() * 200, y = side < .8 ? AR.y0 + 20 + s.rng() * (AR.y1 - AR.y0 - 40) : AR.y0 + 8;
    s.F.push(mkEnemy(s, u.id, s.queue.E, x, y, u.boss, u.elite)); emit(s, 'k', x, y, 2);
  }
  function makeOffers(s, f) { // tres botines para elegir al terminar la oleada
    const w = s.wave, rr = s.rng, tier = clamp((s.ct ? Math.floor((ctLevel(s, w) - 1) / 2.5) : Math.floor((w - 1) / 2)) + (rr() < .35 ? 1 : 0), 0, MAXTIER), out = [];
    out.push({ t: 'w', k: WEAPON_KINDS[Math.floor(rr() * WEAPON_KINDS.length)], q: tier });
    out.push({ t: 'g', k: GEAR_SLOTS[Math.floor(rr() * GEAR_SLOTS.length)], q: tier });
    out.push(rr() < .5 ? { t: 's', k: 'escudo', q: tier } : { t: 'g', k: GEAR_SLOTS[Math.floor(rr() * GEAR_SLOTS.length)], q: tier });
    return out;
  }
  function endWave(s) {
    s.phase = 'rest'; s.pt = 22; s.offers = {}; s.evt = null; restEvent(s);
    for (const f of players(s)) {
      if (f.dead) { f.dead = false; f.down = false; f.hp = f.maxHp * .5; f.st = 'idle'; }
      f.hp = Math.min(f.maxHp, f.hp + f.maxHp * .4); f.stam = f.maxSt; f.vx = f.vy = 0; f.atk = null; f.st = 'idle'; f.t = 0; f.blocking = false; f.inv = 0;
      s.offers[f.pid] = makeOffers(s, f);
    }
    for (const m of s.F) if (m.kind === 'm') { m.dead = false; m.hp = m.maxHp; m.st = 'idle'; m.atk = null; }
    s.pj = []; s.hz = []; emit(s, 'say', '¡Oleada ' + s.wave + ' superada!');
  }
  function restEvent(s) { // a veces pasa algo entre oleadas
    if (s.mode !== 'coop' || s.rng() > .4) return; const ps = players(s), k = Math.floor(s.rng() * 3);
    if (k === 0) { for (const f of ps) { f.hp = f.maxHp; f.stam = f.maxSt; } emit(s, 'say', '🧙 Un curandero os atiende: ¡vida completa!'); }
    else if (k === 1) { for (const f of ps) f.b.gold += Math.round((30 + 15 * s.wave) * goldMul(f.b)); emit(s, 'say', '💰 Encontráis un botín abandonado'); }
    else { for (const f of ps) gainXp(s, f, Math.round(xpNext(f.b.lvl) * .35)); emit(s, 'say', '🥋 Un veterano os entrena: ¡experiencia!'); }
  }
  function winCt(s) {
    const cp = {}; for (const f of players(s)) { cp[f.pid] = ctWin(f.b, s.ctId, s.L0, f.patron); f.hp = Math.min(f.maxHp, f.hp + f.maxHp * .4); }
    s.over = { win: true, ct: s.ctId, wave: s.wave, camp: cp }; emit(s, 'say', '¡CONTRATO CUMPLIDO!');
  }
  function bossAi(s, f, dt) { // furia por debajo del 40 % de vida y refuerzos de los jefes que llaman a los suyos
    if (!f.rage && f.hp < f.maxHp * .4) { f.rage = 1; f.spd *= 1.18; f.wuMul *= .85; emit(s, 't', f.x, f.y - 26, '¡Enfurece!', 4); }
    if (f.call && s.phase === 'fight') {
      f.callT -= dt; if (f.callT > 0) return; f.callT = 14;
      if (s.F.filter(x => x.team === 1 && !x.dead && x.eid === f.call).length >= 4 || !foeOk(f.call)) return;
      for (let i = 0; i < 2; i++) { const a = s.rng() * 6.283; s.F.push(mkEnemy(s, f.call, Math.max(1, (s.queue ? s.queue.E : f.lvl) - 1), clamp(f.x + Math.cos(a) * 24, AR.x0 + 6, AR.x1 - 6), clamp(f.y + Math.sin(a) * 24, AR.y0 + 6, AR.y1 - 6))); }
      emit(s, 't', f.x, f.y - 30, '¡Llama refuerzos!', 4);
    }
  }
  function gainXp(s, f, v) {
    const b = f.b; b.xp += v;
    while (b.xp >= xpNext(b.lvl)) { b.xp -= xpNext(b.lvl); b.lvl++; b.pts++; refresh(f); f.hp = Math.min(f.maxHp, f.hp + f.maxHp * .3); emit(s, 't', f.x, f.y - 24, '¡NIVEL ' + b.lvl + '!', 3); }
  }

  // ---------- combate ----------
  function stagger(f, d) { if (f.dead) return; f.st = 'stg'; f.t = 0; f.tmax = d; f.atk = null; f.blocking = false; f.vx = f.vy = 0; f.exposed = Math.max(f.exposed, d); }
  function hit(s, att, t, base, type, o) {
    o = o || {}; if (t.dead || s.over) return 0;
    if (t.inv > 0) { emit(s, 't', t.x, t.y - 14, 'ESQUIVA', 4); return 0; }
    if (t.d && t.d.esq && !o.env && s.rng() < t.d.esq) { emit(s, 't', t.x, t.y - 14, 'ESQUIVA', 4); return 0; }
    const ang = Math.atan2(att.y - t.y, att.x - t.x), front = Math.abs(angDiff(t.face, ang)) < 1.2, back = Math.abs(angDiff(t.face + Math.PI, ang)) < 1;
    const pl = t.kind === 'p', tags = []; let m = 1, big = false, col = pl ? 1 : 0;
    if (!o.env) {
      if (pl && t.blocking && front && t.blk > 0) {
        if (t.blockT < .16 && att.hp !== undefined) { stagger(att, .9); att.exposed = 1.1; t.stam = Math.min(t.maxSt, t.stam + 15); emit(s, 't', t.x, t.y - 14, '¡PARADA!', 4, 1); emit(s, 'ring', t.x, t.y, 12, 4); return 0; }
        const cost = Math.min(45, 10 + base / t.maxHp * 40 + 8);
        if (t.stam >= cost) { t.stam -= cost; t.sdel = .7; m *= 1 - t.blk; tags.push('BLOQUEO'); col = 5; } else { t.stam = 0; stagger(t, .6); tags.push('GUARDIA ROTA'); }
      } else if (t.shielded && front && (t.st === 'idle' || t.st === 'wu')) {
        m *= 1 - t.blk * (type === 'cont' ? .6 : 1); tags.push('ESCUDO'); col = 5; if (type === 'cont') { stagger(t, .5); tags.push('¡GUARDIA ROTA!'); }
      }
      if (back && !o.proj) { m *= pl ? 1.5 : 2.2; tags.push('ESPALDA'); col = 2; big = true; }
      if (t.st === 'rec' || t.st === 'stg' || t.exposed > 0) { m *= pl ? 1.3 : 1.8; tags.push('EXPUESTO'); if (!pl) col = 3; big = true; }
    }
    const r = t.res[type] === undefined ? 1 : t.res[type]; m *= r; if (r >= 1.3) tags.push('DÉBIL'); else if (r <= .6) tags.push('RESISTE');
    m *= 1 - (o.env ? t.prot * .5 : t.prot) * (att.d && att.d.cert ? 1 - att.d.cert : 1);
    const dmg = Math.max(.5, base * m);
    t.hp -= dmg; t.flash = .12; t.by = att.from || att; att.dealt = (att.dealt || 0) + dmg; t.taken = (t.taken || 0) + dmg;
    if (att.d && att.d.vida) att.hp = Math.min(att.maxHp, att.hp + dmg * att.d.vida);
    if (!o.env) { const k = Math.min(130, Math.max(30, dmg / t.maxHp * 260)) * (t.big ? .4 : 1); t.kx -= Math.cos(ang) * k; t.ky -= Math.sin(ang) * k; }
    if (dmg >= t.maxHp * .22 && !tags.includes('BLOQUEO') && !o.env) stagger(t, .4);
    emit(s, 'd', t.x, t.y - 10, Math.round(dmg), col, big ? 1 : 0, tags.filter(x => x !== 'BLOQUEO').slice(0, 2).join(' '));
    if (t.d && t.d.espinas && o.melee && att.hp > 0) { att.hp -= dmg * t.d.espinas; }
    if (t.d && t.d.contra && o.melee && t.hp > 0 && t.ctr <= 0 && !t.dead && att.hp > 0 && Math.hypot(att.x - t.x, att.y - t.y) < (t.d.reach || 24) + att.r + 6) { t.ctr = 2.5; hit(s, t, att, t.dmg * t.d.contra * .5, t.type, { env: true }); emit(s, 't', t.x, t.y - 22, '¡CONTRA!', 4); }
    if (att.d && !o.env && t.hp > 0) { // veneno, quemadura y hielo (v3.39.1)
      const dd = att.d, dx = Math.max(dd.veneno || 0, dd.fuego || 0);
      if (dx) { const dps = Math.min(dmg * dx * .8, t.maxHp * .03); if (!t.dot || t.dot.t <= 0 || dps >= t.dot.dps) t.dot = { dps, t: 3, by: att.from || att, fire: !(dd.veneno >= dd.fuego), acc: 0 }; else t.dot.t = 3; }
      if (dd.hielo && s.rng() < dd.hielo) t.slow = 2;
    }
    if (t.hp <= 0) kill(s, t, att);
    return dmg;
  }
  function kill(s, t, att) {
    t.dead = true; t.dtime = s.t; t.hp = 0; t.st = 'dead'; t.vx = t.vy = 0; t.blocking = false; emit(s, 'k', t.x, t.y, 1);
    if (t.kind === 'p') { t.down = true; const ka = att && (att.kind === 'p' ? att : att.kind === 'm' ? players(s).find(p => p.pid === att.own) : null); if (ka) ka.kills++; return; }
    if (t.kind === 'm') return;
    if (s.onKill) return s.onKill(s, t, att);
    s.kills++; const k = att && (att.kind === 'p' ? att : att.kind === 'm' ? players(s).find(p => p.pid === att.own) : null); if (k) k.kills++;
    for (const f of players(s)) if (!f.dead) { gainXp(s, f, t.xpv * (f === k ? 1 : .35)); f.b.gold += Math.round(t.xpv * (f === k ? .9 : .45) * goldMul(f.b)); }
  }
  function arc(s, f, a, dmg) {
    let any = false;
    for (const t of s.F) {
      if (t.dead || t.team === f.team || f.hit.has(t) || (s.nohit && s.nohit(f, t))) continue;
      const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy);
      if (d - t.r > a.range + 1) continue;
      if (Math.abs(angDiff(f.face, Math.atan2(dy, dx))) > (a.arc || 100) * Math.PI / 360 + Math.atan2(t.r, Math.max(d, 1))) continue;
      f.hit.add(t); any = true; hit(s, f, t, dmg * bonus(s, f, t), f.type, { melee: 1 });
    }
    return any;
  }
  function bonus(s, f, t) { // bonos de clase y habilidades del atacante
    if (!f.d) return 1; let m = 1; const d = f.d;
    if (d.exe && t.hp < t.maxHp * .5) m += d.exe; if (d.vsCre && t.kind === 'e') m += d.vsCre;
    if (d.first && f.since > 3.5) m += d.first;
    let au = 0; for (const p of players(s)) if (p !== f && !p.dead && p.team === f.team && p.d && p.d.aura && Math.hypot(p.x - f.x, p.y - f.y) < 80) au += p.d.aura;
    if (au) m += Math.min(.25, au * 2);
    if (f.emb > 0) { m += d.emb; f.emb = 0; }
    return m;
  }
  function aoe(s, f, cx, cy, rad, dmg) { for (const t of s.F) if (!t.dead && t.team !== f.team && !f.hit.has(t) && !(s.nohit && s.nohit(f, t)) && Math.hypot(t.x - cx, t.y - cy) <= rad + t.r * .6) { f.hit.add(t); hit(s, f, t, dmg, f.type, { env: true }); } }
  function onAct(s, f, a) {
    const dmg = f.dmg * (a.dm || 1), k = a.k; f.since = 0;
    if (k === 'swing') { arc(s, f, a, dmg); emit(s, 'a', f.x, f.y, f.face, a.range, a.arc || 100, f.team === 0 ? 0 : 1); if (f.d && f.d.dbl && !f.dbl2) f.dbl2 = .16; }
    else if (k === 'shoot') { const c = Math.cos(f.face), si = Math.sin(f.face), sp = f.kind === 'p' ? (f.d.wp.rng > 200 ? 260 : 190) : 150; s.pj.push({ x: f.x + c * 6, y: f.y + si * 6, vx: c * sp, vy: si * sp, team: f.team, dmg: dmg * bonus(s, f, { hp: 1, maxHp: 1, kind: 'e' }), life: f.kind === 'p' ? Math.max(.6, a.range / sp + .2) : 2.2, type: f.type, from: f, mag: f.d && f.d.wp.mag ? 1 : 0 }); emit(s, 's', 'shoot'); }
    else if (k === 'slam' || k === 'spin') { const cx = k === 'slam' ? f.x + Math.cos(f.face) * a.range * .75 : f.x, cy = k === 'slam' ? f.y + Math.sin(f.face) * a.range * .75 : f.y; aoe(s, f, cx, cy, a.rad, dmg); emit(s, 'ring', cx, cy, a.rad, 0); }
  }
  function startAtk(s, f, a, T) {
    f.atk = a; f.st = 'wu'; f.t = 0; f.tmax = a.wu * (f.wuMul || 1); f.hit = new Set(); f.locked = false; f.vx = f.vy = 0;
    if (f.kind === 'p') { f.stam = Math.max(0, f.stam - f.stc); f.sdel = .5; }
    if (a.k === 'pillar' && T) s.hz.push({ k: 'pillar', x: T.x, y: T.y, r: a.rad, t: 0, warn: f.tmax + .3, act: .3, dmg: f.dmg * (a.dm || 1), from: f, fired: false });
    if (a.k === 'charge' || a.k === 'spin') emit(s, 't', f.x, f.y - 18, '¡!', 1);
  }
  function stepState(s, f, dt) {
    if (f.st === 'idle' || f.st === 'dead') return;
    f.t += dt; const a = f.atk;
    if (!a && (f.st === 'wu' || f.st === 'act')) { f.st = 'idle'; f.t = 0; return; }
    if (f.st === 'wu') {
      if (f.kind !== 'p') { const T = nearest(s, f); if (T && !f.locked) { if (f.t < f.tmax * .5) f.face = turnTo(f.face, Math.atan2(T.y - f.y, T.x - f.x), f.turn * 1.4 * dt); else f.locked = true; } }
      if (f.t >= f.tmax) { f.st = 'act'; f.t = 0; f.tmax = a.act || .1; onAct(s, f, a); }
    } else if (f.st === 'act') {
      if (a && (a.k === 'lunge' || a.k === 'charge')) { const sp = a.dist / f.tmax; f.vx = Math.cos(f.face) * sp; f.vy = Math.sin(f.face) * sp; for (const t of s.F) if (!t.dead && t.team !== f.team && !f.hit.has(t) && !(s.nohit && s.nohit(f, t)) && Math.hypot(t.x - f.x, t.y - f.y) < f.r + t.r + 3) { f.hit.add(t); hit(s, f, t, f.dmg * (a.dm || 1), f.type, { melee: 1 }); } }
      if (f.t >= f.tmax) { f.st = 'rec'; f.t = 0; f.tmax = a ? a.rec : .3; f.vx = f.vy = 0; }
    } else if (f.st === 'rec') {
      if (f.dbl2 > 0) { f.dbl2 -= dt; if (f.dbl2 <= 0 && f.atk && f.atk.k === 'swing') { f.hit = new Set(); arc(s, f, f.atk, f.dmg * .6); emit(s, 'a', f.x, f.y, f.face, f.atk.range, f.atk.arc || 100, 0); } }
      if (f.t >= f.tmax) { f.st = 'idle'; f.t = 0; f.atk = null; f.cdt = f.kind !== 'p' ? .2 + s.rng() * .4 : .05; }
    } else if (f.st === 'roll') { if (f.t >= f.tmax) { f.st = 'idle'; f.t = 0; f.vx = f.vy = 0; f.emb = f.d && f.d.emb ? .9 : 0; } }
    else if (f.st === 'stg') { if (f.t >= f.tmax) { f.st = 'idle'; f.t = 0; f.cdt = Math.max(f.cdt, .15); } }
  }
  function playerCtl(s, f, i, dt) {
    const can = f.st === 'idle', mv = (f.st === 'stg' || f.st === 'roll') ? 0 : can ? (f.blocking ? .55 : 1) : f.st === 'act' ? .15 : .4;
    if (i.aim != null && (can || f.st === 'wu' || f.st === 'rec')) f.face = i.aim;
    f.blocking = !!(i.block && f.blk > 0 && can && f.stam > 4); f.blockT = f.blocking ? f.blockT + dt : 0;
    const ml = Math.hypot(i.mx || 0, i.my || 0);
    if (mv > 0 && ml > .05) { f.vx = i.mx / Math.max(1, ml) * f.spd * mv * (f.slow > 0 ? .6 : 1); f.vy = i.my / Math.max(1, ml) * f.spd * mv * (f.slow > 0 ? .6 : 1); } else if (f.st !== 'roll') { f.vx = f.vy = 0; }
    f.buf.a = i.atk ? .2 : Math.max(0, f.buf.a - dt); f.buf.d = i.dodge ? .2 : Math.max(0, f.buf.d - dt);
    if (i.summon && can) summon(s, f);
    if (!can) return;
    if (f.buf.d > 0 && f.stam >= 22) {
      let dx = i.mx || 0, dy = i.my || 0; const l = Math.hypot(dx, dy);
      if (l < .05) { dx = -Math.cos(f.face); dy = -Math.sin(f.face); } else { dx /= l; dy /= l; }
      f.st = 'roll'; f.t = 0; f.tmax = .3; f.vx = dx * 175; f.vy = dy * 175; f.inv = .24; f.stam -= 22; f.sdel = .5; f.buf.d = 0; f.blocking = false; emit(s, 's', 'roll'); return;
    }
    if (f.buf.a > 0 && f.stam >= f.stc * .6) { startAtk(s, f, f.atks[0], null); f.buf.a = 0; f.blocking = false; }
  }
  function ai(s, f, dt) {
    if (f.st !== 'idle') { if (f.st !== 'act') f.vx = f.vy = 0; return; }
    const T = nearest(s, f); if (!T) { f.vx = f.vy = 0; return; }
    f.cdt -= dt;
    const dx = T.x - f.x, dy = T.y - f.y, d = Math.hypot(dx, dy) || .01, ang = Math.atan2(dy, dx), ux = dx / d, uy = dy / d;
    f.face = turnTo(f.face, ang, f.turn * dt);
    if (f.cdt <= 0 && Math.abs(angDiff(f.face, ang)) < .6) { const ok = f.atks.filter(a => d <= a.range + T.r); if (ok.length) { startAtk(s, f, ok[Math.floor(s.rng() * ok.length)], T); return; } }
    const keep = f.ranged ? 92 : f.atks[0].range * .75 + T.r; let mx, my;
    if (f.ranged && d < keep * .6) { mx = -ux; my = -uy; } else if (d > keep + 3) { mx = ux; my = uy; }
    else { f.sw -= dt; if (f.sw <= 0) { f.sd = -f.sd; f.sw = .8 + s.rng() * 1.4; } mx = -uy * f.sd * .6; my = ux * f.sd * .6; if (!f.ranged && d < keep * .6) { mx -= ux * .4; my -= uy * .4; } }
    f.vx = mx * f.spd * (f.slow > 0 ? .6 : 1); f.vy = my * f.spd * (f.slow > 0 ? .6 : 1);
  }
  function physics(s, dt) {
    const Aa = s.F.filter(f => !f.dead), k = Math.exp(-10 * dt), AR = s.AR || AR0;
    for (const f of Aa) { f.x += (f.vx + f.kx) * dt; f.y += (f.vy + f.ky) * dt; f.kx *= k; f.ky *= k; f.x = clamp(f.x, AR.x0 + f.r, AR.x1 - f.r); f.y = clamp(f.y, AR.y0 + f.r, AR.y1 - f.r); }
    for (let i = 0; i < Aa.length; i++) for (let j = i + 1; j < Aa.length; j++) {
      const a = Aa[i], b = Aa[j]; if (a.st === 'roll' || b.st === 'roll') continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, m = a.r + b.r - d;
      if (m > 0) { const px = dx / d * m * .5, py = dy / d * m * .5; a.x -= px; a.y -= py; b.x += px; b.y += py; }
    }
  }
  function hazards(s, dt) {
    for (const h of s.hz) { h.t += dt; if (h.t >= h.warn && !h.fired) { h.fired = true; for (const t of s.F) if (!t.dead && t.team !== h.from.team && !(s.nohit && s.nohit(h.from, t)) && Math.hypot(t.x - h.x, t.y - h.y) <= h.r + t.r * .6) hit(s, h.from, t, h.dmg, 'fuego', { env: true }); emit(s, 'ring', h.x, h.y, h.r, 2); } }
    s.hz = s.hz.filter(h => h.t < h.warn + h.act);
  }
  function projectiles(s, dt) {
    for (const p of s.pj) {
      const AR = s.AR || AR0; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.x < AR.x0 || p.x > AR.x1 || p.y < AR.y0 || p.y > AR.y1) p.life = 0;
      for (const t of s.F) { if (t.dead || t.team === p.team || t.inv > 0 || Math.hypot(t.x - p.x, t.y - p.y) >= t.r + 2 || (s.nohit && p.from && s.nohit(p.from, t, p))) continue; hit(s, { x: p.x - p.vx * .02, y: p.y - p.vy * .02, team: p.team, hp: undefined, d: p.from && p.from.d, kind: p.from && p.from.kind, from: p.from }, t, p.dmg, p.type, { proj: 1 }); p.life = 0; break; }
    }
    s.pj = s.pj.filter(p => p.life > 0);
  }
  function passive(s, f, dt) { // regeneración, curación de aliados (médico) y recuperación de aguante
    f.since += dt; if (f.sumCd > 0) f.sumCd -= dt; f.exposed = Math.max(0, f.exposed - dt); f.inv = Math.max(0, f.inv - dt); f.flash = Math.max(0, f.flash - dt); f.ctr = Math.max(0, f.ctr - dt);
    if (f.slow > 0) f.slow -= dt;
    if (f.dot && !f.dead) {
      const dt0 = f.dot, x = dt0.dps * dt; f.hp -= x; dt0.t -= dt; dt0.acc += x; f.taken = (f.taken || 0) + x; if (dt0.by) dt0.by.dealt = (dt0.by.dealt || 0) + x;
      if (dt0.acc >= Math.max(2, f.maxHp * .01)) { emit(s, 'd', f.x, f.y - 10, Math.round(dt0.acc), dt0.fire ? 3 : 5, 0, dt0.fire ? 'QUEMA' : 'VENENO'); dt0.acc = 0; }
      if (f.hp <= 0) { f.dot = null; kill(s, f, dt0.by); return; } if (dt0.t <= 0) f.dot = null;
    }
    if (f.kind !== 'p') return;
    if (f.sdel > 0) f.sdel -= dt; else f.stam = Math.min(f.maxSt, f.stam + 32 * dt * (f.blocking ? .3 : 1));
    if (f.d.regen) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * f.d.regen * dt);
    if (f.d.heal) for (const a of s.F) if (a !== f && !a.dead && a.team === f.team && a.kind === 'p' && Math.hypot(a.x - f.x, a.y - f.y) < 56) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * f.d.heal * dt);
  }

  // ---------- paso de simulación ----------
  function step(s, inps, dt) {
    s.t += dt; s.ev = s.ev.length > 200 ? [] : s.ev;
    if (s.over) return;
    if (s.phase === 'intro') { s.pt -= dt; if (s.pt <= 0) { if (s.mode === 'coop') startWave(s); else if (s.mode === 'torneo' && !s.br.m) tourNext(s); else { s.phase = 'fight'; s.mt = 0; emit(s, 'say', '¡PELEA!'); } } return; }
    if (s.phase === 'rest') { s.pt -= dt; for (const f of players(s)) passive(s, f, dt); if (s.pt <= 0) startWave(s); return; }
    if (s.phase === 'between') { s.pt -= dt; if (s.pt <= 0) { if (s.mode === 'torneo') tourNext(s); else { s.round++; placeFfa(s); s.phase = 'intro'; s.pt = 2.5; s.pj = []; } } return; }
    for (const f of s.F) {
      if (f.dead) continue; passive(s, f, dt);
      stepState(s, f, dt); if (f.dead) continue;
      if (f.boss && f.kind === 'e') bossAi(s, f, dt);
      if (f.kind === 'p') playerCtl(s, f, (inps && inps[f.pid]) || {}, dt); else ai(s, f, dt);
    }
    if (s.phase === 'fight') { const ar = ARENAS[s.arena]; if (ar && ar.trap && (s.mode !== 'torneo' || s.br.m)) trapTick(s, dt, ar.trap); else if (s.evt === 'lluvia') trapTick(s, dt, STORM); }
    physics(s, dt); hazards(s, dt); projectiles(s, dt);
    if (s.mode === 'coop') {
      spawnTick(s, dt);
      if (!alivePl(s).length) { s.over = { win: false, wave: s.wave }; emit(s, 'say', 'HAN CAÍDO'); return; }
      if (s.phase === 'fight' && (!s.pend || !s.pend.length) && !s.F.some(f => f.team === 1 && !f.dead)) { if (s.ct && s.wave >= s.ct.waves) winCt(s); else endWave(s); }
    } else if (s.mode === 'torneo') tourCheck(s, dt);
    else {
      const al = alivePl(s);
      if (al.length <= 1) { if (al[0]) s.score[al[0].pid]++; emit(s, 'say', al[0] ? '¡' + al[0].name + ' gana la ronda!' : 'Empate'); s.phase = 'between'; s.pt = 3; if (al[0] && s.score[al[0].pid] >= 3) s.over = { win: true, winner: al[0].pid, scores: s.score }; }
    }
    s.F = s.F.filter(f => !(f.dead && f.kind !== 'p' && s.t - f.dtime > 2));
  }
  // ---------- torneo: eliminatorias 1 contra 1 ----------
  function tourNext(s) {
    const br = s.br;
    if (!br.queue.length) {
      if (br.alive.length <= 1) { br.champ = br.alive[0]; const n = s.n, ch = s.F.find(f => f.pid === br.champ), prize = Math.round(40 * n * S(br.lv) + 60); if (ch) { ch.b.gold += prize; ch.b.tr = (ch.b.tr || 0) + 1; } s.over = { win: true, winner: br.champ, prize, tour: true }; emit(s, 'say', '¡' + (ch ? ch.name : '?') + ' es el campeón!'); return; }
      br.round++; const ids = br.alive.slice(); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(s.rng() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      for (let i = 0; i < ids.length; i += 2) br.queue.push(ids[i + 1] === undefined ? [ids[i]] : [ids[i], ids[i + 1]]);
      emit(s, 'say', br.alive.length === 2 ? '¡LA FINAL!' : 'Ronda ' + br.round);
    }
    const m = br.queue.shift(); br.m = m;
    if (m.length === 1) { br.m = null; emit(s, 't', 160, 90, s.F.find(f => f.pid === m[0]).name + ' pasa de ronda', 3); return tourNext(s); }
    s.F = s.F.filter(f => f.kind === 'p'); s.pj = []; s.hz = [];
    for (const f of players(s)) { const on = m.includes(f.pid), i = m.indexOf(f.pid); f.wait = !on; f.dead = !on; f.down = false; f.hp = f.maxHp; f.stam = f.maxSt; f.st = on ? 'idle' : 'dead'; f.atk = null; f.vx = f.vy = f.kx = f.ky = 0; f.blocking = false; f.inv = 0; f.exposed = 0;
      if (on) { f.x = i ? 250 : 70; f.y = 100; f.face = i ? Math.PI : 0; } else { f.x = -50; f.y = -50; } }
    s.phase = 'intro'; s.pt = 2.5; s.mt = 0;
  }
  function tourCheck(s, dt) {
    const br = s.br; if (!br.m) return; s.mt = (s.mt || 0) + dt;
    const a = s.F.find(f => f.pid === br.m[0]), b = s.F.find(f => f.pid === br.m[1]); let w = null, l = null;
    if (a.dead || b.dead) { w = a.dead ? b : a; l = a.dead ? a : b; } else if (s.mt > 75) { w = a.hp / a.maxHp >= b.hp / b.maxHp ? a : b; l = w === a ? b : a; emit(s, 't', 160, 80, '¡Tiempo! Gana por vida', 3); }
    if (!w) return;
    br.alive = br.alive.filter(p => p !== l.pid); br.hist.push([br.round, w.pid, l.pid]); br.m = null; s.score[w.pid]++; emit(s, 'say', '¡' + w.name + ' vence a ' + l.name + '!');
    s.phase = 'between'; s.pt = 3; w.hp = Math.max(w.hp, w.maxHp * .6);
  }
  // ---------- inventario, tienda y subclase (funciones puras sobre la ficha del gladiador) ----------
  const price = o => Math.round(30 * Math.pow(1 + o.q, 2.2) * (o.t === 'w' ? 1.3 : o.t === 'a' ? 1.6 : 1));
  const sellPrice = o => Math.round(price(o) * .4);
  const twoH = b => !!(WP[b.w.k].two || WP[b.w.k].rng);
  function shopOffers(b, seed) {
    if (!b.shop || b.shop.seed !== seed) b.shop = { seed, bought: [] };
    const rr = mulberry((seed * 2654435761 + b.lvl * 97) | 0 || 1), mq = clamp(Math.floor(b.lvl / 5) + 1, 1, MAXTIER), out = [];
    const q = () => clamp(Math.floor(rr() * (mq + 1)), 0, mq);
    for (let i = 0; i < 3; i++) out.push({ t: 'w', k: WEAPON_KINDS[Math.floor(rr() * WEAPON_KINDS.length)], q: q() });
    for (let i = 0; i < 2; i++) out.push({ t: 'g', k: GEAR_SLOTS[Math.floor(rr() * GEAR_SLOTS.length)], q: q() });
    out.push({ t: 's', k: 'escudo', q: q() });
    const pm = RANK_PRICE[camp(b).rk]; return out.map((o, i) => Object.assign(o, { i, p: Math.round(price(o) * pm), gone: b.shop.bought.includes(i) }));
  }
  function buyItem(b, seed, i) {
    const o = shopOffers(b, seed)[i | 0]; if (!o) return 'No válido'; if (o.gone) return 'Ya lo compraste';
    if (b.gold < o.p) return 'No te alcanza el oro'; if (b.inv.length >= MAXINV) return 'Mochila llena: vende algo';
    b.gold -= o.p; b.shop.bought.push(o.i); b.inv.push({ t: o.t, k: o.k, q: o.q }); return null;
  }
  function equipItem(b, i) {
    const o = b.inv[i | 0]; if (!o) return 'No válido';
    if (o.t === 'w') { const old = b.w; b.w = mkItem(o.k, o.q); b.inv.splice(i, 1); b.inv.push({ t: 'w', k: old.k, q: old.t }); if (twoH(b) && b.sh !== null && b.sh >= 0) { b.inv.push({ t: 's', k: 'escudo', q: b.sh }); } b.sh = twoH(b) ? null : (b.sh === null ? -1 : b.sh); }
    else if (o.t === 'g') { const old = b.g[o.k]; b.g[o.k] = o.q; b.inv.splice(i, 1); if (old >= 0) b.inv.push({ t: 'g', k: o.k, q: old }); }
    else if (o.t === 'a') { const d = ACC[o.k]; if (!d) return 'No válido'; b.ac = b.ac || { anillo: null, amuleto: null, talisman: null }; const old = b.ac[d.s]; b.ac[d.s] = { k: o.k, q: o.q }; b.inv.splice(i, 1); if (old) b.inv.push({ t: 'a', k: old.k, q: old.q }); }
    else if (o.t === 's') { if (twoH(b)) return 'Tu arma necesita las dos manos'; const old = b.sh; b.sh = o.q; b.inv.splice(i, 1); if (old !== null && old >= 0) b.inv.push({ t: 's', k: 'escudo', q: old }); }
    return null;
  }
  const better = (b, o) => o.t === 'a' ? !!ACC[o.k] && !(b.ac && b.ac[ACC[o.k].s]) : o.t === 'w' ? o.q > b.w.t : o.t === 'g' ? o.q > b.g[o.k] : !twoH(b) && o.q > (b.sh === null ? -1 : b.sh);
  function giveLoot(b, o) { // el botín entra en la mochila y se equipa solo si mejora lo que llevas
    if (b.inv.length >= MAXINV) { b.gold += sellPrice(o); return; } b.inv.push({ t: o.t, k: o.k, q: o.q }); if (better(b, o)) equipItem(b, b.inv.length - 1);
  }
  function sellItem(b, i) { const o = b.inv[i | 0]; if (!o) return 'No válido'; b.gold += sellPrice(o); b.inv.splice(i, 1); return null; }
  function chooseSub(b, id) {
    const c = SH.CLASSES[b.cls]; if (b.lvl < SUBLV) return 'La subclase se elige al nivel ' + SUBLV; if (b.sub) return 'Ya tienes subclase'; if (!c || !c.sub || !c.sub[id]) return 'No válido';
    b.sub = id; return null;
  }
  function respecBuild(b) { // devuelve los puntos y la subclase por oro
    const cost = 60 * b.lvl; if (b.gold < cost) return 'Cuesta ' + cost + ' de oro'; let n = 0; for (const k in b.sk) n += b.sk[k]; if (!n && !b.sub) return 'No hay nada que reiniciar';
    b.gold -= cost; b.pts += n; b.sk = {}; b.sub = null; return null;
  }
  function campSummary(b) {
    const c = camp(b);
    return { cmp: (c.cmp || []).map(id => ({ id, n: COMPS[id].n, e: COMPS[id].e })), cmax: maxComps(b), hire: c.rk >= 2 ? Object.keys(COMPS).map(id => Object.assign({ id, p: compCost(b, id) }, COMPS[id])) : [], rk: c.rk, rn: RANKS[c.rk], pm: RANK_PRICE[c.rk], conq: c.conq.length, gm: goldMul(b), cts: CT_ORDER.filter(id => id !== 'fosos' || c.rk === 0).map(id => { const t = CONTRACTS[id]; return { id, n: t.n, e: t.e, d: t.d, waves: t.waves, rk: t.rk, ok: ctOk(b, id), done: c.done[id] || 0, conq: !!(t.conq && c.conq.includes(id)), prize: ctPrize(t, b.lvl) }; }) };
  }
  function summary(b, seed) {
    const c = SH.CLASSES[b.cls] || {}, d = derive(b);
    return { cls: b.cls, sub: b.sub, lvl: b.lvl, xp: b.xp, xpn: xpNext(b.lvl), pts: b.pts, gold: b.gold, tr: b.tr || 0, sk: b.sk, w: b.w, sh: b.sh, g: b.g, ac: b.ac, inv: b.inv, shop: shopOffers(b, seed), sublv: SUBLV, subs: c.sub ? Object.keys(c.sub).map(k => ({ id: k, n: c.sub[k].n, e: c.sub[k].e, d: c.sub[k].d })) : [], sums: sumsOf(b.cls), respec: 60 * b.lvl, camp: campSummary(b),
      st: { hp: Math.round(d.mhp), dmg: Math.round(d.dmg), prot: Math.round(d.prot * 100), spd: Math.round(d.spd) } };
  }
  function loadBuild(o) { // ficha guardada en la cuenta → ficha válida (nunca se confía en lo guardado)
    if (!o || typeof o !== 'object' || !CLS.includes(o.cls)) return null; const b = newBuild(o.cls, o.w && WP[o.w.k] ? o.w.k : 'espada'), n = (v, lo, hi) => clamp(+v || 0, lo, hi);
    b.lvl = Math.floor(n(o.lvl, 1, 1000)); b.xp = n(o.xp, 0, 1e9); b.pts = Math.floor(n(o.pts, 0, 2000)); b.gold = Math.floor(n(o.gold, 0, 1e9)); b.tr = Math.floor(n(o.tr, 0, 1e6));
    b.w = mkItem(b.w.k, n(o.w && o.w.t, 0, MAXTIER)); b.sk = {}; for (const k of SKILL_ON) if (o.sk && o.sk[k]) b.sk[k] = Math.floor(n(o.sk[k], 0, capOf(k)));
    b.sh = o.sh === null || o.sh === undefined ? null : Math.floor(n(o.sh, -1, MAXTIER)); if (twoH(b)) b.sh = null; else if (b.sh === null) b.sh = -1;
    for (const k of GEAR_SLOTS) b.g[k] = Math.floor(n(o.g && o.g[k], -1, MAXTIER));
    const c = SH.CLASSES[b.cls]; if (o.sub && c.sub && c.sub[o.sub] && b.lvl >= SUBLV) b.sub = o.sub;
    b.inv = (Array.isArray(o.inv) ? o.inv : []).slice(0, MAXINV).filter(x => x && ['w', 'g', 's', 'a'].includes(x.t) && (x.t === 'w' ? WP[x.k] : x.t === 'g' ? GEAR[x.k] : x.t === 'a' ? ACC[x.k] : x.k === 'escudo')).map(x => ({ t: x.t, k: x.k, q: Math.floor(n(x.q, 0, MAXTIER)) }));
    b.ac = { anillo: null, amuleto: null, talisman: null }; for (const sl of ACC_SLOTS) { const a = o.ac && o.ac[sl]; if (a && ACC[a.k] && ACC[a.k].s === sl) b.ac[sl] = { k: a.k, q: Math.floor(n(a.q, 0, MAXTIER)) }; }
    loadCamp(o, b); return b;
  }
  const saveBuild = b => JSON.parse(JSON.stringify({ cls: b.cls, sub: b.sub, lvl: b.lvl, xp: b.xp, pts: b.pts, gold: b.gold, tr: b.tr || 0, sk: b.sk, w: b.w, sh: b.sh, g: b.g, ac: b.ac, inv: b.inv, camp: camp(b) }));
  // ---------- elecciones entre oleadas ----------
  function spendB(b, k) {
    if (!SKILL_ON.includes(k)) return 'No válido'; if (b.pts <= 0) return 'No tienes puntos'; if ((b.sk[k] || 0) >= capOf(k)) return 'Esa habilidad ya está al máximo';
    b.sk[k] = (b.sk[k] || 0) + 1; b.pts--; return null;
  }
  function spend(s, pid, k) { const f = players(s).find(x => x.pid === pid); if (!f) return 'No válido'; const r = spendB(f.b, k); if (!r) refresh(f); return r; }
  function takeLoot(s, pid, i) {
    const f = players(s).find(x => x.pid === pid), of = s.offers[pid]; if (!f || s.phase !== 'rest' || !of || !of[i]) return 'No válido';
    giveLoot(f.b, of[i]); s.offers[pid] = null; refresh(f); return null;
  }
  const label = o => o && o.t === 'a' && ACC[o.k] ? ACC[o.k].n + ' de ' + TIERS[o.q].n : o ? (o.t === 'w' ? (SH.KINDS[o.k] ? SH.KINDS[o.k].n : o.k) : o.t === 's' ? 'Escudo' : (SH.KINDS[o.k] ? SH.KINDS[o.k].n : o.k)) + ' de ' + TIERS[o.q].n : '';
  return { ACC, ACC_SLOTS, accVal, accF, _i: { bossAi, fstate, mkPlayer, mkEnemy, mkMinion, stepState, playerCtl, ai, passive, hazards, projectiles, emit, gainXp, nearest, mulberry, summon, clamp, angDiff, kill }, camp, COMPS, hireComp, fireComp, maxComps, compCost, ARENAS, EVENTS, RANKS, CONTRACTS, CT_ORDER, ctOk, ctWin, campSummary, spendB, price, sellPrice, shopOffers, buyItem, equipItem, sellItem, chooseSub, respecBuild, summary, loadBuild, saveBuild, giveLoot, SUBLV, MAXINV, sumsOf, SKILL_TXT, W, H, AR, WP, WEAPON_KINDS, GEAR, GEAR_SLOTS, TIERS, CLS, SKILL_ON, TYPES, FOES, BOSS, BOSS_ORDER, S, xpNext, create, step, newBuild, derive, refresh, spend, takeLoot, label, capOf, mkEnemy, hit, players, alivePl, mkItem, enemyLevel, r1 };
});
