"""
Entraîne le XGBoost du projet fraud-detection et garde ses notes sur le jeu de test,
pour la réglette du site. On n'exporte que des notes, jamais de transaction.

    python fraude.py dossier_fraud-detection creditcard.csv donnees/fraude.json
"""

import json
import sys

import numpy as np

projet, csv, sortie = sys.argv[1:]
sys.path.insert(0, projet)

from src.donnees import charger_donnees, nettoyer  # noqa: E402
from src.modeles import construire_modeles, evaluer  # noqa: E402
from src.preparation import preparer  # noqa: E402

NOTE_MINI = 0.001  # 97 % des paiements normaux sont en dessous : le site ne fait que les compter

df, _ = nettoyer(charger_donnees(csv))
d = preparer(df)
modele = construire_modeles()["XGBoost"].fit(d["X_train"], d["y_train"])
r = evaluer(modele, d["X_test"], d["y_test"])
print({k: v for k, v in r.items() if k not in ("scores", "predictions")})

y = np.asarray(d["y_test"])
note = np.asarray(r["scores"], dtype=float)
# une échelle logit, sinon tout s'écrase contre 0 % et 100 %
logit = np.log(note / (1 - note))
mini = np.log(NOTE_MINI / (1 - NOTE_MINI))
arrondir = lambda v: [round(float(x), 3) for x in sorted(v)]
json.dump({
    "source": f"Scores du XGBoost de fraud-detection sur le jeu de test ({len(y):,} paiements, dont {y.sum()} fraudes)".replace(",", " ", 1),
    "paiements": len(y),
    "fraudes_total": int(y.sum()),
    "fraudes": arrondir(np.maximum(logit[y == 1], mini)),
    "normaux": arrondir(logit[(y == 0) & (note >= NOTE_MINI)]),
}, open(sortie, "w"), ensure_ascii=False, separators=(",", ":"))
