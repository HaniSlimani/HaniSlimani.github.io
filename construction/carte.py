"""
Fond de carte : une forme par commune d'Île-de-France, Paris découpé en 20
arrondissements comme dans les données DVF.

    python carte.py communes.geojson arrondissements.geojson dim_commune.csv communes.json sortie.geojson

- communes.geojson : contours IGN de la région (dépôt gregoiredavid/france-geojson)
- arrondissements.geojson : arrondissements de Paris (dépôt codeforgermany/click_that_hood)
- dim_commune.csv : table des communes du projet immo-idf, pour les noms
- communes.json : liste officielle (paquet npm @etalab/decoupage-administratif), pour les fusions
"""

import csv
import json
import sys

import numpy as np
from pyproj import Transformer
from shapely import transform
from shapely.geometry import mapping, shape
from shapely.ops import unary_union
from shapely.validation import make_valid

PARIS = "75056"
# Lambert 93 : des mètres, donc pas de déformation sur la carte
_l93 = Transformer.from_crs(4326, 2154, always_xy=True)


def vers_l93(points):
    x, y = _l93.transform(points[:, 0], points[:, 1])
    return np.column_stack([x, y])


def surfaces(geom):
    """On ne garde que les surfaces (make_valid peut laisser des lignes)."""
    geom = make_valid(geom)
    if geom.geom_type in ("Polygon", "MultiPolygon"):
        return geom
    return unary_union([g for g in geom.geoms if g.geom_type in ("Polygon", "MultiPolygon")])


def lire(chemin, code):
    return {code(f["properties"]): surfaces(transform(shape(f["geometry"]), vers_l93))
            for f in json.load(open(chemin))["features"]}


def fusionner(communes, officielles):
    """Rattache chaque ancienne commune à celle qui l'a absorbée."""
    actuelles = {c["code"]: c for c in officielles if c["type"] == "commune-actuelle"}
    chef_lieu = {c["code"]: c.get("chefLieu") for c in officielles if c["type"] != "commune-actuelle"}
    for code in list(communes):
        if code in actuelles or code == PARIS:
            continue
        nouveau = chef_lieu.get(code) or next(c for c, x in actuelles.items() if code in x.get("anciensCodes", []))
        communes[nouveau] = unary_union([communes[nouveau], communes.pop(code)])
        print("fusion :", code, "dans", nouveau)
    return {c: x["nom"] for c, x in actuelles.items()}


def decouper_paris(paris, arrondissements):
    """Recale les arrondissements dans le contour de la commune, sans trou ni recouvrement."""
    pris = None
    for code in sorted(arrondissements):
        g = arrondissements[code].intersection(paris)
        if pris is not None:
            g = g.difference(pris)
        arrondissements[code] = surfaces(g)
        pris = g if pris is None else unary_union([pris, g])
    reste = surfaces(paris.difference(pris))
    for vide in (reste.geoms if reste.geom_type == "MultiPolygon" else [reste]):
        # chaque petit vide va à l'arrondissement avec lequel il partage le plus de bordure
        voisin = max(arrondissements, key=lambda c: arrondissements[c].buffer(5).intersection(vide.buffer(5)).area)
        arrondissements[voisin] = surfaces(unary_union([arrondissements[voisin], vide.buffer(0.5)]))
    return arrondissements


if __name__ == "__main__":
    f_communes, f_arr, f_noms, f_officielles, sortie = sys.argv[1:]
    noms = {r["code_commune"]: r["nom_commune"] for r in csv.DictReader(open(f_noms))}
    communes = lire(f_communes, lambda p: p["code"])
    noms_officiels = fusionner(communes, json.load(open(f_officielles)))
    communes.update(decouper_paris(communes.pop(PARIS), lire(f_arr, lambda p: f"751{p['cartodb_id']:02d}")))
    formes = [{"type": "Feature", "properties": {"code": c, "nom": noms.get(c) or noms_officiels.get(c, c)}, "geometry": mapping(g)}
              for c, g in sorted(communes.items())]
    print(len(formes), "formes ; sans contour :", [c for c in noms if c not in communes])
    json.dump({"type": "FeatureCollection", "features": formes}, open(sortie, "w"))
