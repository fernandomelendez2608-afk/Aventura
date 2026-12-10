// v1.82.0 — el Dragón de Ceniza y la Hidra se dibujan más grandes (algo más de una casilla)
const fs = require('fs'), assert = require('assert');
const h = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
for (const [k, min] of [['dragon', 1.2], ['hidra', 1.2]]) {
  const m = h.match(new RegExp('\\b' + k + ": \\{ b: '" + k + "', s: ([\\d.]+) \\}"));
  assert(m, k + ' sin CRE_LOOK');
  assert(+m[1] >= min && +m[1] <= 1.6, k + ' escala fuera de rango: ' + m[1]);
  assert(new RegExp('SPR\\.' + k + ' = ').test(h), 'falta el sprite ' + k);
}
assert(/kk \* \.42/.test(h), 'la barra de vida no sigue al tamaño');
console.log('features57 OK');
