// ayuda para las pruebas: un punto de tierra firme a cierta distancia del pueblo inicial, lejos de las ciudades
'use strict';
const T = require('../public/tierras.js');
module.exports = (d, opt) => {
  const rad = (opt && opt.rad) || 250, ang = (opt && opt.ang) || 0;
  for (let extra = 0; extra < 3000; extra += 150) for (let k = 0; k < 360; k += 3) { const d2 = d + extra; const a = (ang + k) * Math.PI / 180, x = Math.round((T.CX + Math.cos(a) * d2) / 16) * 16, y = Math.round((T.CY + Math.sin(a) * d2) / 16) * 16; if (x < 400 || y < 400 || x > T.WW - 400 || y > T.WW - 400 || T.townAt(x, y, T.TOWN_R + Math.min(rad, 350) + 60)) continue; let ok = true; for (let dx = -rad; dx <= rad && ok; dx += 50) for (let dy = -rad; dy <= rad; dy += 50) if (T.isWater(x + dx, y + dy)) { ok = false; break; } if (ok) return { x, y }; }
  throw new Error('sin sitio libre a ' + d);
};
