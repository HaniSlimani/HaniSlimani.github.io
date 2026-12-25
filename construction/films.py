"""
Prépare la carte des films du site à partir des vecteurs :
positions en 2D (UMAP), vecteurs en 8 bits, histoires d'exemple, et la mesure de l'effet du titre.

    python films.py dossier_films dossier_modele donnees
"""
import json
import re
import sys

import numpy as np
import pandas as pd
import umap
from sklearn.cluster import KMeans

from vecteurs import Modele

# texte montré en français, en anglais, et phrase donnée au modèle
HISTOIRES = [
    ("Un robot resté seul sur la Terre", "A lonely robot is left alone on an abandoned Earth"),
    ("Deux inconnus tombent amoureux à Paris", "Two strangers meet and fall in love in Paris"),
    ("Un génie des maths face à lui-même", "A brilliant mathematician struggles with his own mind"),
    ("Un pirate informatique découvre que le monde est simulé", "A hacker discovers the world is a simulation"),
    ("Un virus se répand sur toute la planète", "Scientists fight a deadly virus spreading across the world"),
    ("Un stagiaire arrive dans une grande entreprise", "A new intern starts a job at a big company"),
    ("Une maison hantée", "A family trapped in a house haunted by ghosts"),
    ("Il a tout oublié et cherche qui il est", "Someone forgets everything and has to find out who he is"),
]
# les régions de la carte : un film typique pour retrouver chaque groupe, et son nom
REGIONS = [
    ("Finding Nemo", "Dessins animés", "Cartoons"),
    ("The Lord of the Rings: The Fellowship of the Ring", "Magie et dragons", "Magic and dragons"),
    ("The Avengers", "Super-héros", "Superheroes"),
    ("Interstellar", "Espace", "Space"),
    ("The Matrix", "Futurs sombres", "Dark futures"),
    ("Dunkirk", "Guerre", "War"),
    ("Skyfall", "Espions", "Spies"),
    ("Pulp Fiction", "Police et gangsters", "Cops and gangsters"),
    ("Se7en", "Enquêtes", "Investigations"),
    ("It", "Horreur", "Horror"),
    ("Titanic", "Histoires d'amour", "Love stories"),
]
L, HT = 816, 500  # taille de référence de la carte, en pixels


def en_8_bits(v):
    """Garde la direction de chaque vecteur, c'est tout ce que regarde le cosinus."""
    return np.round(v / np.abs(v).max(axis=1, keepdims=True) * 127).astype(np.int8)


def ecarter(p, r, tours=400):
    """Pousse les points qui se recouvrent, sans les faire sortir du cadre."""
    p = p.copy()
    for _ in range(tours):
        d = p[:, None] - p[None]
        n = np.hypot(d[..., 0], d[..., 1]) + np.eye(len(p)) * 1e9
        manque = r[:, None] + r[None] + 1.6 - n
        if manque.max() <= 0.05:
            break
        p += 0.5 * np.sum(np.where(manque > 0, manque, 0)[..., None] * d / n[..., None] * 0.6, axis=1)
        p = np.clip(p, [10, 10], [L - 10, HT - 10])
    return p


if __name__ == "__main__":
    films_dossier, modele, sortie = sys.argv[1:]
    f = pd.read_pickle(f"{films_dossier}/films.pkl")
    avec = np.load(f"{films_dossier}/films.npz")["v"]
    m = Modele(modele)
    sans = m.vecteurs([f"{' '.join(g)} {o}" for g, o in zip(f["genres"], f["overview"])])

    # --- effet du titre compté 3 fois, sur les 10 premiers voisins de chaque film
    vides = set("the of a an and in to at on for from with part".split())
    mots = [{w for w in re.findall(r"[a-z]+", t.lower()) if w not in vides and len(w) > 2} for t in f["title"]]
    genres = [set(g) for g in f["genres"]]
    for nom, v in (("titre compté 3 fois", avec), ("histoire seule", sans)):
        s = v @ v.T
        np.fill_diagonal(s, -1)
        voisins = np.argsort(-s, axis=1)[:, :10]
        meme_mot = np.mean([[bool(mots[i] & mots[j]) for j in voisins[i]] for i in range(len(f))])
        communs = np.mean([[len(genres[i] & genres[j]) / max(len(genres[i] | genres[j]), 1) for j in voisins[i]] for i in range(len(f))])
        print(f"{nom} : {meme_mot:.1%} des voisins partagent un mot du titre, {communs:.0%} de genres en commun")

    # --- positions
    p = umap.UMAP(n_neighbors=20, min_dist=0.5, metric="cosine", random_state=7).fit_transform(sans)
    bas, haut = np.quantile(p, 0.004, axis=0), np.quantile(p, 0.996, axis=0)
    p = np.clip((p - bas) / (haut - bas), 0, 1)
    p[:, 1] = 1 - p[:, 1]
    p = p * [L - 44, HT - 44] + 22
    votes = f["vote_count"].to_numpy(float)
    r = 2.0 + 3.6 * np.sqrt(votes / votes.max())
    p = ecarter(p, r)

    # --- régions : le milieu du groupe auquel appartient le film typique
    groupes = KMeans(16, random_state=3, n_init=20).fit(sans).labels_
    regions = []
    for typique, fr, en in REGIONS:
        i = f.index[f["title"] == typique][0]
        c = np.median(p[groupes == groupes[i]], axis=0)
        regions.append([fr, en, round(c[0] / L, 3), round(c[1] / HT, 3)])
        print(f"{fr:22} {np.round(c)} {np.sum(groupes == groupes[i])} films")

    h = m.vecteurs([en for _, en in HISTOIRES])
    en_8_bits(avec).tofile(f"{sortie}/films_zhflix.bin")
    en_8_bits(sans).tofile(f"{sortie}/films_histoire.bin")
    en_8_bits(h).tofile(f"{sortie}/histoires.bin")
    json.dump({
        "source": "TMDB (titres, années), vecteurs all-MiniLM-L6-v2 calculés comme dans ZHFlix",
        "films": [[t, int(a), round(x / L, 4), round(y / HT, 4), round(k, 2)]
                  for t, a, (x, y), k in zip(f["title"], f["annee"], p, r)],
        "regions": regions,
        "histoires": [[fr, en] for fr, en in HISTOIRES],
    }, open(f"{sortie}/films.json", "w"), ensure_ascii=False, separators=(",", ":"))
    for (fr, _), q in zip(HISTOIRES, h):
        print(fr, "->", ", ".join(f["title"][i] for i in np.argsort(-(sans @ q))[:5]))
