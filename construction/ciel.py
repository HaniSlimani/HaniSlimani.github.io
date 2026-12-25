"""
Place les 1 271 films dans un ciel en trois dimensions.

    python ciel.py films.json films_histoire.bin sortie.json

Deux films dont les histoires se ressemblent (vecteurs proches) sont voisins dans le ciel.
"""
import json
import sys

import numpy as np
import umap

TYPIQUES = {  # un film typique par région : les noms sont déjà dans films.json
    "Dessins animés": "Finding Nemo", "Magie et dragons": "The Lord of the Rings: The Fellowship of the Ring",
    "Super-héros": "The Avengers", "Espace": "Interstellar", "Futurs sombres": "The Matrix", "Guerre": "Dunkirk",
    "Espions": "Skyfall", "Police et gangsters": "Pulp Fiction", "Enquêtes": "Se7en", "Horreur": "It",
    "Histoires d'amour": "Titanic",
}


def ecarter(p, r, tours=300):
    """Pousse les étoiles qui se recouvrent."""
    p = p.copy()
    for _ in range(tours):
        d = p[:, None] - p[None]
        n = np.linalg.norm(d, axis=-1) + np.eye(len(p)) * 1e9
        manque = np.clip(r - n, 0, None)
        if manque.max() < 1e-3:
            break
        p += 0.3 * np.sum(manque[..., None] * d / n[..., None], axis=1)
    return p


if __name__ == "__main__":
    entree, vecteurs, sortie = sys.argv[1:]
    d = json.load(open(entree))
    v = np.fromfile(vecteurs, np.int8).reshape(len(d["films"]), 384).astype(float)
    v /= np.linalg.norm(v, axis=1, keepdims=True)

    p = umap.UMAP(n_components=3, n_neighbors=20, min_dist=0.55, metric="cosine", random_state=7).fit_transform(v)
    p -= np.median(p, axis=0)
    p /= np.quantile(np.linalg.norm(p, axis=1), 0.97)
    n = np.linalg.norm(p, axis=1, keepdims=True)
    p = np.where(n > 1.06, p / n * 1.06, p)          # quelques films isolés ramenés au bord
    p = ecarter(p, 0.062)

    # centre d'une région : le milieu des 40 films les plus proches de son film typique
    titres = [f[0] for f in d["films"]]
    centres = []
    for fr, *_ in d["regions"]:
        voisins = np.argsort(-(v @ v[titres.index(TYPIQUES[fr])]))[:40]
        centres.append(np.median(p[voisins], axis=0))
    region = np.argmin(np.linalg.norm(p[:, None] - np.array(centres)[None], axis=-1), axis=1)
    for i, (fr, *_) in enumerate(d["regions"]):
        print(f"{fr:22} {np.round(centres[i], 2)} {np.sum(region == i)} films")

    rayon = np.array([f[4] for f in d["films"]])
    rayon = (rayon - rayon.min()) / (rayon.max() - rayon.min())
    json.dump({
        "source": d["source"],
        "films": [[t, a, *np.round(q, 3).tolist(), round(float(k), 2), int(g)]
                  for (t, a, *_), q, k, g in zip(d["films"], p, rayon, region)],
        "regions": [[fr, en, *np.round(c, 3).tolist()] for (fr, en, *_), c in zip(d["regions"], centres)],
        "histoires": d["histoires"],
    }, open(sortie, "w"), ensure_ascii=False, separators=(",", ":"))
