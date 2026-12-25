"""
Prépare la Terre en points : une grille régulière sur la sphère, dont on garde les points sur la terre ferme.

    python terre.py countries-50m.json terre.bin pays.json

Contours : Natural Earth, par le paquet npm world-atlas.
"""
import json
import sys

import numpy as np
import shapely
from shapely.geometry import shape

M = 210_000  # points de la grille ; environ 29 % tombent sur la terre
PAYS = {"250": "France", "826": "Royaume-Uni", "840": "États-Unis", "392": "Japon"}


def dechiffrer(t):
    """TopoJSON vers polygones, sans bibliothèque de plus."""
    sx, sy = t["transform"]["scale"]
    tx, ty = t["transform"]["translate"]
    arcs = [np.cumsum(np.array(a), axis=0) * [sx, sy] + [tx, ty] for a in t["arcs"]]
    anneau = lambda ids: np.concatenate([(arcs[i] if i >= 0 else arcs[~i][::-1])[(0 if k == 0 else 1):] for k, i in enumerate(ids)]).tolist()
    for g in t["objects"]["countries"]["geometries"]:
        if g["type"] == "Polygon":
            c = [[anneau(a) for a in g["arcs"]]]
        elif g["type"] == "MultiPolygon":
            c = [[anneau(a) for a in p] for p in g["arcs"]]
        else:
            continue
        yield g.get("id"), shape({"type": "MultiPolygon", "coordinates": c}).buffer(0)


def grille(m):
    k = np.arange(m) + 0.5
    lat = np.degrees(np.arcsin(1 - 2 * k / m))
    lon = (k * 180 * (1 + 5 ** 0.5)) % 360 - 180
    return lon, lat


if __name__ == "__main__":
    entree, sortie, pays = sys.argv[1:]
    formes = list(dechiffrer(json.load(open(entree))))
    lon, lat = grille(M)
    dans = np.zeros(M, bool)
    for code, f in formes:
        if code == "010":  # l'Antarctique alourdit le bas du globe
            continue
        dans |= shapely.contains_xy(f, lon, lat)
    print(dans.sum(), "points sur la terre")
    np.packbits(dans, bitorder="little").tofile(sortie)

    resultat = {"m": M, "pays": {}}
    for code, nom in PAYS.items():
        f = next(f for c, f in formes if c == code)
        # grille plus serrée pour les petits pays, pour qu'on les voie
        m = M if code == "840" else M * 14
        a, b = grille(m)
        ok = shapely.contains_xy(f, a, b)
        if code == "250":
            ok &= (a > -6) & (a < 10) & (b > 41)
        resultat["pays"][nom] = np.round(np.stack([a[ok], b[ok]], 1), 2).reshape(-1).tolist()
        print(nom, ok.sum())
    json.dump(resultat, open(pays, "w"), separators=(",", ":"), ensure_ascii=False)
