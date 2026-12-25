"""
Vecteurs des films, avec le même texte et le même modèle que ZHFlix
(backend/ml/embeddings.py : titre répété 3 fois, genres, résumé ; all-MiniLM-L6-v2).

    python vecteurs.py tmdb_5000_movies.csv movies_1990_2024.json dossier_modele films.npz
"""
import json
import sys

import numpy as np
import onnxruntime as ort
import pandas as pd
from tokenizers import Tokenizer

VOTES_MINI = 900  # en dessous, peu de gens connaissent le film

# identifiants de genres de TMDB
GENRES = {28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime", 99: "Documentary", 18: "Drama",
          10751: "Family", 14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance",
          878: "Science Fiction", 10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western"}


def charger(csv, js):
    a = pd.read_csv(csv)
    a["genres"] = [[g["name"] for g in json.loads(x)] for x in a["genres"]]
    b = pd.DataFrame(json.load(open(js)))
    b["genres"] = [[GENRES[g] for g in x] for x in b["genre_ids"].map(lambda x: json.loads(x) if isinstance(x, str) else x)]
    colonnes = ["id", "title", "overview", "genres", "release_date", "vote_count", "original_language"]
    films = pd.concat([b[colonnes], a[colonnes]]).dropna(subset=["title", "overview", "release_date"])
    films["id"] = films["id"].astype(int)
    films = films.drop_duplicates("id")
    films["annee"] = films["release_date"].astype(str).str[:4]
    films = films[(films["annee"].str.len() == 4) & (films["overview"].str.len() > 30)]
    films = films[films["vote_count"] >= VOTES_MINI]
    return films.sort_values("vote_count", ascending=False).reset_index(drop=True)


class Modele:
    def __init__(self, dossier):
        self.jetons = Tokenizer.from_file(f"{dossier}/tokenizer.json")
        self.jetons.no_padding()  # sinon les cases vides entrent dans la moyenne
        self.jetons.enable_truncation(256)
        self.session = ort.InferenceSession(f"{dossier}/model.onnx", providers=["CPUExecutionProvider"])
        self.entrees = [e.name for e in self.session.get_inputs()]

    def vecteurs(self, textes):
        sortie = []
        for t in textes:
            e = self.jetons.encode(t)
            entree = {
                "input_ids": np.array([e.ids]), "attention_mask": np.array([e.attention_mask]),
                "token_type_ids": np.zeros((1, len(e.ids)), dtype=np.int64),
            }
            h = self.session.run(None, {k: v.astype(np.int64) for k, v in entree.items() if k in self.entrees})[0][0]
            v = h.mean(axis=0)
            sortie.append(v / np.linalg.norm(v))
        return np.array(sortie, dtype=np.float32)


if __name__ == "__main__":
    csv, js, dossier, sortie = sys.argv[1:]
    films = charger(csv, js)
    m = Modele(dossier)
    # ressemblances données en exemple dans la documentation de sentence-transformers pour ce modèle
    e = m.vecteurs(["The weather is lovely today.", "It's so sunny outside!", "He drove to the stadium."])
    obtenu = [e[0] @ e[1], e[0] @ e[2], e[1] @ e[2]]
    print("ressemblances de contrôle :", np.round(obtenu, 4))
    assert np.allclose(obtenu, [0.6660, 0.1046, 0.1411], atol=1e-3)
    textes = [f"{t} {t} {t} {' '.join(g)} {o}".strip() for t, g, o in zip(films["title"], films["genres"], films["overview"])]
    v = m.vecteurs(textes)
    np.savez(sortie, v=v)
    films.to_pickle(sortie.replace(".npz", ".pkl"))
    print(len(films), "films,", films["annee"].min(), "à", films["annee"].max(), v.shape)
    print(films["annee"].astype(int).pipe(pd.cut, [0, 1980, 1990, 2000, 2010, 2016, 2030]).value_counts().sort_index())
    print(films.head(12)[["title", "annee", "vote_count"]].to_string())
