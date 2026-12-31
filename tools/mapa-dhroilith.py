# Genera public/tierras-mapa.js a partir del JSON de Azgaar (Dhroilith). Uso: python3 -I tools/mapa-dhroilith.py mapa.json
import json, sys, numpy as np
from scipy.spatial import cKDTree
d = json.load(open(sys.argv[1])); p = d['pack']; c = p['cells']
N = 280; CS = 32; W = N * CS; S = 1000 / N
pts = np.array([x['p'] for x in c]); t = cKDTree(pts)
xs, ys = np.meshgrid((np.arange(N) + .5) * S, (np.arange(N) + .5) * S); _, idx = t.query(np.c_[xs.ravel(), ys.ravel()]); idx = idx.reshape(N, N)
h = np.array([x['h'] for x in c])[idx]; b = np.array([x['biome'] for x in c])[idx]
M = {1: 3, 2: 3, 3: 1, 4: 1, 5: 2, 6: 2, 7: 5, 8: 2, 9: 2, 10: 4, 11: 4, 12: 5}
g = np.zeros((N, N), np.int8)
for k, v in M.items(): g[b == k] = v
g[(h >= 60) & (b != 11)] = 6
g[h < 20] = 0
burgs = [x for x in p['burgs'] if x and x.get('i') and x['group'] in ('capital', 'city')]
states = {s['i']: s['name'] for s in p['states'] if s.get('i')}
# capital de inicio: la más cercana al centro con tierra firme alrededor
cx = cy = N / 2; best = None
for x in burgs:
    if x['group'] != 'capital': continue
    gx, gy = int(x['x'] / S), int(x['y'] / S)
    if g[max(0, gy - 3):gy + 4, max(0, gx - 3):gx + 4].min() == 0: continue
    dd = np.hypot(gx - cx, gy - cy)
    if best is None or dd < best[0]: best = (dd, x)
hub = best[1]; hx, hy = int(hub['x'] / S), int(hub['y'] / S)
yy, xx = np.ogrid[:N, :N]; disc = (xx - hx) ** 2 + (yy - hy) ** 2 <= 13 ** 2; g[disc & ((g == 0) | (g == 6))] = 1  # terreno llano alrededor del pueblo inicial
cities = []
for x in burgs:
    gx, gy = min(N - 1, round(x['x'] * W / 1000) // CS), min(N - 1, round(x['y'] * W / 1000) // CS)
    if g[gy, gx] == 0: continue
    cities.append([x['name'], round(x['x'] * W / 1000), round(x['y'] * W / 1000), 1 if x['group'] == 'capital' else 0, states.get(x['state'], '')[:20], int(x['population'] * 1000)])
rows = []
for r in g:
    s = ''.join(str(int(v)) for v in r); out = []; i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]: j += 1
        out.append('abcdefg'[int(s[i])] + (str(j - i) if j - i > 1 else '')); i = j
    rows.append(''.join(out))
js = "// Mapa de Tierras Rotas (Dhroilith, reducido). Generado con tools/mapa-dhroilith.py. a mar, b pradera, c bosque, d desierto, e nevado, f pantano, g montaña (RLE). Antes: 0 mar, 1 pradera, 2 bosque, 3 desierto, 4 nevado, 5 pantano, 6 montaña\n(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.TMAP = f(); })(this, function () {\n  return " + json.dumps({'n': N, 'cs': CS, 'hub': [round(hub['x'] * W / 1000), round(hub['y'] * W / 1000), hub['name']], 'rows': rows, 'cities': cities}, ensure_ascii=False, separators=(',', ':')) + ";\n});\n"
open('/home/claude/aventura-de-almas/public/tierras-mapa.js', 'w').write(js)
print('hub', hub['name'], hx, hy, 'ciudades', len(cities), 'bytes', len(js), 'tierra', float((g > 0).mean()))
