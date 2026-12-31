/* Aventura de almas — sprites de 16×16 compartidos (v1.84). Copia de la sección de sprites de index.html para que el Duelo use los mismos dibujos.
   Si cambias un sprite en index.html, regenera este archivo (tools/mksprites.js). */
window.ADA_SPR = (function () {
const SPR = {};
// v1.65: bestiario de la Ciudadela. Cada criatura reutiliza la forma de un sprite base con otros colores (b: base, d: colores, s: tamaño)
SPR.slime = [
'................',
'................',
'................',
'.....kkkkkk.....',
'....kwwwwwwk....',
'...kwxxwwwwwk...',
'..kwwxwwwwwwwk..',
'..kwwwwwwwwwwk..',
'.kwwwkwwwwkwwwk.',
'.kwwwkwwwwkwwwk.',
'.kwwwwwwwwwwwwk.',
'.kwwwwkkkkwwwwk.',
'..kwwwwwwwwwwk..',
'...kkkkkkkkkk...',
'................',
'................'
];
SPR.hongo = [
'................',
'.....kkkkkk.....',
'...kkrrrrrrkk...',
'..krrwwrrrrrrk..',
'.krrwwrrrrwwrrk.',
'.krrrrrrrrwwrrk.',
'.krrrrrrrrrrrrk.',
'..kkkkkkkkkkkk..',
'.....kxxxxk.....',
'.....kxxxxk.....',
'.....kxkkxk.....',
'.....kxxxxk.....',
'....kxxxxxxk....',
'....kkkkkkkk....',
'................',
'................'
];
const CRE_LOOK = {
  dragon: { b: 'dragon', s: 1.4 }, // v1.82: más imponentes (algo más de una casilla)
  hidra: { b: 'hidra', s: 1.3 },
  lgris: { b: 'lobo', d: { m: '#7d8189', w: '#d8dae0', d: '#4f525a' } },
  linv: { b: 'lobo', d: { m: '#e6f0fa', w: '#9fd8f5', d: '#a9bfd4', k: '#2c4a66' } },
  lsomb: { b: 'lobo', d: { m: '#2c2a3c', w: '#b04bd6', d: '#1c1a28', k: '#0b0912' } },
  lceniza: { b: 'lobo', d: { m: '#5a4a44', w: '#ff8a2c', d: '#ff4a1c', k: '#1a0f0c' } },
  lespec: { b: 'lobo', d: { m: '#8fe3d8', w: '#eafffb', d: '#5bb8ae', k: '#2d6f6a' } },
  lhierro: { b: 'lobo', d: { m: '#8c96a6', w: '#e4ecf6', d: '#59627a', k: '#262b38' } },
  alfa: { b: 'lobo', s: 1.25, d: { m: '#8a1f26', w: '#ffd2c8', d: '#5a1218', k: '#1a0508' } },
  mantis: { b: 'escorpion', d: { o: '#6cc24a', S: '#d8f2a8' } },
  escarab: { b: 'tortuga', d: { E: '#2b3f8a', e: '#4f6fd0', S: '#c9d2ee' } },
  avispa: { b: 'murcielago', d: { P: '#f2c230', r: '#222', w: '#fff' } },
  hormiga: { b: 'arana', d: { d: '#8a3a1c', r: '#ffd24a' } },
  polilla: { b: 'murcielago', d: { P: '#d9d2f0', r: '#9a7ad0', w: '#fff' } },
  ciempies: { b: 'serpiente', d: { E: '#b8542c', e: '#e08a4c', S: '#ffe0a0' } },
  reina: { b: 'arana', s: 1.3, d: { d: '#8a3ab8', r: '#ffd24a' } },
  zombierr: { b: 'zombi', d: { g: '#8a9a6a', E: '#5a6a44' } },
  esqguer: { b: 'esqueleto', d: { x: '#b8b0a0', X: '#6a6a78' } },
  espectro: { b: 'fantasma', d: { w: '#7fb2ff' } },
  necrofago: { b: 'zombi', d: { g: '#c9c0cf', E: '#8a7f99', r: '#d62f3a' } },
  cabmuerte: { b: 'esqueleto', s: 1.15, d: { x: '#4a4458', X: '#8a2430' } },
  banshee: { b: 'fantasma', d: { w: '#c8f7d8' } },
  lichem: { b: 'liche', s: .85, d: { P: '#3a3f5a', p: '#6a7090' } },
  // tanda 2: bestias grandes, dracónidos (más grandes en pantalla), constructos y elementales
  ospardo: { b: 'oso', s: 1.15, d: { n: '#6b4a2e', b: '#8a6a46' } },
  jabpiedra: { b: 'jabali', s: 1.1, d: { b: '#8a8a92', n: '#55555e', w: '#eeeeee' } },
  mamut: { b: 'oso', s: 1.5, d: { n: '#a0603a', b: '#e0c9a0', S: '#ffffff' } },
  rino: { b: 'toro', s: 1.3, d: { b: '#7d8896', d: '#4a5360', w: '#f2f2f2' } },
  uro: { b: 'toro', s: 1.3, d: { b: '#3a2a22', w: '#e8dcc0', d: '#1c1410' } },
  bufalo: { b: 'toro', s: 1.3, d: { b: '#4a5a9a', w: '#ffe84a', d: '#2a3466' } },
  behemot: { b: 'troll', s: 1.8, d: { g: '#7a8a9a', G: '#4a5868', y: '#f4d24f' } },
  dracoroca: { b: 'dragon', s: 1.7, d: { R: '#7a7a84', r: '#a8a8b4', y: '#ffd24a' } },
  wyvern: { b: 'dragon', s: 1.5, d: { R: '#3f8a5a', r: '#7ad08a' } },
  salamandra: { b: 'dragon', s: 1.5, d: { R: '#c2410c', r: '#ffb020', y: '#fff2a0' } },
  criaesm: { b: 'dragon', s: 1.3, d: { R: '#1fa86a', r: '#7fe8b0' } },
  drake: { b: 'dragon', s: 1.7, d: { R: '#4a5a2a', r: '#8a9a4a' } },
  dracescarcha: { b: 'dragon', s: 2.2, d: { R: '#8fc8ee', r: '#e6f6ff', y: '#4aa8ff' } },
  serpdraco: { b: 'serpiente', s: 1.7, d: { E: '#8a2430', e: '#d9463e', S: '#f0e0a0' } },
  golvolc: { b: 'golem', s: 1.35, d: { m: '#4a3a38', l: '#7a5a50', a: '#ff6a1c' } },
  automata: { b: 'golem', s: 1.1, d: { m: '#b5773a', l: '#e0a864', a: '#6ad0c0' } },
  golhierro: { b: 'golem', s: 1.4, d: { m: '#6a7384', l: '#a9b4c8', a: '#ffd24a' } },
  centinela: { b: 'golem', s: 1, d: { m: '#b8704a', l: '#d89a6a', a: '#ffd24a' } },
  gargola: { b: 'murcielago', s: 1.3, d: { P: '#6a6a72', r: '#d62f3a', w: '#cfcfd8' } },
  colosocr: { b: 'coloso', s: 1.6, d: { d: '#7ad8f0', m: '#c6f1ff', o: '#ffffff' } },
  elfuego: { b: 'fantasma', d: { w: '#ff8a2a' } },
  elagua: { b: 'fantasma', s: 1.1, d: { w: '#4aa8ff' } },
  eltierra: { b: 'golem', s: 1.2, d: { m: '#7a5a3a', l: '#8a9a4a', a: '#5a3a1c' } },
  elaire: { b: 'fantasma', d: { w: '#e8f4ff' } },
  elrayo: { b: 'fantasma', d: { w: '#ffe84a' } },
  elhielo: { b: 'fantasma', s: 1.1, d: { w: '#9fe8ff' } },
  // tanda 3: felinos, aves, reptiles y arácnidos
  pantera: { b: 'lobo', d: { m: '#1f1d26', w: '#7a5ad0', d: '#12111a', k: '#05050a' } },
  lince: { b: 'lobo', s: .95, d: { m: '#d8dde4', w: '#ffffff', d: '#8a93a3', k: '#2a2f3a' } },
  sable: { b: 'lobo', s: 1.25, d: { m: '#d98a2c', w: '#fff3d0', d: '#8a4a12', k: '#1c0f05' } },
  leon: { b: 'lobo', s: 1.2, d: { m: '#d6a64a', w: '#8a4a12', d: '#a8741f', k: '#2a1a08' } },
  astral: { b: 'lobo', s: .9, d: { m: '#3a2f6a', w: '#9fe8ff', d: '#241c4a', k: '#0a0818' } },
  jaguar: { b: 'lobo', s: 1.05, d: { m: '#c28a3a', w: '#2a1a0a', d: '#8a5a1f', k: '#1c1006' } },
  halcon: { b: 'murcielago', d: { P: '#8a6a44', r: '#d9c9a8', w: '#ffffff' } },
  buho: { b: 'murcielago', s: 1.1, d: { P: '#3a3550', r: '#ffd24a', w: '#cfc8e8' } },
  aguila: { b: 'murcielago', s: 1.35, d: { P: '#4a5a7a', r: '#f2f2f2', w: '#ffd24a' } },
  cuervo: { b: 'murcielago', s: .9, d: { P: '#15141c', r: '#5a5a6a', w: '#8a8a9a' } },
  fenix: { b: 'murcielago', s: 1.3, d: { P: '#ff7a1c', r: '#ffd24a', w: '#fff2a0' } },
  roc: { b: 'murcielago', s: 2.1, d: { P: '#8a5a2c', r: '#e0c07a', w: '#f2f2f2' } },
  basilisco: { b: 'dragon', s: 1.15, d: { R: '#7a8a3a', r: '#d0d85a', y: '#d62f3a' } },
  constrictora: { b: 'serpiente', s: 1.4, d: { E: '#3f7a3a', e: '#8ac05a', S: '#e8e0a0' } },
  camaleon: { b: 'escorpion', s: 1.1, d: { o: '#4ab88a', S: '#c8f5a0' } },
  sapo: { b: 'tortuga', s: .9, d: { E: '#6a4a8a', e: '#a8d05a', S: '#e8f0a0' } },
  cocodrilo: { b: 'tortuga', s: 1.5, d: { E: '#2f5a3a', e: '#5a8a4a', S: '#e0e0c0' } },
  triton: { b: 'serpiente', s: .95, d: { E: '#2f6ab8', e: '#6ac0e8', S: '#f0f0ff' } },
  tejedora: { b: 'arana', d: { d: '#4a3a30', r: '#e8e0d0' } },
  viuda: { b: 'arana', s: .85, d: { d: '#15141c', r: '#d62f3a' } },
  tarantula: { b: 'arana', s: 1.2, d: { d: '#6a4a2c', r: '#c29a6a' } },
  arcristal: { b: 'arana', d: { d: '#a8e8f5', r: '#ffffff' } },
  escdunas: { b: 'escorpion', s: 1.15, d: { o: '#d6a64a', S: '#f5e0a0' } },
  nieblaar: { b: 'arana', s: 1.05, d: { d: '#b8c0cf', r: '#7a8aa8' } },
  // tanda 4: plantas, demonios, sombras, aberraciones y slimes
  treant: { b: 'troll', s: 1.5, d: { g: '#6a4a2a', G: '#3a5a2a', y: '#9ad04a' } },
  hongo: { b: 'hongo', d: { r: '#d9463e', w: '#ffffff', x: '#e8d8b0' } },
  plantacarn: { b: 'serpiente', s: 1.2, d: { E: '#3a8a3a', e: '#d9463e', S: '#ffffff' } },
  liana: { b: 'serpiente', s: 1.3, d: { E: '#2f7a2f', e: '#8ac05a', S: '#e8f0a0' } },
  florsolar: { b: 'fantasma', d: { w: '#ffd24a' } },
  musgo: { b: 'slime', s: 1.1, d: { w: '#4a7a3a', x: '#8ac05a' } },
  diablillo: { b: 'murcielago', s: .85, d: { P: '#d9463e', r: '#ffd24a', w: '#ffffff' } },
  sabinf: { b: 'lobo', s: 1.1, d: { m: '#1a1420', w: '#ff7a1c', d: '#0a0710', k: '#000000' } },
  cadenas: { b: 'troll', s: 1.3, d: { g: '#8a2430', G: '#4a1018', y: '#ffb020' } },
  sucubo: { b: 'bandido', d: { d: '#4a2a6a', S: '#f0c0d0', r: '#e585b8', R: '#8a2460' } },
  bruto: { b: 'minotauro', s: 1.3, d: { b: '#7a1f2a', n: '#3a0f14', w: '#f2e0c0' } },
  senorbr: { b: 'conde', s: 1.35, d: { R: '#e0501c', S: '#ffe0a0', d: '#3a1a10', r: '#ffb020' } },
  sabpes: { b: 'lobo', s: 1.1, d: { m: '#2a2038', w: '#b04bd6', d: '#15101f', k: '#05030a' } },
  cuervoecl: { b: 'murcielago', s: .95, d: { P: '#0a0a12', r: '#ff6ad0', w: '#6a4a9a' } },
  ciervobr: { b: 'ciervo', d: { B: '#c8d8e8', b: '#8aa0b8' } },
  gatomed: { b: 'lobo', s: .95, d: { m: '#15131c', w: '#ffd24a', d: '#0a0910', k: '#000000' } },
  torotin: { b: 'toro', s: 1.3, d: { b: '#2a2038', w: '#9fd8f5', d: '#15101f' } },
  tejsue: { b: 'arana', s: 1.1, d: { d: '#8a5ad0', r: '#ffc8f0' } },
  ojo: { b: 'fantasma', d: { w: '#b04bd6' } },
  devsom: { b: 'fantasma', s: 1.2, d: { w: '#2a1f3a' } },
  tentabis: { b: 'serpiente', s: 1.5, d: { E: '#5a2a7a', e: '#d06ad0', S: '#ffffff' } },
  mimico: { b: 'tortuga', s: 1.2, d: { E: '#7a4a1c', e: '#d2a43a', S: '#ffd24a' } },
  susurrador: { b: 'fantasma', d: { w: '#6a4a9a' } },
  espastral: { b: 'fantasma', s: 1.1, d: { w: '#8af0ff' } },
  slimev: { b: 'slime', d: { w: '#58b04c', x: '#c8f08a' } },
  cubo: { b: 'slime', s: 1.3, d: { w: '#9fe8ff', x: '#ffffff' } },
  slimeac: { b: 'slime', d: { w: '#d4e04a', x: '#fff7a0' } },
  baba: { b: 'slime', d: { w: '#a05ad0', x: '#e0b8ff' } },
  slimemag: { b: 'slime', s: 1.2, d: { w: '#e0501c', x: '#ffd24a' } },
  lodo: { b: 'slime', s: 1.3, d: { w: '#6a4a2c', x: '#a8844a' } },
};
/* sprites propios de las 101 criaturas de la Ciudadela (v1.67): cada una con su silueta y su paleta */
SPR.c_lgris = ["................","..kk.kk.........","..kmkmk.........",".kkmmmmkkkkk.kk.","kmmymmmmmmmmkmmk","kllmmmmmmmmmmmmk","kkkllmmmmmmmmmk.",".kkkllmmmmmmmk..","..kllmmmmmmmmk..","..kmmmmmmmmmmk..","...kmk.kmkkmk...","...kmk.kmk.kmk..","...kdk.kdk.kdk..","...kkk.kkk.kkk..","................","................"];
CRE_LOOK.lgris = { b: 'c_lgris', d: {"m":"#7d7f8c","l":"#c4c6d0","d":"#4a4b57","y":"#f4d24f"} };
SPR.c_linv = ["................","..kk.kk.........","..kmkmk.a.a.a...",".kkmmmmkkkkkakk.","kmmymmmmwmwmkmmk","kllmmmmmmmmmmmmk","kkkllmmmmmmmmmk.",".kkkllmmmmmmmk..","..kllmmmmmmmmk..","..kmmmmmmmmmmk..","...kmk.kmkkmk...","...kmk.kmk.kmk..","...kdk.kdk.kdk..","...kkk.kkk.kkk..","................","................"];
CRE_LOOK.linv = { b: 'c_linv', d: {"m":"#dcebf8","l":"#ffffff","d":"#8fb0d0","k":"#23365a","y":"#1f9bff","a":"#7fe6ff"} };
SPR.c_lsomb = ["................","..kk.kk......p.p","..kmkmk.....p.p.",".kkmmmmkkkkk.kp.","kmmymmmmmmmmkmmk","kllmmmmmmmmmmmmk","kkkllmmmmmmmmmk.",".kkkllmmmmmmmk..","..kllmmmmmmmmk..","..kmmmmmmmmmmk..","...kmk.kmkkmk...","...kmk.kmk.kmk..","...pdk.pdk.pdk..","...p.k.p.k.p.k..","................","................"];
CRE_LOOK.lsomb = { b: 'c_lsomb', d: {"m":"#3b2f5c","l":"#5c4a8c","d":"#221a38","k":"#0d0914","y":"#ff40f0","p":"#7a5ac0"} };
SPR.c_lceniza = ["................","..kk.kk.........","..kmkmk.........",".kkmmmmkkkkk.kr.","kmmymmmomomokmrk","kllmmmmmmmmmmmmk","kkkllmmmmmmmmmk.",".kkkllmmmmmmmk..","..kllmmmmmmmmk..","..kmmmmmmmmmmk..","...kmk.kmkkmk...","...kmk.kmk.kmk..","...kok.ko.kok...","...kkk.kkk.kkk..","................","................"];
CRE_LOOK.lceniza = { b: 'c_lceniza', d: {"m":"#7b7670","l":"#b8b1a8","d":"#3a3430","k":"#1a1512","y":"#ff8a1a","o":"#ff9a20","r":"#e03a18"} };
SPR.c_lespec = ["................","..kk.kk.........","..kmkmk.........",".kkmmmmkkkkk.kk.","kmmymmmmmmmmkmmk","kllmmmmmmmmmmmmk","kkkllmmmmmmmmmkk",".kkkllmmmmmmmmmk","..kllmmmmmmmmmk.","..kmmmmmmmmmmk..","...kmmmmmmmmk...","....kmmmmmmk.k..",".....kmmkmk.....","......kk.kk.....","................","................"];
CRE_LOOK.lespec = { b: 'c_lespec', d: {"m":"#9fd8f0","l":"#e8fbff","d":"#6fb0d8","k":"#2a6a9a","y":"#1b2f9a"} };
SPR.c_lhierro = ["................","..kk.kk.........","..kmkmk..l.l.l..",".kkmmmmkkkkkkkk.","kmmymmmlmmlmmmmk","kllmmmmlmmlmmmmk","kkkllmmlmmlmmmk.",".kkkllmlmmlmmk..","..kllmmlmmlmmk..","..kmmmmmmmmmmk..","...kmk.kmkkmk...","...kmk.kmk.kmk..","...kdk.kdk.kdk..","...kkk.kkk.kkk..","................","................"];
CRE_LOOK.lhierro = { b: 'c_lhierro', d: {"m":"#8791a6","l":"#d0d8e6","d":"#4a5266","k":"#161a24","y":"#ffd040"} };
SPR.c_alfa = [".kk.kk..........",".kmkmmk.....kk..",".kmmmmkkkkkkmmk.","kmmymwmmmmmmmmmk","kllmmwmmmmmmmmmk","kwllwwmmmRRmmmmk","kwwlwmmmmmRRmmk.",".kkkwmmmmmmmmmk.","..kllmmmmmmmmmk.","..kmmmmmmmmmmmk.","..kmmkmmkkmmmk..","..kmmk.kmmkmmk..","..kmmk.kmmkmmk..","..kddk.kddkddk..","..kkkk.kkkkkkk..","................"];
CRE_LOOK.alfa = { b: 'c_alfa', s: 1.25, d: {"m":"#6a2a30","l":"#b84a40","d":"#3a1218","k":"#150508","y":"#ffee30","w":"#f4eeee","R":"#ff3030"} };
SPR.c_mantis = [".k..k...........","..k.k...........","..kkkk..........",".kyeeyk.........",".kceeck.........","wlkkekk..kkk....","wlwkekkkkeeek...",".wlkekeeeeeeek..","..wkekeeeEEEEk..","...kekkkEEEEk...","....kk.kkkEEk...","...k.k.k.k.kk...","..k..k.k..k..k..",".k...k.k.....k..","................","................"];
CRE_LOOK.mantis = { b: 'c_mantis', d: {"e":"#58b04c","E":"#2f7038","c":"#98d95a","y":"#ff3030","w":"#f4f4ff","l":"#b8c0d0"} };
SPR.c_escarab = ["................","................",".....kkkkkk.....","...kkuuaauuukk..","..kuuuuaauuuuuk.",".kuuuuuUUuuuuuuk","kkkuuuuUUuuuuuUk","kwkuuuuUUuuuuuUk","kdkuuuuUUuuuuUUk",".kdkuuuUUuuuuUk.","..kkUUUUUUUUUk..",".kk.kkkkkkkk.kk.","kk..k.k..k.k..kk","k..kk.k..k.kk..k","................","................"];
CRE_LOOK.escarab = { b: 'c_escarab', d: {"u":"#3a6fd8","U":"#1f3a8a","a":"#8ae8ff","d":"#4a3a2a","w":"#e8e0c8"} };
SPR.c_avispa = ["..k...........k.","...k..kkkkk..k..","..kkk.kaaaakk...",".kryk.kaaaaak...",".krrkkkaaaakyk..",".kkkkkkkkkkyyk..","..k.kyykkyykk...","..k.kkkyykkYYk..",".k..kyykkyyYYk..",".k...kkkyykkk...",".k....kyykk.....",".......kkkkk....","........kk.k....",".........kk.k...","................","................"];
CRE_LOOK.avispa = { b: 'c_avispa', d: {"y":"#f4d24f","Y":"#c79a22","a":"#bfe8ff","r":"#e03030","k":"#1b1218"} };
SPR.c_hormiga = ["................","................",".kk.............","k.kkkkk.........","kdkrrrrk........",".kkrykyrk.......","..kkrrrkk.kkkk..","...kkrkkkkrrrrk.",".....kkrrrrrrrrk","....kkkrrrrrrRRk","...kk.krrrrrRRk.","..kk.k.kkrrRRk..",".k..k..k.kkkk...","k..k...k..k.k...","................","................"];
CRE_LOOK.hormiga = { b: 'c_hormiga', d: {"r":"#b0502c","R":"#7a2e18","d":"#3a2018","y":"#f4e060","k":"#1e0c08"} };
SPR.c_polilla = ["..k.........k...","..kk.......kk...","...kkk.k.kkk....","kk..kkkwkkk..kk.","kwkkwwkwkwwkkwk.","kwwwwwkkkwwwwwk.","kwwuuwkwkwuuwwk.",".kwuuwwkwwuuwk..",".kwwwwkwkwwwwk..","..kwwwkwkwwwk...","...kwwkwkwwk....","....kkkwkkk.....",".....kwwwk......","......kkk.......","................","................"];
CRE_LOOK.polilla = { b: 'c_polilla', d: {"w":"#e8ecf8","u":"#7a8ad8","l":"#a8b0d0","k":"#2a2a4a"} };
SPR.c_ciempies = ["................","................","..kk............",".kyyk.kkkkkkkk..","kyyykkkRrrRrrRk.","kwkkkkRrrRrrRrk.",".k.kRrrRrrRrRkk.","..k.kkkkkkkkkRk.","..kk.k.k.k.k.kRk","........kkkkkkRk",".kkkkkkkRrrRrrRk",".kRrrRrrRrrRrkk.",".kkkkkkkkkkkkk..","..k.k.k.k.k.k...","................","................"];
CRE_LOOK.ciempies = { b: 'c_ciempies', d: {"r":"#e86a28","R":"#9a3a18","y":"#fff060","k":"#2a0e08"} };
SPR.c_reina = [".....k...k......","..kk..k.k..kkk..",".kaak.yykyk.kaak",".kaaakyYyYkkaaak",".kaaakkkkkkaaak.","..kkkkyyyykkkk..",".....kyrykk.....","....kkyyyykk....","...kYykkkkykkk..","..kkyYkYYkYykk..",".kyyYkkyyYkkyyk.",".kyYYkkYYkkYYyk.","..kyykkyykkyyk..","...kYkkYYkkYk...","....kkk..kkk....","................"];
CRE_LOOK.reina = { b: 'c_reina', s: 1.3, d: {"y":"#f4d24f","Y":"#7a4a10","a":"#bfe8ff","r":"#e03050","k":"#1b1218"} };
SPR.c_zombierr = ["................",".....knnnk......","....kgggggk.....","....kgyggyk.....","....kgggggk.....","....kgkwkgk.....",".kkkkgggggk.....","kgggkbbbbbbk....","kgkkbbRbbbbk....",".kk.kbbbbbgk....","....kbbbbbgk....","....kbkkbbk.....","....kgk.kgk.....","....kgk.kgk.....","...kkgk.kgkk....","...kkkk.kkkk...."];
CRE_LOOK.zombierr = { b: 'c_zombierr', d: {"g":"#7c9a5a","b":"#6a4a3a","n":"#2a2418","y":"#f4e040","R":"#8a2430","w":"#d8d0a8"} };
SPR.c_esqguer = [".....kkkkk......","....kmmmmmk.....","....kxyxxyk.....","....kxxkxxk.....","....kkxwxkk...l.","..kk.kkkkk....l.",".kuukbbBbbk...l.",".kuukbxBxbk.kkl.",".kuukbbBbbkkxlk.",".kuuk.kBbk.kkk..","..kk..kxxk..k...",".....kxkkxk.....",".....kxk.kxk....",".....kxk.kxk....","....kkxk.kxkk...","....kkk...kkk..."];
CRE_LOOK.esqguer = { b: 'c_esqguer', d: {"x":"#e8e0c0","y":"#ff3030","m":"#8a6a50","b":"#7a5a4a","B":"#a07848","u":"#4a6a9a","l":"#c8ccd8","w":"#a8a088"} };
SPR.c_espectro = ["................","....kkkkkk......","...kPPPPPPk.....","..kPPkkkkPPk....","..kPkyykyykk....","..kPkkkkkkPk....",".kPPPPkkPPPPk...","kppkPPPPPPPPPk..","kpppkPPpPPPPPk..",".kpkPPPPPpPPk...","..kkPPpPPPPk....","....kPPPPPk.....","....kPpPPk.k....",".....kPPk.k.....","......kk.k......","................"];
CRE_LOOK.espectro = { b: 'c_espectro', d: {"P":"#5a3a9a","p":"#9a7ad8","k":"#150a28","y":"#7aff9a"} };
SPR.c_necrofago = ["................","....kkkk........","...kggggk.......","..kgyggykk......","..kggggggk......","..kkwkwkwk......","...kkkkkkgkkk...","..kggggggggggk..",".kwgkgRgkgggggk.","kwwkggkRkggggggk","kw.kgRRgkgkgggk.","k..kggggggkkgk..","...kgkkgggk.kk..","..kggk.kggk.....","..kwwk.kwwk.....","................"];
CRE_LOOK.necrofago = { b: 'c_necrofago', d: {"g":"#8a9078","R":"#8a2430","y":"#ff5030","w":"#e8e0c0","k":"#1a1812"} };
SPR.c_cabmuerte = ["..k.......k.....","..kk.kkk.kk...w.","...kkkddkkk...w.","...kddddddk...w.","...kdaddadk...l.","....kddddk...kl.","..kkkkddkkkk.kl.",".kmmkmddmkmmkkl.",".kmmkmmmmkmmkJk.",".kdkkkmmkkkdkkk.","..k.kmmmmmk.k...","....kdkkkdk.....","....kdk.kdk.....","....kdk.kdk.....","...kkdk.kdkk....","...kkkk.kkkk...."];
CRE_LOOK.cabmuerte = { b: 'c_cabmuerte', s: 1.15, d: {"d":"#3a3a52","m":"#6a6a88","a":"#40d0ff","l":"#c0c8dc","w":"#f0f4ff","J":"#5a2a4a","k":"#0e0a18"} };
SPR.c_banshee = ["................","....kkkkkk......","...kwwwwwwk.....","..kwwkwwkwwk....",".kwwwkkwwkwwk...",".kwwwwkkwwwwk...",".kwwwwwwwwwwk...","..kwwkRRkwwk....","..kwkkRRkkwk....",".kwwwkkkkwwwk...",".kwwwwwwwwwwwk..","..kwwkwwwwkwwk..","...kwwkwwwkwk...","....kwkkwkwk....",".....kk.kk.k....","................"];
CRE_LOOK.banshee = { b: 'c_banshee', d: {"w":"#9ad8c8","R":"#401030","k":"#143a3a"} };
SPR.c_lichem = [".......kkk......",".......kyk.k....",".kkkkk..k.kak...","kPPPPPkkk.kak...","kPkkkPk...kuk...","kPkyykPk..kuk...","kPkkkkPk..kuk...",".kPkxkPk..kuk...",".kPPPPPPkkkuk...",".kPpPPPPPPkuk...","kPPpPPPPPPPk....","kPPPPpPPPPPk....","kPPpPPPPpPPk....","kPPPPPPPPPPk....",".kkkkkkkkkkk....","................"];
CRE_LOOK.lichem = { b: 'c_lichem', s: 0.85, d: {"P":"#54307e","p":"#7a4ab0","y":"#40ff90","x":"#e8e0c0","a":"#c0ffd8","u":"#6a4a2a","k":"#150a22"} };
SPR.c_ospardo = ["................","..kk............",".kbbk...kkkk....",".kbbbkkkbbbbkk..","kbbbbbbbbbbbbbk.","kbkbbbbbbbbbbbbk","kzzkbbbbbbbbbbbk","kzkkbbbbbbbbbbk.",".kkbbbbbbbbbbbk.","..kbbbbbbbbbbk..","..kbbkbbbbkbbk..","..kbbkbbbbkbbk..",".kwbbkkbbkkwbbk.",".kkkkk.kkkk.kkk.","................","................"];
CRE_LOOK.ospardo = { b: 'c_ospardo', s: 1.15, d: {"b":"#7a4a28","z":"#d2a46a"} };
SPR.c_jabpiedra = ["................","................","......k.k.k.k...","....kkmkmkmkmk..","..kkmmmmmmmmmmk.",".kbbbbbbbbbbbbbk","kbwkbbbbbbbbbbbk","ksssbbbbbbbbbbk.","kxsskbbbbbbbbbk.",".kxxkbbbbbbbbbk.","..kkkbbbbbbbbk..","...kbbkbbbbkbbk.","...kbbkbbbbkbbk.","...kddkdddkddk..","................","................"];
CRE_LOOK.jabpiedra = { b: 'c_jabpiedra', s: 1.1, d: {"m":"#3a3744","b":"#6a5848","s":"#c88a62","x":"#cfd3da","w":"#f4d24f","d":"#2a2230"} };
SPR.c_mamut = ["....kkkkkkk.....","..kkbbbbbbbkk...",".kbbbbbbbbbbbk..",".kbbbbbbbbbbbbk.","kbbkbbbbbbbbbbbk","kbbbkbbbbbbbbbbk","kxBBkbbbbbbbbbk.","kxxBkbbnbbnbbbk.",".kxBkbbbbbbbbbk.","..kBkbnbbnbbnbk.","..kBkbbkbbbkbbk.","..kBkbbkbbbkbbk.","...kkkkkkkkkkkk.","................","................","................"];
CRE_LOOK.mamut = { b: 'c_mamut', s: 1.5, d: {"b":"#8a5a3a","B":"#b8825a","n":"#4a2e1b","x":"#f5f0dc"} };
SPR.c_rino = ["................","................","..x.............",".kxxk..kk.kk....",".kxkkkkmmkmmkk..","kmmwkmmlmmlmmmk.","kmmmmmmlmmlmmmmk","kmmmmmmlmmlmmmmk",".kmmmmmmmmmmmmmk","..kmmmmmmmmmmmk.","..kmmkmmmmmkmmk.","..kmmkmmmmmkmmk.","..kddkddddkddk..","................","................","................"];
CRE_LOOK.rino = { b: 'c_rino', s: 1.3, d: {"m":"#7e8494","l":"#b4bac8","d":"#3a3f50","x":"#f5f0dc"} };
SPR.c_uro = ["................","xx..............","kxxk..kkkkkk....",".kxkkkkwwwwkkk.k",".kbbbbbbbbbbbbkk","kbybbbbbbbbbbbbk","kssbbbbbbbbbbbk.","kskkbbbbbbbbbbk.",".kk.kbbbbbbbbk..","...kbbkbbbbkbbk.","...kxbkbbbbkxbk.","...kxbkbbbbkxbk.","...kkkk.kkkkkk..","................","................","................"];
CRE_LOOK.uro = { b: 'c_uro', s: 1.3, d: {"b":"#4a2a2a","x":"#f5f0dc","w":"#e0d8c0","y":"#f4d24f","s":"#a87a5a"} };
SPR.c_bufalo = ["................","...kkkkkk....y..","..kbbbbbbkk.yy..",".kbbPbbbbbbk.y..","xxkbPbbbbbbbbk..",".xkbbbbbbbbbbbk.","kbbkbbbbbbbbbbbk","kybbkbbbbbbbbbk.","kbbbbbbbbbbbbbk.",".kkbbbbbbbbbbk..","..kbbkbbbbkbbk..","..kbbkbbbbkbbk..","..kddkbbbbkddk..","..kkkk.kkkkkka..","..............a.","................"];
CRE_LOOK.bufalo = { b: 'c_bufalo', s: 1.3, d: {"b":"#4a5a8a","P":"#7a8ac0","x":"#f5f0dc","y":"#f4d24f","a":"#66d0ea","d":"#1b1522"} };
SPR.c_behemot = ["................",".....kkkkkk.....","....kmmmmmmk....","...kmmmmmmmmk...","...kmrkmmkrmk...","...kmmmkkmmmk...","..kkmmllllmmkk..",".kmmkmmmmmmkmmk.","kmmmmkmmmmkmmmmk","kmmmmmkmmkmmmmmk","kmlmmmmmmmmmmlmk","kmmmkmmmmmmkmmmk",".kmkkmmkkmmkkmk.",".kmmkmmk.kmmkmmk","..kkk.kk..kk.kkk","................"];
CRE_LOOK.behemot = { b: 'c_behemot', s: 1.8, d: {"m":"#6e7a90","l":"#b8c4d8","r":"#f4d24f"} };
SPR.c_dracoroca = ["................","................","..k.k...........",".kmkmk..k.k.k...",".kmmmkkkmkmkmk..","kmymmmmmmmmmmmk.","kmmmmmmmlmmmmmmk","kxkxkmmmmmmmmmk.","kddddkmmlmmmmk..",".kmmmkmmmmlmmk..","..kkkkmmmmkmmk..","...kmmkmmkmmmk..","...kwdkkwdkkwdk.","................","................","................"];
CRE_LOOK.dracoroca = { b: 'c_dracoroca', s: 1.7, d: {"m":"#8a8d96","l":"#b8bac4","y":"#f4d24f","x":"#f5f0dc","w":"#d6d8de","d":"#4a4c58"} };
SPR.c_wyvern = ["....k.......k...","...kUk.....kUk..","..kUUUk...kUUUk.",".kUUuUUk.kUuUUUk","kkUUuUUUkUUuUUkk","kekkUUUUUUUUUk.k","keekkEEEEEEkk...","kkEEEEEEEEEEEk..",".kEEEEEEEEEEEEk.","..kwEkEEEEkEkEkP","...kkk.kkEkk..kk","......kk.kk.kkP.","................","................","................","................"];
CRE_LOOK.wyvern = { b: 'c_wyvern', s: 1.5, d: {"U":"#2f6a6a","u":"#4a9a8a","E":"#4a7a58","e":"#98d95a","w":"#f5f0dc","P":"#9a5bd0"} };
SPR.c_salamandra = ["................","..............o.","............ooyo","..kkkk.......kRk",".kRrrRkkkkkkkRRk","kRyRrrrorrorrRk.","okRRrrrrrrrrrk..","yokRrrorrrorrk..","..kRkRrrrrRkRk..",".kRRkkkkkkkkRRk.","................","................","................","................","................","................"];
CRE_LOOK.salamandra = { b: 'c_salamandra', s: 1.5, d: {"R":"#6a1a1a","r":"#d9463e","o":"#ec8a2c","y":"#f4d24f"} };
SPR.c_criaesm = ["................","..k...kk........",".kck.kEEk.......",".kcckkEEEk...kk.","kccccEEEEEkkkEk.","kcwkcEEEEEEEEEk.","kccccEEEEEEEEEk.",".kkcckEEEEEEEk..","..kcckEEEEEEk...","..kccEEEEEEEk.k.","...kkkEkkkEkEEk.","...kcckkcckkkk..","....kkk.kkk.....","................","................","................"];
CRE_LOOK.criaesm = { b: 'c_criaesm', s: 1.3, d: {"c":"#98d95a","E":"#2f9a58","w":"#f4d24f"} };
SPR.c_drake = ["................","................","................","......k.k.k.k...",".kkkkkkgkgkgkkk.","kggggggggggggggk","kgyggggggggggggk","kxkxgggggggggggk","kkkkkGGGGGGGGGkk",".kkkGGGgGGGGkk..","..kGkGgkkgkGkGk.","..kkkkk.kkkkkk..","................","................","................","................"];
CRE_LOOK.drake = { b: 'c_drake', s: 1.7, d: {"g":"#5a7a3a","G":"#3e5a2a","y":"#f4d24f","x":"#f5f0dc"} };
SPR.c_dracescarcha = ["................","..........k..k..",".........kuk.kuk","..k.k...kuuukuuk",".kwkwkk.kuwuuuk.","kwwwwwwkkuwuuk..","kwywwwwwwkkkwk..","kxxkwwwwwwwwwwk.","kakkkwwwwwwwwwwk",".aakkwwwwwwwwwk.","..kkwwwuwwuwwk..","...kwkwwkwkwwkk.","...kkk.kkk.kkwk.","................","................","................"];
CRE_LOOK.dracescarcha = { b: 'c_dracescarcha', s: 2.2, d: {"w":"#cfeaf8","u":"#4a9ae0","x":"#ffffff","a":"#66d0ea"} };
SPR.c_serpdraco = ["................","..kk.kk.........",".kxxkxxk..kkkk..",".kooxoxkkkkEEEk.","kyyokkkEEEEEEEEk","kkkkkEEeEEkkkEEk","....kEEkkkk.kEEk","..kkEEk.....kEEk",".kEEEk...kkkEEk.",".kEEEEkkkEEEEk..","..kkEEEEEEEEkk..","....kkkkkkkk....","................","................","................","................"];
CRE_LOOK.serpdraco = { b: 'c_serpdraco', s: 1.7, d: {"E":"#2f8a48","e":"#98d95a","x":"#f5f0dc","o":"#ec8a2c","y":"#f4d24f"} };
SPR.c_golvolc = ["................",".....kkkkkk.....","....kmmmmmmk....","....kmymmymk....","..kkkdmmmmdkkk..",".kmmmkdmommdkmmk","kmdmkmmommdmkmdk","kmdmkdmmmmodkmdk","kkkkkdmommmdkkkk","...kdmmmommdk...","...kdmmmmmmdk...","...kdmdkkdmdk...","...kmmk..kmmk...","..kmmmk..kmmmk..","..kkkkk..kkkkk..","................"];
CRE_LOOK.golvolc = { b: 'c_golvolc', s: 1.35, d: {"o":"#ff7a1a","y":"#ffd23f","m":"#5a5560","d":"#2e2a33"} };
SPR.c_automata = ["................","....kkkkkkkk....","...kQQQQQAAAk...","...kQkaaaakAk...","....kAkkkkAk....","..kkkkAAAAkkkk..",".kQAkAQQQQAkAQk.",".kAVkAAaaAAkVAk.",".kVVkAAAAAAkVVk.",".kkkkVAAAAVkkkk.","...kAAkkkkAAk...","...kAVk..kAVk...","...kAAk..kAAk...","..kQQAk..kAQQk..","..kkkkk..kkkkk..","................"];
CRE_LOOK.automata = { b: 'c_automata', s: 1.1, d: {"A":"#b87333","Q":"#e8b060","V":"#6e4120"} };
SPR.c_golhierro = ["................","....kkkkkkkk....","...kllllllllk...","...kmkrkkrkmk...","...kmmmmmmmmk...",".kkkkkmmmmkkkkk.","kllllkmwwmklllk.","kmlmlkmmmmkmlmlk","kmmmmkdmmdkmmmmk","kddddkmmmmkddddk","kkkkkkdmmdkkkkkk","...kllkddkllk...","...kmmk..kmmk...","..kmmmmk..kmmmmk","..kkkkkk..kkkkkk","................"];
CRE_LOOK.golhierro = { b: 'c_golhierro', s: 1.4, d: {"l":"#9aa7bd","m":"#6a768c","d":"#3b4358","w":"#dfe6f2"} };
SPR.c_centinela = ["................","................",".....kkkkkk.....","....kCCCCCCk....","....kCyCCyCk....","....kCCCCCCk....","..kkkkCCCCkkkk..",".kCCkCCyyCCkCCk.",".kCDkCyyyyCkDCk.",".kCDkDCCCCDkDCk.",".kkkkDDDDDDkkkk.","....kCCkkCCk....","....kCCk.kCCk...","....kDDk.kDDk...","...kkkkk.kkkkk..","................"];
CRE_LOOK.centinela = { b: 'c_centinela', s: 1, d: {"C":"#c27a50","D":"#8f4a2e","y":"#ffd84a"} };
SPR.c_gargola = ["................",".kk..k....k..kk.","kmmk.kk..kk.kmmk","kmmmkkmmmmkkmmmk","kmmmkmrmmrmkmmmk",".kmmkmmmmmmkmmk.",".kdmmkmwwmkmmdk.","..kdmkmmmmkmdk..","...kkmmmmmmkk...","...kmmmddmmmk...","...kmdmmmmdmk...","...kmmmmmmmmk...","...kmmkddkmmk...","..kmmmk..kmmmk..","..kkkkk..kkkkk..","................"];
CRE_LOOK.gargola = { b: 'c_gargola', s: 1.3, d: {"m":"#7d7f8c","d":"#4b4d5a","l":"#b3b5c2","r":"#ff4a3a"} };
SPR.c_colosocr = ["................",".k....kkkk....k.","kwk..kwwwak..kak","kwkk.kqwwqk.kkak",".kwwkkkaaakkwwk.","kwwaakwwaauakwak","kwaaukwaaauukaak","kaauukaaauuUkauk",".kuUkkuuuUUkkUk.","..kkkuwauuUkkk..","...kuaauuuUUk...","...kuaukkkuUk...","...kauk..kuUk...","..kwauk..kuUUk..","..kkkkk..kkkkk..","................"];
CRE_LOOK.colosocr = { b: 'c_colosocr', s: 1.6, d: {"w":"#f4fdff","a":"#8fe8ff","u":"#4fb3e8","U":"#2a6fb8","q":"#ff6ad0"} };
SPR.c_elfuego = ["................",".......R........","..R...RoR...R...","..oR..RooR.RoR..","..RoRRoooooRoR..","...RooooyyooR...","..RooykooykooR..",".RooyyyyyyyyooR.",".RooyywwwwyyooR.",".RoooyyyyyyoooR.","..RooooyyooooR..","..RroooooooorR..","...RrrooooorrR..","....RrrrrrrrR...",".....RRRRRRR....","................"];
CRE_LOOK.elfuego = { b: 'c_elfuego', d: {"R":"#9a1c1c","r":"#e03a1e","o":"#ff8a1c","y":"#ffe35a","w":"#fff6c8","k":"#2a0e0e"} };
SPR.c_elagua = ["................","................",".....UaaU...U...","....UawaaU.UaU..","....UaaaaaUaaaU.","..UaawaaaaaaaaU.","..UaakaaaakaaaU.",".UaaaawwwwaaaaU.",".UaaaaaaaaaaaaU.","UuaaaaaaaaaaaauU","UuuaaaaaaaaaauuU",".UuuuuaauuuuuU..","..UUuuuuuuuuUU..","....UUUUUUUU....","................","................"];
CRE_LOOK.elagua = { b: 'c_elagua', s: 1.1, d: {"U":"#1f4fa8","u":"#3d82e0","a":"#7fd0f5","w":"#e8fbff"} };
SPR.c_eltierra = ["................","......kkkk......","...kk.kzBBk.kk..","..kzBkkBBBBkkBk.","..kBBbkyBByBkbk.",".kzBBkBBnnBBkBzk","kzBbkBBBBBBkbBzk","kBBbbkBnBBnBkbbk","kkkkbbkBBBBkbbkk","..kBBbBBBBBBbBk.",".kzBBbBBnnBBbBzk",".kBbBBbBBBBbBBbk",".kbbBBBnnBBBbbk.","..kkkkbbbbbbkkkk","................","................"];
CRE_LOOK.eltierra = { b: 'c_eltierra', s: 1.2, d: {"y":"#ffe04a","b":"#6d4a2a","B":"#9a7248","z":"#c9a56e","n":"#4a3220"} };
SPR.c_elaire = ["................","..AAAAAAAAAAAA..",".AwwwwwwwwwwwwA.","AwwwkwwwwwwkwwwA",".AAAAaaaaaaaAAA.","..AwwwwwwwwwwA..","...AAaaaaaaAA...","....AwwwwwwA....",".....AAaaAA.....",".....AwwwA......","......AwwA......",".....AAwA.......","....AwwA........",".....AAA........","................","................"];
CRE_LOOK.elaire = { b: 'c_elaire', d: {"A":"#7f9cc0","w":"#f4fbff","a":"#a8dcf2"} };
SPR.c_elrayo = ["................",".P.....P.....P..",".yP..PPPPP..Py..","..yPPyyyyyyPPy..","...PykyyyykyP...",".PPPyyywwyyyPPP.","PyyyPyywwyyPyyyP",".PPPPPyyyyPPPPP.",".....PyywyP.....",".....PyyyP......","....PyywP.......","...PyyyyyyP.....","...PPPPyyyP.....","......PyyP......",".....PyyP.......",".....PP........."];
CRE_LOOK.elrayo = { b: 'c_elrayo', d: {"P":"#5a2d9a","y":"#ffe94a","w":"#ffffff","k":"#2a1450"} };
SPR.c_elhielo = ["................",".w.....kk.....w.","......kwwk......",".....kwwaak.....","..kkkwwaaaakkk..",".kwwwaUaaUaaauk.","..kwwaaaaaauuk..","...kkwaaaaauukk.",".w..kkaaaauukk..",".....kkauuukk.w.","......kuuuk.....",".......kUk......",".w.....kk....w..","................","................","................"];
CRE_LOOK.elhielo = { b: 'c_elhielo', s: 1.1, d: {"w":"#f2feff","a":"#9fe6f7","u":"#55b0e0","U":"#1d3f99","k":"#2a4a80"} };
SPR.c_pantera = ["................","............kkk.","............kJk.",".kk.kk......kJk.","kJJkJJk.....kJk.","kJJJJJkkkkkkkJk.","kJyJyJJJJJJJJJk.","kJJJJJJmmmmJJJJk",".kJwJJJJJJJJJJk.","..kkJJJJJJJJJk..","..kJJkkJJJkJJk..","..kJk..kJk.kJk..","..kJk..kJk.kJk..","..kkk..kkk.kkk..","................","................"];
CRE_LOOK.pantera = { b: 'c_pantera', d: {"J":"#3a3048","m":"#6a5c80","y":"#ffe030"} };
SPR.c_lince = ["................","k..k............","kwkkwk..........","kwwwwwkkkkkkkk..","kwywywwlwwwwwwk.","kdwwwwwlwdwwdwwk",".kwxwlwwwwwwwwk.",".kwwwwwwdwwwdwkk","..kwwwwwwwwwwwk.","..kwwwk..kwwwk..","..kwwk....kwwk..","..kwwk....kwwk..",".kwwwk....kwwwk.",".kkkkk....kkkkk.","................","................"];
CRE_LOOK.lince = { b: 'c_lince', s: 0.95, d: {"w":"#f0f0f6","l":"#b8b8c8","d":"#4a4658","y":"#ffd23a","x":"#e8a8a0"} };
SPR.c_sable = ["................","................","..kk.kk.........",".kooookkkkkkkk..",".koyoyoonoonook.","kooooooonoonoook","kwkooooonooonook","kwkoooooooooooo.","kwk.kooooooooook",".k..kooooooooook","....kooknokkook.","....kook.kook.k.","....kook.kook...","....kkkk.kkkk...","................","................"];
CRE_LOOK.sable = { b: 'c_sable', s: 1.25, d: {"o":"#e8862a","n":"#3a2210","y":"#ffe040","w":"#fffbe8"} };
SPR.c_leon = ["................","..kkkkkk........",".kbbbbbbk.......","kbbBBBBbbkkkkk..","kbBzzzzBbbzzzzk.","kbzkzzkzbzzzzzzk","kbzzznzzbzzzzzzk","kbBzwwwzBzzzzzzk",".kbBzzzBbzzzzzk.","..kbbbbbbzzzzzk.","...kkbbbkzzzzzk.","....kzzk.kzzkzk.","....kzzk.kzzk.zk","....kkkk.kkkk.kk","................","................"];
CRE_LOOK.leon = { b: 'c_leon', s: 1.2, d: {"b":"#7a4018","B":"#b06a28","z":"#e0b060","n":"#3a2010"} };
SPR.c_astral = ["................",".kk.....kk.....y",".kAHkkkkHAk.....",".kAAAAAAAAAk..y.",".kAaaAAAAaaAk...",".kAAAAqqAAAAk...","..kkAAAAAAAkk...","..kAAHAAAAAAk.kk",".kAAAAyAAAAAAkAk",".kAAHAAAAAAAAAAk",".kAAAAAAyAAAAAAk",".kAAAkAAAAkAAAk.",".kwwk.kwwk.kkk..",".kkkk.kkkk......","................","................"];
CRE_LOOK.astral = { b: 'c_astral', s: 0.9, d: {"A":"#2b2a78","H":"#5a58c8","y":"#ffe85a","w":"#ffffff","a":"#6af0ff","q":"#ff9ad0"} };
SPR.c_jaguar = ["................","................",".kk.kk..........","kFFkFFk.........","kFyFFyFkkkkkkk..","kFFFnFFFFFnFFFk.","kfwfFFFnFFFnFFFk",".kffkFFFFnFFnFk.","..kkFFnFFFFFFnk.","...kFFFFnFFFFFk.","...kFFkkFFFnkFk.","...kFk..kFk.kFk.","...kFk..kFk.kFk.","...kkk..kkk.kkk.","................","................"];
CRE_LOOK.jaguar = { b: 'c_jaguar', s: 1.05, d: {"F":"#e0a438","f":"#f6d88a","n":"#4a2a10","y":"#fff060"} };
SPR.c_halcon = ["................","...kkkk.........","..kbbbbkk.......",".kbbwbbbbkk.....","kyykbbbbbbbkk...","kyyykbbbbbbbbkk.",".kkkwwbbbbbbbbbk","...kwwwbbBBbbbbk","...kwwwwbbBBbkk.","....kwwwwbbbbk..","....kkwwwbbkk...",".....kyykkbk....","......kyk.kdk...","......kk..kk....","................","................"];
CRE_LOOK.halcon = { b: 'c_halcon', d: {} };
SPR.c_buho = ["..kk........kk..",".kdkk......kkdk.",".kdddkkkkkkdddk.","kddddddddddddddk","kdmyyymddmyyymdk","kdmykymddmykymdk","kdmyyymmmmyyymdk","kddmmmYYYYmmmddk","kdddmmYYYYmmdddk","kdkddmmmmmmddkdk","kdkdddmmmmdddkdk","kddkddmmmmddkddk",".kddkddmmddkddk.","...kkkyyyykkk...","....kkkkkkkk....","................"];
CRE_LOOK.buho = { b: 'c_buho', s: 1.1, d: {"d":"#4a3f5c","m":"#8a7fa0","y":"#f4d24f","Y":"#e08a2c"} };
SPR.c_aguila = ["...........kk...","..kkkk....kyyk..",".kwwwwk..kbyybk.","kwwkwwwkkbbybbk.","kyywwwwwbbyybbk.","kyyykwwwbbbybbbk",".kkkwwwbbBBybbbk","...kwwwbbBBbbbbk","...kkwwbbbbbbbk.","....kbbbbbbbbk..","....kbbbbbbbk...",".....kkbbbbkk...","......kyykyk....","......kkkkkk....","................","................"];
CRE_LOOK.aguila = { b: 'c_aguila', s: 1.35, d: {"b":"#5a4636","B":"#8a6a48","w":"#f4f0e6"} };
SPR.c_cuervo = ["................","....kkkk........","...kddddk.......","..kdlkdddk......","kmkdddddddk.....","kmmkdddddddkk...",".kmkddddddddddk.","..kkddUddddddddk","...kdddUUddddddk","...kddddUUdddkk.","....kdddddddk...",".....kkdddkkk...","......kmkmk.....","......kkkkk.....","................","................"];
CRE_LOOK.cuervo = { b: 'c_cuervo', s: 0.9, d: {"d":"#2c2838","U":"#4a5fa8","m":"#9a98a8"} };
SPR.c_fenix = ["........k..k....","..kk...kok.kok..",".kook..kork.kork","kyykokkorkkork..","kykoooorooorork.",".kkyooooyoooork.","..kkoooyyoooork.","...kkooyyooorrk.","....kkoooooorrk.",".....kkorrorrk..","......kkyokork..",".......kyk.kyk..","........kk..kk..","................","................","................"];
CRE_LOOK.fenix = { b: 'c_fenix', s: 1.3, d: {} };
SPR.c_roc = ["................","kk....kkkk....kk","kzkk.kzzzzk.kkzk","kzzzkkzkzzkkzzzk","kzzzzkzzyyzkzzzk","kBzzzzkzyykzzzBk",".kBzzzzzzzzzzBk.","..kBBzzzzzzBBk..","...kkBzzzzBkk...","....kzzzzzzk....","....kzzBBzzk....","....kkzzzzkk....",".....kyk.kyk....",".....kyk.kyk....","......kk..kk....","................"];
CRE_LOOK.roc = { b: 'c_roc', s: 2.1, d: {"z":"#c9a36a","B":"#7a5230"} };
SPR.c_basilisco = ["................","................","......k.k.k.....",".....kcrcrck....","..kkkkeeeeeek...",".kyYkeeeeEEEek..","kkeeeeeeEEEEEek.","krkeeeeeEEEEEEkk",".kkkeeeeeEEEEEEk","..kekeeeeeEEkkk.","..kek.kekkkk....","..kek.kek.......","..kkk.kkk.......","................","................","................"];
CRE_LOOK.basilisco = { b: 'c_basilisco', s: 1.15, d: {"y":"#f4d24f"} };
SPR.c_constrictora = ["..kkkk..........",".keeeek.........","kyekeeek........","rkkeeeek........","..keeeEek.......","...keeeek.......","..kkeeeekkkkk...",".keeEEEEeeeeek..","keeeeEEEEEEeeek.","kkeeeeeeeeeeeekk","keEEeeEEeeEEeek.",".kkeeeeeeeeeekk.","..keeEEeeEEeeek.","...kkkkkkkkkkkk.","................","................"];
CRE_LOOK.constrictora = { b: 'c_constrictora', s: 1.4, d: {"y":"#f4d24f"} };
SPR.c_camaleon = ["................","...kkk..........","..kyykkkkk......",".kykkkeeeeekk...","kkeeeeeeeeeeek..","keeeppeeeeEEEek.","kerekeeeeeeEEEek",".kkeeepeeeeEEEek","..kcceeeeeeeEEek","..kckeceekkkkEk.","..kk.kek.k..kEk.","......kk....kEk.","............kk..","................","................","................"];
CRE_LOOK.camaleon = { b: 'c_camaleon', s: 1.1, d: {"y":"#f4d24f","r":"#d9463e","p":"#9a5bd0"} };
SPR.c_sapo = ["................","..kkk......kkk..",".kyykkkkkkkkyyk.",".kykeeeeeeeekyk.","kkeeeeeeeeeeeekk","keeeepeeeepeeeek","keeeeeeeeeeeeeek","keeEEEEEEEEEEeek","kekkkkkkkkkkkkek","kerrrrrrrrrrrrek","keeeEEeeeeEEeeek","keEeeeeeeeeeeEek",".kkeeeeeeeeeekk.","kkekeekeekeekekk","kekkkkkkkkkkkkek","................"];
CRE_LOOK.sapo = { b: 'c_sapo', s: 0.9, d: {"p":"#9a5bd0","y":"#f4d24f"} };
SPR.c_cocodrilo = ["................","................","................","..kk...k.k.k.k..",".kEykkkkEkEkEkkk","kEEEEEEEEEEEEEEk","kxkxkxEEEeEeEEkk","kkkkkEEEEEEEkk..","....kEkkEkkEk...","....kk.kk.kk....","................","................","................","................","................","................"];
CRE_LOOK.cocodrilo = { b: 'c_cocodrilo', s: 1.5, d: {} };
SPR.c_triton = ["................","...q.q..........","..kkqkqk........",".kuuuuuukk......",".kuyukuuuuukk...","kuuuuuuuuuuuuk..",".kkuuaaaaauuuuk.","..kuuuaaaauuuuuk","..kukuuuuukkuuak","..kuk.kukk..kkak","..kk..kk.....kk.","................","................","................","................","................"];
CRE_LOOK.triton = { b: 'c_triton', s: 0.95, d: {"q":"#e585b8","y":"#f4d24f","a":"#66d0ea"} };
SPR.c_tejedora = [".......kk.......",".......kk.......","......kkkk......",".....kddddk.....","kk..kdyddydk..kk",".kk.kddddddk.kk.","..kkkkddddkkkk..","k.kkPPPPPPPPkk.k",".kkPPwPPPPwPPkk.","kkkPPPwPPwPPPkkk","k.kkPPPPPPPPkk.k","..k.kPPPPPPk.k..",".....kkkkkk.....","................","................","................"];
CRE_LOOK.tejedora = { b: 'c_tejedora', d: {"y":"#f4d24f","d":"#3a3744"} };
SPR.c_viuda = ["................","kk............kk",".kk...kkkk...kk.","..kk.kddddk.kk..","k..kkkddddkkk..k","kk.kmddddddmk.kk",".kkkddrrrrddkkk.","..kkdddrrdddkk..","..kkdddrrdddkk..","k.kkddrrrrddkk.k",".k.kkddddddkk.k.","k..kkkkkkkkkk..k","................","................","................","................"];
CRE_LOOK.viuda = { b: 'c_viuda', s: 0.85, d: {"r":"#d9463e","d":"#2a2430","m":"#6b6877"} };
SPR.c_tarantula = ["................","................","................","....kkkkkkkk....","kk.kbbbbbbbbk.kk",".kkkbrbrrbrbkkk.","kkkkbbbbbbbbkkkk",".kbkkbbbbbbkkbk.","kkkbBbbBBbbBbkkk","kbkbbbbbbbbbbkbk","kbkbbBbbbbBbbkbk","kk.kbbbbbbbbk.kk","k...kkkkkkkk...k","................","................","................"];
CRE_LOOK.tarantula = { b: 'c_tarantula', s: 1.2, d: {"r":"#d9463e"} };
SPR.c_arcristal = ["................",".......kk.......","......kaak......",".....kawwak.....","k...kawaawak...k",".k..kakkkkak..k.","..kkkaaaaaakkk..","k.kkaawaawaakk.k",".kkaaawaawaaakk.","kkkaawaaaawaakkk","k.kkaaaaaaaakk.k","..k.kaaaaaak.k..",".....kkkkkk.....","................","................","................"];
CRE_LOOK.arcristal = { b: 'c_arcristal', d: {"a":"#8fe6f5","w":"#eafcff"} };
SPR.c_escdunas = ["......kkkkk.....",".....kbbbbbk....","....kbkkkkbbk...","....krk..kbbbk..","....kk....kbbk..","kkk.....kkbbk...","kbbkkkkkkbbbk...","kbkbbBbbbbbk....","kkkkbbBBbbbk....","..kkbbbbbbk.....",".k.kk.kk.kk.k...","k.k.k.k.k.k.k...","................","................","................","................"];
CRE_LOOK.escdunas = { b: 'c_escdunas', s: 1.15, d: {"b":"#d2a46a","B":"#a8713f"} };
SPR.c_nieblaar = ["................","................",".....kkkkkk.....","....kllllllk....","k..kklwllwlkk..k",".kkkllllllllkkk.","..kkllllllllkk..","k.kkmmmmmmmmkk.k",".kkmmwmmmmwmmkk.","kkkmmwmwwmwmmkkk","k.kmmmmmmmmmmk.k","..k.kmmmmmmk.k..",".....kkkkkk.....","..l.l......l.l..",".l....l..l....l.","................"];
CRE_LOOK.nieblaar = { b: 'c_nieblaar', s: 1.05, d: {"l":"#c8c6d6","m":"#8a88a0","w":"#f4f2fa"} };
SPR.c_treant = ["...kkkkkkkkkk...","..kecceEeeccek..",".kecEeeeccEeeek.",".kEeeccEeeecEek.","..kkeEeeeEekk...",".kk.kbbbbbk.kk..","kbbkbybbybkkbbk.","kBbbkbbbbbkbbBk.","kbbk.kbkkbk.kbk.",".kk.kbbBbbbk.kk.","....kbbBbbbk....","....kbbkkbbk....","...kbbk..kbbk...","..kbbbk..kbbbk..","..kkkkk..kkkkk..","................"];
CRE_LOOK.treant = { b: 'c_treant', s: 1.5, d: {} };
SPR.c_hongo = ["................","....kkkkkkkk....","..kkrrwwrrrrkk..",".krrrwwrrrwwrrk.",".krwwrrrrrwwrrk.","krrwwrrrwrrrrrrk","kRrrrrrwwrrrrRRk","kkRRRRRRRRRRRkkk","..kkxxxxxxxkk...","...kxkxxxkxk....","...kxxxxxxxk....","...kxxkkkxxk....","...kXxxxxxXk....","..kkXXXXXXXkk...",".g..kkkkkkk..g..","..g.........g..."];
CRE_LOOK.hongo = { b: 'c_hongo', d: {"g":"#b5e06a"} };
SPR.c_plantacarn = ["................","...kkkk.........","..krrrrkk.......",".krrRrrrrk......","krrrRrrrrrk.....","kwkwkwkRrrk.....","kPPPPPPPPk......","kwkwkwkwrk......",".krrrrrrRkk.....","..kkRRRRkEk.....","......kEEek.....","..kkk.kEek.kk...",".keeEkkEekeek...","keeeEEkEEEeEEk..",".kkkkEEEEEkkk...","......kkkk......"];
CRE_LOOK.plantacarn = { b: 'c_plantacarn', s: 1.2, d: {"P":"#3a1a4a"} };
SPR.c_liana = ["................","..kk......kk....",".kecek...kece...",".kEeek.kkeEek...","..kEek.kEek.....","...kekkEeeekk...","..kkeeeeEeeEek..",".kecekyeeyekeek.",".kEeekeeEeekEek.","..kEeeeEEeeeek..",".kk.kEeeeeEk.kk.","kecekeEkkEekecek","kEek.kek.kek.kEk",".kek.kk...kk.kek","..kk.........kk.","................"];
CRE_LOOK.liana = { b: 'c_liana', s: 1.3, d: {} };
SPR.c_florsolar = [".....kkkkkk.....","..kk.kyyyyk.kk..",".kyykyYyyYkkyyk.",".kyYkyyyyyykYyk.","..kykbbnnbbkyk..",".kyykbknnkbkyyk.",".kyYkbbbbbbkYyk.",".kyykbBnnBbkyyk.","..kk.kbkkbk.kk..","...k..kEek..k...",".kkEk.kEek.kEkk.","kEeeEkkEekkEeeEk",".kkeEEkEeEEekk..","...kkeEEEEek....",".....kkEEkk.....","......kkkk......"];
CRE_LOOK.florsolar = { b: 'c_florsolar', d: {} };
SPR.c_musgo = ["................","................","................",".....kkkkkk.....","...kkcceeccekk..","..kceeEeecceecek",".kceEeeeeeEeeek.",".kecekeeeekEeck.","kceeekeeeekeeeEk","kEeeeeeccEeeEeek","keEeEEeeeeEEeEek","kEeeeEEeeEeeeEek",".kEEeEEEEEEEEEk.","..kkkEEEEEEkkk..",".....kkkkkk.....","................"];
CRE_LOOK.musgo = { b: 'c_musgo', s: 1.1, d: {} };
SPR.c_diablillo = ["................","...k......k.....","..kRk....kRk....","..kRRkkkkRRk.kk.","...kmmmmmmmkkmmk","...kwwmmwwmkmmmk","...kmmmmmmmkmmk.","...kmwwwwmkkmk..",".o..kmmmmkmk....","oyo.kmmmmkk.....",".ok.kmmmmk......","..kmkmmmmkmk....","...k.kmmk.k.kk..","....kdk.kdk.kmk.","....kkk.kkk..kk.","................"];
CRE_LOOK.diablillo = { b: 'c_diablillo', s: 0.85, d: {"o":"#ff9a2c","R":"#c0302a","m":"#8a8696","w":"#ffd84a","d":"#4a4658"} };
SPR.c_sabinf = ["................","...k....oo.o....","..kdk..ooyooo...",".kddkkkkdoroo...","kddddddddddddk..","kodkddddddddddk.","kddddddddddddddk",".kkddddddddddddk","..kddddddddddmk.","...kddkddkddkk..","...kdk.kdk.kdk..","...kdk.kdk.kdk..","..kdmk.kdmkkdmk.","..kkkk.kkk.kkk..","................","................"];
CRE_LOOK.sabinf = { b: 'c_sabinf', s: 1.1, d: {"d":"#2c2430","m":"#5a4c60","o":"#ff7a1a","y":"#ffd23a","r":"#d9302a"} };
SPR.c_cadenas = ["..kk......kk....",".kRRk....kRRk...",".kRRkkkkkkRk....","..kkrrrrrrkk....","...krykkyrk.....","...krrrrrrk..ll.","..kkrkwwkrkk.lk.",".klklrrrrlklk.l.",".kl.krrrrk.lk.l.",".klkkrllrkklk.l.",".kl..krrk..lkkl.","..lk.krrk..kl.k.","...ll.kk.kk.l...","....kkrk.krkk...","....kkkk.kkkk...","................"];
CRE_LOOK.cadenas = { b: 'c_cadenas', s: 1.3, d: {"r":"#b0302a","R":"#6a1a22","l":"#a9a7b4","y":"#ffd23a","w":"#ffe8c0"} };
SPR.c_sucubo = [".k..k....k..k...","kPk.kk..kk.kPk..","kPPkqkkkkqkPPk..","kPPPkqqqqkPPPk..",".kPPkqqqqkPPk...","..kkkqkkqkkk....","...kqqqqqqqk....","..kkqqwwqqkk....",".kPkkPPPPkkPk...","kPPkkPrPPkkPPk..","kPk.kPPPPk.kPk..",".k..kPPPPk..k..k","....kPkkPk...kPk","....kPk.kPkkkkPk","....kkk.kkk..kk.","................"];
CRE_LOOK.sucubo = { b: 'c_sucubo', d: {"q":"#b87aa8","P":"#5a2f7a","r":"#ff4a8a","w":"#ffd24a"} };
SPR.c_bruto = ["kk..........kk..","kRk.kkkkkk..kRk.",".kRkkRRRRkkkRk..",".kRRkRykyRkRRk..","..kkkRRRRRkkk...","...kRkwkwkRk....",".kkkRRRRRRkkkk..","kRRRkRRrrRkRRRk.","kRRRRkRrrRkRRRRk","kRRRkkRRRRkkRRRk",".kkk.kRRRRk.kkk.",".....kRkkRk.....","....kRRk.kRRk...","...kRRRk.kRRRk..","...kkkkk.kkkkk..","................"];
CRE_LOOK.bruto = { b: 'c_bruto', s: 1.3, d: {"R":"#9a2a2e","r":"#cc4a3a","y":"#ffd23a","w":"#f5f0dc"} };
SPR.c_senorbr = ["..o.o.oo.o.o....","..okoooooook....","...kooyyook.....","...kkkkkkkk.....","...kddddddk.....","...kdoddodk.....","..kkddddddkk....",".kddkddmmdkddk..","kdddkdmmmdkdddk.","kddokddddddkodk.",".kdkkdoddodkkdk.","..kkdddoodddk...","..kdddddddddk...",".kdddmdddmdddk..",".kmdddddddddmk..","..kkmmkkkmmkk..."];
CRE_LOOK.senorbr = { b: 'c_senorbr', s: 1.35, d: {"d":"#3a2a3a","m":"#6a5a6a","o":"#ff8a1a","y":"#ffe04a"} };
SPR.c_sabpes = ["................",".........PP.PP..","..kk....PpPPpPk.",".kxxkkkkpPpPPPk.","kxkxxxxxPPpPPpk.","kxxxxxxxxxPPPk..",".kkxkxxxxxxxPk..","..kxkxkxkxxkk...","...kxxxxxxxk....","..kkxkkxkkxk....","..kxk.kxk.kxk...","..kxk.kxk.kxk...",".kxxk.kxxkkxxk..",".kkkk.kkk.kkk...","................","................"];
CRE_LOOK.sabpes = { b: 'c_sabpes', s: 1.1, d: {"P":"#3a2a5a","p":"#7a5ab0","x":"#e8e4d0","k":"#14101c"} };
SPR.c_cuervoecl = ["................",".........kk.....","...kk...kddk....","..kddkkkddddk...",".kddddkddddddk..","kyykddddddddddk.","kyokkdddddddddk.",".kkdkddddddddddk","...kdddmddddmdk.","....kddddddmdk..",".....kkdddddk...","......kyk.kyk...",".....kyk..kyyk..","......kk...kk...","................","................"];
CRE_LOOK.cuervoecl = { b: 'c_cuervoecl', s: 0.95, d: {"d":"#26222e","m":"#4a4458","y":"#ffd23a","o":"#a07a2a"} };
SPR.c_ciervobr = [".w...w..w.......",".ww.www.ww......","..wwwkwww.......","...kuuuk........","..kuukuuk.......",".kuuuuuuuk......","kkuukuuuuk......",".kkkkuuuk.......","....kuuuuk......","....kuuuuuuuuuk.","...kuuuuuuuuuuk.","...kuuuwuuuuwuk.","...kuk.kuk.kukk.","...kuk.kuk.kuk..","...kkk.kkk.kkk..","................"];
CRE_LOOK.ciervobr = { b: 'c_ciervobr', d: {"u":"#8aa8c0","w":"#e6f0f8","k":"#2a3550"} };
SPR.c_gatomed = ["................","..k.k...........",".kdkdk..........",".kddddk.....kk..","kdyddydk...kddk.","kdkddkdk...kdk..",".kdddddk..kdk...","..kkddddkkdk....","..kddddddddk....",".kdddddddddk....",".kdmdddddmdk....",".kddddddddddk...","..kddkkkkddk....","..kkkk..kkkk....","................","................"];
CRE_LOOK.gatomed = { b: 'c_gatomed', s: 0.95, d: {"d":"#1e1a2c","m":"#4a4060","y":"#ffe030"} };
SPR.c_torotin = [".w...........w..",".wk.........kw..","..wkkkkkkkkkkw..","..kwdddddddddk..",".kdddddddddddddk","kdkddddddddddddk","kwkkdddddmmmmddk","kkdkddddddmmmddk",".kdddddddddddddk","..kkddddddddddk.","...kdkddkddkdk..","..a.kdk.kdk.kdk.",".aa.kdk.kdk.kdk.",".a..kwk.kwk.kwk.","....kkk.kkk.kkk.","................"];
CRE_LOOK.torotin = { b: 'c_torotin', s: 1.3, d: {"d":"#22202e","m":"#44405a","w":"#d8dce8","a":"#a8e8f8"} };
SPR.c_tejsue = ["................","k.k..........k.k",".kpk..kkkk..kpk.","..kpk.kPPPkkpk..",".k.kpkPpppPkpk.k",".kk.kpPpppPpk.kk","k.kkPpwppwPkkk.k","...kkPppppppPkk.",".kkpkkPppppPkkpk","kk.kpkPPppPPkpk.","k..kpk.kPPk.kpk.","...kk..kPPk..kk.",".......kkkk.....","................","................","................"];
CRE_LOOK.tejsue = { b: 'c_tejsue', s: 1.1, d: {"P":"#6a3aa0","p":"#b090e8","w":"#f0f8ff","k":"#1c1230"} };
SPR.c_ojo = ["................","....kkkkkkkk....","..kkAAAAAAAAkk..",".kAAAkkkkkkAAAk.",".kAAkwwwwwwkAAk.","kAAkwwwIIwwwkAAk","kAAkwwIIkIwwkAAk","kAAkwwIIIIwwkAAk",".kAAkwwIIwwkAAk.",".kAAAkwwwwkAAAk.","..kAAAkkkkAAAk..","...kkAAAAAAkk...","....kFkFkFkk....","...kF.kF.kF.....","................","................"];
CRE_LOOK.ojo = { b: 'c_ojo', d: {"A":"#b0506a","F":"#6e2a48","I":"#3fa0e0"} };
SPR.c_devsom = ["................","..k..........k..",".kAk..kkkk..kAk.",".kAAkkAAAAkkAAk.","..kAAAAAAAAAAk..","..kAAyyAAyyAAk..",".kAAAyykAyykAAk.",".kAAAAAAAAAAAAk.","kAAAAkwkkwkAAAAk","kAFAAkkkkkkAAFAk","kAAAAAAAAAAAAAAk",".kAFAAkAAkAAFAk.",".kAAkkAAAAkkAAk.","kAAk.kAFAAk.kAAk","kkk...kkkk...kkk","................"];
CRE_LOOK.devsom = { b: 'c_devsom', s: 1.2, d: {"A":"#2a1f3d","F":"#6a52a0","y":"#ffe14a","w":"#ffffff","k":"#0e0a18"} };
SPR.c_tentabis = ["................","....kkkk........","...kAAAAk.......","..kAFAAAAk......","..kAAAAAAk.kkk..","...kAAAAAkkAAFk.","....kkAAAAAAAAk.",".....kAAFAAAAk..","..kkkkAAAAkkk...",".kAAAFAAAAk.....","kAFAAAkkAAAk....","kAAAAk..kAFAk.kk",".kkk...kAAAAkAAk","......kAAFAAAAFk",".....kAAAAkkkkk.","...kkkkkkk......"];
CRE_LOOK.tentabis = { b: 'c_tentabis', s: 1.5, d: {"A":"#5a2a7a","F":"#d06ad0","k":"#1d0f2a"} };
SPR.c_mimico = ["................","..kkkkkkkkkkkk..",".kBBBBBBBBBBBBk.",".kBBrrBBBBrrBBk.",".kBYBBBBBBBBYBk.","kkkkkkkkkkkkkkkk","kRwRRwRRwRRwRRwk","kRRRRRRqqRRRRRRk","kRRwRRwRRwRRwRRk","kkkkkkkkkkkkkkkk","kBBBBBBBBBBBBBBk","kBYBBBBzzBBBBYBk","kBBBBBBzYBBBBBBk","knBBBBBBBBBBBBnk",".kkkkkkkkkkkkkk.","................"];
CRE_LOOK.mimico = { b: 'c_mimico', s: 1.2, d: {} };
SPR.c_susurrador = ["................",".....kkkkkk.....","....kAAAAAAk....","...kAAFFAAAAk...","..kAkkkkkkkkAk..",".kAAkakkakkakAk.",".kAAkkkaakkkkAk.",".kAAAkkkkkkAAAk.","..kAAAAAAAAAAk..",".kAAFAAAAAAAAAk.",".kAAFAAAAAAAAAk.","kAAAAAAAAAAAAAAk","kAAkAAAkAAAkAAAk",".k.kAk.kAk.kAk..","................","................"];
CRE_LOOK.susurrador = { b: 'c_susurrador', d: {"A":"#3b2a6a","F":"#6a4fb0"} };
SPR.c_espastral = ["................",".......kk.......","......kFFk......",".....kAFFAk.....",".kk.kAAAAAAk.kk.","kAAkAACAACAAkAAk",".kAAAAAAAAAAAAk.","..kAAWAAAAAWAk..","...kAAAAAAAAk...","....kAAFAAAk....",".....kAAAAk.....","....kAAkAAAk....","...kAAk.kAAk....","..kAk....kAk....",".kk........kk...","................"];
CRE_LOOK.espastral = { b: 'c_espastral', s: 1.1, d: {"A":"#4a3aa0","F":"#9a7af0","W":"#e8e0ff","C":"#30e0e0"} };
SPR.c_slimev = ["................","................","................",".....kkkkkk.....","....kcceeeek....","...kcceeeeeek...","..kceeeeeeeeek..","..keewweeewweek.",".keeekkeeekkeek.",".keeeeeeeeeeeek.",".kEeeeeeeeeeeEk.",".kEEEEEEEEEEEEk.","..kkkkkkkkkkkk..","................","................","................"];
CRE_LOOK.slimev = { b: 'c_slimev', d: {} };
SPR.c_cubo = ["................","..kkkkkkkkkkkk..",".kWWAAAAAAAAAFk.",".kWAAAAAAAAAAFk.",".kAAAAAAAAAAAFk.",".kAAAAAAAAAAAFk.",".kAAAxxxxAAAAFk.",".kAAAxkxkAAAAFk.",".kAAAAxxxAAyyFk.",".kAAAAAAAAAyyFk.",".kAAAAAAAAAAAFk.",".kAAAAAAAAAAFFk.",".kFFFFFFFFFFFFk.","..kkkkkkkkkkkk..","................","................"];
CRE_LOOK.cubo = { b: 'c_cubo', s: 1.3, d: {"A":"#9fe6f0","F":"#5cb0cc","W":"#e8fcff"} };
SPR.c_slimeac = ["................","................","................","....kkkkk..kk...","..kkAAWAAkkWWk..",".kAAAAAAAAkkkk..",".kAAAAAAAAAAAk..","kAAAwkAAAwkAAAAk","kAAAkkAAAkkAAAAk","kAFAAAAAAAAAFAAk","kAAAAAkkkkAAAAAk","kAAFAAAAAAAAFAAk",".kkAAkAAAAkAAkk.","...kFk.kAAk.kFk.","....k...kk..k...","................"];
CRE_LOOK.slimeac = { b: 'c_slimeac', d: {"A":"#d8e03a","F":"#98a820","W":"#f8fcb0"} };
SPR.c_baba = ["................","................","................",".......kkkkkk...","......kAWWAAAk..",".....kAWAAAAAAk.",".....kAAAAAAAAAk",".....kAwwAAwwAAk","..kkk.kAkkAAkkAk",".kAAAkkAAAAAAAAk","kAWAAAAAAAAAAAFk","kAAkAAAAAAAAAFFk","kAAAAAAAAAAFFFFk",".kFFFFkFFFFFFFk.","..kkkk.kkkkkkk..","................"];
CRE_LOOK.baba = { b: 'c_baba', d: {"A":"#a05ad8","F":"#6a3a98","W":"#d8a8f0"} };
SPR.c_slimemag = ["................",".....y....y.....","....yoy..yoy....","....ooyyyyoo....","...kkkooooookk..","..kAAFkLLkAAAk..",".kAAAAAAAAAFAAk.",".kAAyyAAAAyyAAk.",".kAAyyAALAAAAAk.","kAFAAALLAAAALAAk","kAAALAAAAFAALAAk","kAFAAAAAAAAAAAAk",".kAAALAAAALAAAk.","..kkkkkkkkkkkk..","................","................"];
CRE_LOOK.slimemag = { b: 'c_slimemag', s: 1.2, d: {"A":"#3a2a2a","F":"#5a4040","L":"#ff7a1a","Y":"#ffd040"} };
SPR.c_lodo = ["................",".kk..........k..","kAAk........kAk.","kAAk..kkkk..kAk.",".kAAkkAAAAkkAk..",".kAAAAWAAAAAAk..","..kAAAWWAAAAAk..","..kAAAAAAAAAAk..",".kAAwkAAAwkAAAk.",".kAAAAAAAAAAAAk.","kAAAFAAAAAAFAAAk","kAAAAAAAAAAAAAAk","kAFAAAAFAAAAAFAk","kAAAAAAAAAAAAAAk",".kFFkFFFFFFkFFk.","..kk.kkkkkk.kk.."];
CRE_LOOK.lodo = { b: 'c_lodo', s: 1.3, d: {"A":"#6b4a28","F":"#4a3018","W":"#8a6a40"} };
function creSpr(t) { const l = CRE_LOOK[t]; return l ? l.b : t; }

const SPR_PAL = { k: '#1b1522', d: '#3a3744', m: '#6b6877', l: '#a9a7b4', w: '#eceaf2', n: '#4a2e1b', b: '#7a4a28', B: '#a8713f', z: '#d2a46a', S: '#f0c096', s: '#c88a62', r: '#d9463e', R: '#8a2430', o: '#ec8a2c', y: '#f4d24f', Y: '#c79a22', e: '#58b04c', E: '#2f7038', c: '#98d95a', u: '#4a7be0', U: '#28458f', a: '#66d0ea', p: '#9a5bd0', P: '#54307e', q: '#e585b8', K: '#17121c', J: '#44344a', N: '#6b3a1a', x: '#f5f0dc', X: '#cfc7a8', g: '#7c8f5a', G: '#59683e' };

// 16x16, '.' = transparente. Letras: ver SPR_PAL. Dinámicas: T/t equipo, H/h casco, C/D pechera.
SPR.unit = [
'................',
'.....kkkkkk.....',
'....khHHHHhk....',
'...khHHHHHHhk...',
'...khHSSSSHhk...',
'...khSkSSkShk...',
'....kSSSSSSk....',
'.....kSSSSk.....',
'...kkCCCCCCkk...',
'..kSkCTTTTCkSk..',
'..kSkCTTTTCkSk..',
'..kskDTTTTDkskk.',
'...kkDDttDDkk...',
'....knnkknnk....',
'....kBBkkBBk....',
'....kkkk.kkkk...'
];
SPR.lobo = [
'................',
'................',
'..k.k...........',
'.kmkmk......kk..',
'.kmmmmkkkkkkmmk.',
'kmmwmmmmmmmmmmmk',
'kkmmkmmmmmmmmmk.',
'.kmmmmmmmmmmmk..',
'..kmmwwwwmmmk...',
'..kmmmmmmmmmk...',
'...kmk.kmkkmk...',
'...kmk.kmk.kmk..',
'...kdk.kdk.kdk..',
'...kkk.kkk.kkk..',
'................',
'................'
];
SPR.ciervo = [
'..k..k..........',
'.kBk.kBk........',
'..kBkBk.........',
'...kBBk.....k...',
'....kBkkkkkkBk..',
'...kkBBBBBBBBBk.',
'..kBBkBBBBBBBBk.',
'..kBBBBBBBBBBk..',
'...kkBBBBBBBBk..',
'....kBBwwwBBk...',
'....kBk.kBkkBk..',
'....kBk.kBk.kBk.',
'....kbk.kbk.kbk.',
'....kkk.kkk.kkk.',
'................',
'................'
];
SPR.jabali = [
'................',
'................',
'................',
'.....kk.........',
'..kkkbbkkkkkk...',
'.kbbbbbbbbbbbkk.',
'kbwkbbbbbbbbbbbk',
'kbbbbbbnbnbnbbk.',
'.kwbbbbbbbbbbk..',
'..kkbbbbbbbbbk..',
'...kbk.kbkkbk...',
'...kbk.kbk.kbk..',
'...kkk.kkk.kkk..',
'................',
'................',
'................'
];
SPR.oso = [
'................',
'..kk....kk......',
'.knnk..knnk.....',
'.knnkkkknnk.....',
'..knnnnnnnk.....',
'..knSnnnSnnk....',
'..knnnknnnk.kk..',
'.kknnnnnnnkknnk.',
'kbbnnnnnnnnnnnnk',
'kbbbnnnnnnnnnnk.',
'kbbbbnnnnnnnnk..',
'.kbbbnnnnnnnk...',
'..kbk.kbk.kbk...',
'..kbk.kbk.kbk...',
'..kkk.kkk.kkk...',
'................'
];
SPR.conejo = [
'................',
'...k.k..........',
'..kwkwk.........',
'..kwkwk.........',
'..kwSwk.........',
'..kwwwkk........',
'.kwkwwwwk.......',
'.kwwwwwwwk..kk..',
'kkwwwwwwwwkkwwk.',
'kwwwwwwwwwwwwwk.',
'.kwwwwwwwwwwwk..',
'..kkwwkkwwkkk...',
'...kwwk.kwwk....',
'...kkkk.kkkk....',
'................',
'................'
];
SPR.cabra = [
'................',
'.kk.............',
'kXXk....kk......',
'kXkk...kXk......',
'.kkkkkkkXXk.....',
'.kwwwwwkkk......',
'kwSwwwwwwwwkk...',
'kwwwwwwwwwwwwk..',
'.kwwwwwwwwwwwk..',
'..kwwwwwwwwwk...',
'..kwk.kwk.kwk...',
'..kwk.kwk.kwk...',
'..kdk.kdk.kdk...',
'..kkk.kkk.kkk...',
'................',
'................'
];
SPR.toro = [
'................',
'................',
'.kk........kk...',
'kwwk......kwwk..',
'.kkkkkkkkkkkk...',
'..kbbbbbbbbbk...',
'.kbSbbnbbbbbbk..',
'kbbbbbbbbbbbbbkk',
'kbbbbbbbbbbbbbbk',
'.kbbbbbbbbbbbbk.',
'..kbbbbbbbbbbk..',
'..kbk.kbkk.kbk..',
'..kbk.kbk..kbk..',
'..kdk.kdk..kdk..',
'..kkk.kkk..kkk..',
'................'
];
SPR.tortuga = [
'................',
'................',
'................',
'.....kkkkkk.....',
'...kkeEeEeEkk...',
'..kEeEeEeEeEEk..',
'.kEeEeEkEeEeEEk.',
'kSSkEeEeEeEeEEk.',
'kSkSkEEEEEEEEk..',
'.kkk.kkkkkkkk...',
'..kSk.kSk.kSk...',
'..kkk.kkk.kkk...',
'................',
'................',
'................',
'................'
];
SPR.murcielago = [
'................',
'................',
'.k..........k...',
'kPk........kPk..',
'kPPk..kk..kPPk..',
'kPPPkkPPkkPPPk..',
'kPkPPkPPkPPkPk..',
'kk.kPPPPPPk.kk..',
'....kPrPPrPk....',
'.....kPPPPk.....',
'.....kkPPkk.....',
'......kwwk......',
'......kkkk......',
'................',
'................',
'................'
];
SPR.serpiente = [
'................',
'................',
'................',
'.....kkkk.......',
'....kEEEEk......',
'...kEeSeEk......',
'...kErEEEkkk....',
'....kkEEEEEEk...',
'.....kkkkkEEEk..',
'...kk.....kEEk..',
'..kEEkkkkkEEk...',
'.kEEeeEEEEEk....',
'kEEEEEEEkkk.....',
'.kkkkkkk........',
'................',
'................'
];
SPR.arana = [
'................',
'................',
'k...k......k...k',
'.k..k.kkkk.k..k.',
'..k.kkddddkk.k..',
'k.kkdddrddddkk.k',
'.kkddrdddrddkk..',
'..kkddddddddkk..',
'.k..kdddddddk.k.',
'k..k.kkddkk.k..k',
'.....k.kk.k.....',
'....k........k..',
'................',
'................',
'................',
'................'
];
SPR.escorpion = [
'................',
'.....kkkk.......',
'....koook.......',
'.....kook.......',
'..kk..kook......',
'.kook.kook......',
'.kookkkookkk....',
'..kkoooooooook..',
'kk..koSooSoook..',
'kook.kooooook...',
'.kkk.k.kk.k.k...',
'....k.k..k.k....',
'................',
'................',
'................',
'................'
];

SPR.goblin = [
'................',
'................',
'.kk.......kk....',
'kEEkkkkkkkEEk...',
'.kEEEEEEEEEk....',
'..kEyEEEyEk.....',
'..kEkEEEkEk.....',
'..kEEEwEEEk.....',
'...kkEEEkk......',
'..kbbkEkbbk.....',
'.kSkbbbbbkSk....',
'.kkkbbbbbkkk....',
'...kbbkkbbk.....',
'...kEk..kEk.....',
'..kkkk..kkkk....',
'................'
];
SPR.esqueleto = [
'................',
'....kkkkkkk.....',
'...kxxxxxxxk....',
'..kxxxxxxxxxk...',
'..kxkkxxxkkxk...',
'..kxkkxxxkkxk...',
'...kxxxkxxxk....',
'....kkxxxkk.....',
'..kkkxkxkxkkk...',
'.kxkkxXxXxkkxk..',
'.kxk.kxxxk.kxk..',
'.kxk.kXxXk.kxk..',
'..k..kxkxk..k...',
'.....kxkxk......',
'....kxxkxxk.....',
'....kkkkkkk.....'
];
SPR.orco = [
'................',
'....kkkkkk......',
'...kEEEEEEk.....',
'..kEEEEEEEEk....',
'..kEyEEEEyEk....',
'..kEkEEEEkEk....',
'..kEEwEEwEEk....',
'...kEwEEwEk.....',
'.kkkkEEEEkkkk...',
'kEEkRRRRRRkEEk..',
'kEEkRRddRRkEEk..',
'kEEkddddddkEEk..',
'.kkkkddddkkkk...',
'...kbbkkbbk.....',
'...kbbk.kbbk....',
'..kkkkk.kkkkk...'
];
SPR.troll = [
'..kkkkkkkk......',
'.kggggggggk.....',
'kggGgggGgggk....',
'kgyGgggGygk.....',
'kggggkkggggk....',
'.kggkwkwkgk.....',
'..kkkkkkkk......',
'.kggkGGGGkggk...',
'kgggkGggGkgggk..',
'kgggkggggkgggk..',
'kgGgkggggkgGgk..',
'.kkgkggggkgkk...',
'...kggkkggk.....',
'...kggk.kggk....',
'..kkkkk.kkkkk...',
'................'
];
SPR.bandido = [
'................',
'....kkkkkk......',
'...kddddddk.....',
'..kddddddddk....',
'..kdkkkkkkdk....',
'..kdSkSSkSdk....',
'...kddddddk.....',
'..kkkddddkkk....',
'.kSkkrrrrkkSk...',
'.kSkdrRRrdkSk...',
'..kkdrRRrdkk.k..',
'...kddddddk.kwk.',
'...kdkkkkdk.kwk.',
'...kdk..kdk.kbk.',
'..kkkk..kkkk.k..',
'................'
];
SPR.zombi = [
'................',
'....kkkkkk......',
'...kggggggk.....',
'..kggggggggk....',
'..kgrkgggkrk....',
'..kgkkgggkkk....',
'...kgggkkgk.....',
'....kkgggkk.....',
'..kkkEEEEkkkk...',
'.kgkkEEEEkkgggk.',
'.kggkEREEkggkkk.',
'.kkkkEEEEkkk....',
'...kEEkkEEk.....',
'...kEEk.kEEk....',
'..kkkkk.kkkkk...',
'................'
];
SPR.fantasma = [
'................',
'....kkkkkk......',
'...kwwwwwwk.....',
'..kwwwwwwwwk....',
'..kwkkwwkkwk....',
'..kwkkwwkkwk....',
'..kwwwkkwwwk....',
'..kwwwwwwwwk....',
'..kwwwwwwwwk....',
'.kwkwwwwwwwkwk..',
'.kwwkwwwwwwkwk..',
'..kwwkwwwwkwwk..',
'..kwkkkwwkkkwk..',
'...k..kwwk..k...',
'................',
'................'
];
SPR.golem = [
'................',
'...kkkkkkkk.....',
'..kmmmmmmmmk....',
'..kmkaakaakmk...',
'..kmmmmmmmmk....',
'.kkkkmmmmkkkk...',
'kmmmkdmmdkmmmk..',
'kmlmkmmmmkmlmk..',
'kmmmkmmmmkmmmk..',
'kmlmkmlmmkmlmk..',
'.kkkkmmmmkkkk...',
'...kmmkkmmk.....',
'...kmmk.kmmk....',
'..kmmmk.kmmmk...',
'..kkkkk.kkkkk...',
'................'
];

SPR.reylobo = [
'..y.y.y.........',
'..kyYyYk........',
'.kkkkkkkkk......',
'kddkdkdkkdkkk...',
'kdddddddddddddk.',
'kdwyddddddddddk.',
'kkddkdddddddddk.',
'.kddddddddddddk.',
'..kddwwwwdddddk.',
'..kddmmmmdddddk.',
'..kddk.kddkkddk.',
'..kdmk.kdmk.kdmk',
'..kdmk.kdmk.kdmk',
'..kkkk.kkkk.kkkk',
'................',
'................'
];
SPR.liche = [
'...kkkkkkk......',
'..kyYyYyYyk.....',
'..kxxxxxxxk.....',
'.kxxkkxkkxxk....',
'.kxxkaxkaxxk....',
'..kxxxkxxxk.....',
'..kkxxxxxkk.....',
'.kPPkxXxkPPk.aa.',
'kPPPPkkkPPPPkaak',
'kPpPPPPPPPPPkbk.',
'kPpPPaPPaPPPkbk.',
'kPPPPPPPPPPPkbk.',
'kPpPPPPPPPPPkbk.',
'kPPPPPPPPPPPkbk.',
'.kPPPPPPPPPk.k..',
'..kkkkkkkkk.....'
];
SPR.dragon = [
'..k.........k...',
'.kRkk......kRRk.',
'.kRrRkk...kRrRk.',
'kRrrrRRkkkRrrRk.',
'kRryrRRRRRRRrRk.',
'.kRrrrRRRRRRRRk.',
'..kkRRRrrRRRRRk.',
'....kRRrrRRRRRRk',
'..kRRRRRRRRRRRk.',
'.kRrRRRyyRRRRk..',
'kRrrRkRyyRkRRk..',
'kkkkRRkRRRkRRRk.',
'....kRRk.kRRkkk.',
'....kRRk..kRRk..',
'....kkkk..kkkk..',
'................'
];
SPR.minotauro = [
'.kk..........kk.',
'kwwk........kwwk',
'kwwkkkkkkkkkkwwk',
'.kkkbbbbbbbbkkk.',
'..kbbSbbbbSbbk..',
'..kbbkbbbbkbbk..',
'..kbbbSnnSbbbk..',
'...kkbbbbbbkk...',
'..kkkbbbbbbkkk..',
'.kbbkbbddbbkbbk.',
'kbbbkbbddbbkbbbk',
'kbbbkbbbbbbkbbbk',
'.kkkkbbbbbbkkkk.',
'...kbbkkkkbbk...',
'...kbbk..kbbk...',
'..kkkkk..kkkkk..'
];
SPR.hidra = [
'.kk..kk..kk.....',
'kEEkkEEkkEEk....',
'kEykkEykkEyk....',
'kEEkkEEkkEEk....',
'.kEkkEEkkEk.....',
'..kEkEEkEk......',
'...kEEEEEk......',
'...kEEeEEEk.....',
'..kEEeEEeEEk....',
'.kEEEEEEEEEEk...',
'kEEeEEEEEEeEEk..',
'kEEEEEEEEEEEEk..',
'.kEEkEEEEkEEk...',
'..kkk.kkkk.kk...',
'................',
'................'
];
SPR.coloso = [
'....kkkkkkkk....',
'...kddddddddk...',
'..kddkoodkoodk..',
'..kdddddddddk...',
'.kkkkddddddkkkk.',
'kddddkddddkddddk',
'kdmdkdmddmkdmddk',
'kddddkddddkddddk',
'kdmdkddmmddkdmdk',
'kddddkddddkddddk',
'.kkkkkddddkkkkk.',
'...kdddkkdddk...',
'...kdddk.kddk...',
'..kddddk.kdddk..',
'..kkkkkk.kkkkk..',
'................'
];
SPR.conde = [
'....kkkkkk......',
'...kdddddk......',
'..kkSSSSSkk.....',
'.kRkSrSSrSkRk...',
'.kRkSSSSSSkRk...',
'.kRRkSwSwkRRk...',
'.kRRkkSSkkRRRk..',
'kRRRkddddkRRRRk.',
'kRRRRkddkRRRRRk.',
'kRrRRkwddkRRrRk.',
'kRRRRkddddkRRRk.',
'kRRRRkddddkRRRk.',
'kRRRRRkddkRRRRk.',
'kRrRRRkddkRRrRk.',
'kRRRRRkkkkRRRRk.',
'.kkkkkk..kkkkk..'
];
SPR.cart = [
'................',
'................',
'................',
'...kkkkkkkkkk...',
'..kBBBBBBBBBBk..',
'..kBzzBzzBzzBk..',
'..kBzzBzzBzzBk.k',
'..kBBBBBBBBBBkkb',
'..kbbbbbbbbbbkb.',
'.kkkkkkkkkkkkkk.',
'.kdmmk....kmmdk.',
'kdmddmk..kdmddmk',
'kmdkdmk..kmdkdmk',
'kdmddmk..kdmddmk',
'.kdmmk....kmmdk.',
'..kkk......kkk..'
];
SPR.builder = [
'................',
'....kkkkkkk.....',
'...kyyyyyyyk....',
'..kyyyyyyyyyk...',
'..kkyyyyyyykk...',
'...kSkSSkSk.....',
'...kSSSSSSk.....',
'....kSkkSk......',
'...kkoooookk....',
'..kSkoooookSk...',
'..kSkoYYYokSk.kk',
'..kskooooosk.kbk',
'...kkddddkk..kbk',
'....kddkddk.kmmk',
'....kBBkkBBk.kmk',
'....kkkk.kkkk...'
];
SPR.angel = [
'.....kyyyyk.....',
'....kKJKKJKk....',
'...kJKKJKKJKk...',
'.kwkKKSSSSKKkwk.',
'kwwkJSNSSNSJkwwk',
'kwxkKSSssSSKkxwk',
'kwxwkJSSSSJkwxwk',
'kwxwkKJwwJKkwxwk',
'kwxwkwwwwwwkwxwk',
'.kwwkwwYYwwkwwk.',
'..kkkwwwwwwkkk..',
'...kwwwwwwwwk...',
'...kwwxwwxwwk...',
'....kwwwwwwk....',
'.....kwwwwk.....',
'......kkkk......'
];

// Armas: se dibujan sobre el soldado (mano derecha en x=13,y=10)
SPR.w_daga = [
'................','................','................','................','................','................',
'.............w..',
'.............l..',
'.............l..',
'............YYY.',
'.............b..',
'.............Y..',
'................','................','................','................'
];
SPR.w_espada = [
'................','................',
'.............w..',
'.............lm.',
'.............lm.',
'.............lm.',
'.............lm.',
'.............lm.',
'.............lm.',
'............YYYY',
'.............b..',
'.............Y..',
'................','................','................','................'
];
SPR.w_estoque = [
'................',
'.............w..',
'.............l..',
'.............l..',
'.............l..',
'.............l..',
'.............l..',
'.............l..',
'...........YYYY.',
'............Y.Y.',
'.............b..',
'.............Y..',
'................','................','................','................'
];
SPR.w_katana = [
'................',
'..............w.',
'..............l.',
'.............wl.',
'.............l..',
'.............l..',
'.............l..',
'.............l..',
'............kkk.',
'.............r..',
'.............r..',
'.............k..',
'................','................','................','................'
];
SPR.w_hacha = [
'................','................','................',
'.............bll',
'.............bll',
'.............bl.',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'................','................','................'
];
SPR.w_hachabatalla = [
'................','................',
'..........lll.ll',
'..........llbll.',
'..........llbll.',
'..........llbll.',
'...........lbl..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'................','................','................'
];
SPR.w_lanza = [
'.............w..',
'.............l..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'................','................'
];
SPR.w_baston = [
'............aa..',
'...........aaww.',
'............aa..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'................','................'
];
SPR.w_varita = [
'................','................','................','................','................',
'.............y..',
'............yyy.',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'................','................','................','................','................'
];
SPR.w_arco = [
'................','................',
'.............bb.',
'.............wbb',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............wb.',
'.............wb.',
'.............bb.',
'................','................','................'
];
SPR.w_arcolargo = [
'................',
'.............bb.',
'.............wbb',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............w.b',
'.............wbb',
'.............bb.',
'................','................'
];
SPR.w_ballesta = [
'................','................','................','................','................','................',
'..............b.',
'.............bB.',
'.........nnnnwBb',
'.........bbbbbBb',
'..........nnnwBb',
'..............B.',
'..............b.',
'................','................','................'
];
SPR.w_maza = [
'................','................',
'............mmm.',
'...........mlmmm',
'...........mmmmm',
'............mmm.',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'................','................','................','................','................'
];
SPR.w_cimitarra = [
'................',
'................',
'..............w.',
'..............l.',
'.............wl.',
'.............l..',
'.............l..',
'.............l..',
'............YYY.',
'.............b..',
'.............Y..',
'................',
'................',
'................',
'................',
'................'
];
SPR.w_garras = [
'................',
'................',
'................',
'...........w.w.w',
'...........l.l.l',
'...........l.l.l',
'...........l.l.l',
'...........YYYYY',
'............bbb.',
'................',
'................',
'................',
'................',
'................',
'................',
'................'
];
SPR.w_pico = [
'................',
'................',
'................',
'..........llllll',
'.........wllllll',
'.........w...b.w',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'................',
'................',
'................'
];
SPR.w_mangual = [
'................',
'................',
'............mmm.',
'...........mmlmm',
'............mmm.',
'.............l..',
'.............l..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'.............b..',
'................',
'................',
'................'
];
SPR.w_shuriken = [
'................',
'................',
'................',
'................',
'................',
'.............w..',
'............www.',
'...........wwYww',
'............www.',
'.............w..',
'................',
'................',
'................',
'................',
'................',
'................'
];
SPR.w_bumeran = [
'................','................','................','................',
'...........BB...',
'..........BBBB..',
'.............BB.',
'..............B.',
'..............B.',
'.............BB.',
'................','................','................','................','................','................'
];
SPR.w_latigo = [
'................','................','................',
'..............rr',
'.............b..',
'............b...',
'............b...',
'............b...',
'.............b..',
'..............b.',
'.............b..',
'................','................','................','................','................'
];
SPR.w_guadana = [
'.........lll....',
'.......llllll...',
'......ll..B.....',
'.........lB.....',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'................','................'
];
SPR.w_orbe = [
'................','................','................','................','................',
'............aaa.',
'...........awwaa',
'...........aaaaa',
'............aaa.',
'................','................','................','................','................','................','................'
];


SPR.w_calavera = [
'................',
'................',
'................',
'.........xxxx...',
'........xxxxxx..',
'........xkxxkx..',
'........xxxxxx..',
'.........xkkx...',
'.........x.x.x..',
'.........x.x.x..',
'............B...',
'............B...',
'............B...',
'............B...',
'................',
'................'
];
SPR.w_baculosan = [
'.............c..',
'............ccc.',
'.............c..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'.............B..',
'................',
'................'
];
SPR.w_silbato = [
'................',
'................',
'................',
'................',
'................',
'.........kkkk...',
'........kmlllmk.',
'.......kmlllllmk',
'.......kmlllllmk',
'........kmmmmk..',
'.........kkkk...',
'.......yy.......',
'......y..y......',
'......y..y......',
'.......yy.......',
'................'
];

SPR.ram = ['................', '................', '................', '...kkkkkkkkkk...', '..kBBBBBBBBBBk..', '..kbbbbbbbbbbk..', '..kkkkkkkkkkkk..', '...kb......bk...', '...kb......bk...', '..kkkkkkkkkkkkkk', '.kBBBBBBBBBBBklk', '.kbbbbbbbbbbbkmk', '..kkkkkkkkkkkkk.', '..kddk....kddk..', '..kddk....kddk..', '...kk......kk...'];
SPR.cata = ['...........kmmk.', '...........kmmk.', '..........kbk...', '.........kbk....', '........kbk.....', '.......kbk......', '......kbk.......', '....kbbkkkkkkk..', '..kBBBBBBBBBBBk.', '..kbbbbbbbbbbbk.', '..kkkkkkkkkkkkk.', '...kb......bk...', '..kddk....kddk..', '..kddk....kddk..', '...kk......kk...', '................'];

return { SPR: SPR, SPR_PAL: SPR_PAL, CRE_LOOK: CRE_LOOK, creSpr: creSpr };
})();
