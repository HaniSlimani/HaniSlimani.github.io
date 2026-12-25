"""
Copie dans le site les agrégats du projet immo-idf : par commune et par an pour la
carte et la console SQL, par département et par mois pour la console seulement.
Aucun calcul ici, pour que le site dise la même chose que le dépôt.

    python prix.py immo-idf/outputs/powerbi donnees
"""

import sys
from pathlib import Path

import pandas as pd

source, sortie = map(Path, sys.argv[1:])


def copier(entree, nom, colonnes, arrondir):
    d = pd.read_csv(source / entree, dtype={"code_commune": str, "code_departement": str})
    d = d.drop(columns="code_departement").rename(columns=colonnes)
    for c in arrondir:
        d[c] = d[c].round().astype(int)
    d.to_csv(sortie / nom, index=False)
    print(nom, len(d), "lignes,", d["nb_ventes"].sum(), "ventes")


copier("agg_commune_annee.csv", "prix_communes.csv",
       {"code_commune": "code", "nom_commune": "commune", "nom_departement": "departement", "prix_m2_median": "prix_m2"},
       ["prix_m2", "prix_median"])
copier("agg_departement_mois.csv", "prix_departements.csv",
       {"nom_departement": "departement", "annee_mois": "mois", "prix_m2_median": "prix_m2", "surface_mediane": "surface_m2"},
       ["prix_m2", "prix_median", "surface_m2"])
