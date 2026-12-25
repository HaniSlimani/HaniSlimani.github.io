"""
Prépare les rues de la scène « ville » du site.

    python rues.py paris_54000.txt vertex.csv edge.csv donnees/carte.json donnees/rues.bin

- paris_54000.txt : les 17 958 rues de Paris du concours Hash Code 2014, tirées d'OpenStreetMap
  (https://github.com/gdalle/GoogleHashCode2014Data) ;
- vertex.csv et edge.csv : les grands axes d'Île-de-France, d'après l'IGN
  (https://github.com/ComplexNetTSP/MultilayerParis) ;
- carte.json : les contours des communes, pour retrouver le cours de la Seine, qui leur sert souvent de limite.

rues.bin contient, dans l'ordre : trois nombres (rues de Paris, axes, points de la Seine) sur 4 octets, puis les
coordonnées sur 2 octets, en pas de 2,5 m autour du centre de Paris, puis un octet par rue (1 = grand axe).
"""

import csv
import json
import math
import struct
import sys

import numpy as np
from pyproj import Transformer
from shapely import STRtree
from shapely.geometry import LineString, MultiPoint, Point

PARIS, SOMMETS, ARETES, CARTE, SORTIE = sys.argv[1:6]
X0, Y0, PAS = 652300, 6862300, 2.5
RAYON = 78_000  # au-delà, on ne voit plus rien
l93 = Transformer.from_crs(4326, 2154, always_xy=True)

# ---------- Paris : chaque rue va d'un carrefour à l'autre
lignes = open(PARIS).read().split("\n")
n, m = map(int, lignes[0].split()[:2])
carrefours = np.array([list(map(float, l.split())) for l in lignes[1:n + 1]])
xs, ys = l93.transform(carrefours[:, 1], carrefours[:, 0])
rues = []
for l in lignes[n + 1:n + 1 + m]:
    a, b = map(int, l.split()[:2])
    rues.append((xs[a], ys[a], xs[b], ys[b]))

# ---------- la région : les grands axes, sans les doubles sens
lieux = {l[0]: tuple(map(float, l[1:3])) for l in list(csv.reader(open(SOMMETS)))[1:] if l[3] == "road"}
vus, axes, autoroutes = set(), [], []
for l in list(csv.reader(open(ARETES)))[1:]:
    if l[4] != "road" or l[0] not in lieux or l[1] not in lieux:
        continue
    cle = tuple(sorted(l[:2]))
    if cle in vus:
        continue
    vus.add(cle)
    (x1, x2), (y1, y2) = l93.transform([lieux[l[0]][0], lieux[l[1]][0]], [lieux[l[0]][1], lieux[l[1]][1]])
    if math.hypot(x1 - X0, y1 - Y0) > RAYON or math.hypot(x2 - X0, y2 - Y0) > RAYON:
        continue
    axes.append((x1, y1, x2, y2))
    autoroutes.append(1 if l[5].startswith(("A", "N")) else 0)

# une rue de Paris est grande si elle longe un des grands axes de l'IGN, dans la même direction
arbre = STRtree([LineString([a[:2], a[2:]]) for a in axes])
def grande(r):
    x, y, cap = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, math.atan2(r[3] - r[1], r[2] - r[0])
    for i in arbre.query(Point(x, y).buffer(38)):
        a = axes[i]
        if arbre.geometries[i].distance(Point(x, y)) > 38:
            continue
        ecart = abs((cap - math.atan2(a[3] - a[1], a[2] - a[0]) + math.pi / 2) % math.pi - math.pi / 2)
        if ecart < 0.3:
            return 1
    return 0
grandes = [grande(r) for r in rues]
# à l'intérieur du périphérique, le plan des rues suffit
ville = MultiPoint(np.column_stack([xs, ys])).convex_hull.buffer(-60)
dehors = [i for i, a in enumerate(axes) if not ville.contains(Point((a[0] + a[2]) / 2, (a[1] + a[3]) / 2))]
axes, autoroutes = [axes[i] for i in dehors], [autoroutes[i] for i in dehors]

# ---------- la Seine : les limites communes entre une rive et l'autre, d'amont en aval
RIVES = [("94022", "94078"), ("94022", "94028"), ("94081", "94002"), ("94081", "94046"), ("94041", "94002"), ("94041", "94018"), ("75113", "75112"), ("75105", "75112"), ("75105", "75104"),
         ("75106", "75104"), ("75106", "75101"), ("75107", "75101"), ("75107", "75108"), ("75107", "75116"), ("75115", "75116"), ("92040", "75116"), ("92040", "92012"), ("92048", "92012"),
         ("92072", "92012"), ("92064", "92012"), ("92064", "75116"), ("92073", "75116"), ("92062", "75116"), ("92062", "92051"), ("92026", "92051"), ("92026", "92044"), ("92004", "92044"),
         ("92004", "92024"), ("92036", "92024"), ("92036", "93070"), ("92078", "93070"), ("92078", "93039"), ("93039", "93066"), ("92078", "93066"), ("92078", "93031"), ("92036", "93031"),
         ("92036", "95018"), ("92025", "95018"), ("92025", "95063"), ("92050", "95063"), ("92050", "78124"), ("92050", "78146"), ("92063", "78146"), ("92063", "78190"), ("78092", "78190")]
topo = json.load(open(CARTE))
(kx, ky), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
arcs = []
for arc in topo["arcs"]:
    p = np.cumsum(np.array(arc), axis=0)
    arcs.append(np.column_stack([p[:, 0] * kx + tx, p[:, 1] * ky + ty]))
bords = {}
for g in list(topo["objects"].values())[0]["geometries"]:
    a = []
    for poly in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
        for anneau in poly:
            a += [i if i >= 0 else ~i for i in anneau]
    bords[g["properties"]["code"]] = set(a)
seine, deja = [], set()
for a, b in RIVES:
    for i in sorted(bords.get(a, set()) & bords.get(b, set()) - deja):
        deja.add(i)
        p = arcs[i]
        for (x1, y1), (x2, y2) in zip(p[:-1], p[1:]):
            x, y = (x1 + x2) / 2 - X0, (y1 + y2) / 2 - Y0
            if (2700 < x < 3900 and -3700 < y < -3200) or (-6500 < x < -5800 and -2900 < y < -2600):
                continue  # deux bouts de limite qui quittent le fleuve
            seine.append((x1, y1, x2, y2))

# ---------- écrire
tout = np.array(rues + axes + seine)
q = np.empty_like(tout)
q[:, [0, 2]] = (tout[:, [0, 2]] - X0) / PAS
q[:, [1, 3]] = (tout[:, [1, 3]] - Y0) / PAS
q = np.rint(q)
assert np.abs(q).max() < 32767, np.abs(q).max()
with open(SORTIE, "wb") as f:
    f.write(struct.pack("<3I", len(rues), len(axes), len(seine)))
    f.write(q.astype("<i2").tobytes())
    f.write(bytes(grandes + autoroutes + [0] * len(seine)))
long = lambda t: sum(math.hypot(c - a, d - b) for a, b, c, d in t) / 1000
print(f"{len(rues)} rues de Paris ({long(rues):.0f} km, {sum(grandes)} grandes), {len(axes)} axes ({long(axes):.0f} km, {sum(autoroutes)} autoroutes et nationales), Seine {len(seine)} morceaux, {long(seine):.1f} km")
