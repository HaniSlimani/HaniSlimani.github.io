# Portfolio

Le site : https://hanislimani.github.io/

Tout le site est une seule nuit, dessinée avec 131 072 points de lumière. Quand on défile, les mêmes points changent de place : la mer sous mon nom, puis un ciel de films, une carte bancaire, Paris la nuit, la Terre, une prairie, un arbre, un immeuble, et le lever du jour sur le contact. Chaque projet s'utilise dans la page, en français ou en anglais.

| La scène | Ce que montrent les points | Ce qu'on peut y faire | Le projet |
| --- | --- | --- | --- |
| Le ciel | Une étoile par film, dessinée avec 96 des 384 nombres de son histoire | Choisir des films, ou écrire une histoire : le modèle de ZHFlix tourne dans le navigateur | [zhflix](https://github.com/HaniSlimani/zhflix) |
| La carte bancaire | Un point par paiement du jeu de test. Un faisceau passe, et chaque fraude trouvée par le modèle sort de la carte en rouge | Déplacer le seuil d'alerte, relancer l'analyse | [fraud-detection](https://github.com/HaniSlimani/fraud-detection) |
| Paris la nuit | Un point pour deux ventes, posé au hasard dans les rues de sa commune, plus blanc quand le mètre carré est cher | Bouger son budget : les communes trop chères s'éteignent. Survoler, cliquer, chercher une commune, écrire du SQL | [immo-idf](https://github.com/HaniSlimani/immo-idf) |
| La Terre | Les terres émergées, et cinq pays allumés | Comparer une augmentation entre pays | [revue-remuneration](https://github.com/HaniSlimani/revue-remuneration) |
| La prairie | La simulation en direct : moutons blancs, loups rouges | Changer les trois règles | [predator-prey-simulation](https://github.com/HaniSlimani/predator-prey-simulation) |
| Le mot en vert | La clé retrouvée d'un texte chiffré | Changer le texte ou la clé | [vigenere-codebreaker](https://github.com/HaniSlimani/vigenere-codebreaker) |

La fin parle de moi, avec les mêmes points :

- **Un arbre** : une branche par outil, une fleur par projet où il a servi (28 fleurs pour 14 projets). On choisit un outil ou un projet, la caméra vole vers ses fleurs, et la page dit à quoi l'outil a servi.
- **Une constellation** : mes études et mes deux emplois.
- **Un bonjour** qui passe du français à l'anglais, à l'arabe et au kabyle.
- **Un immeuble** : un étage par semaine et une fenêtre par jour d'alternance, de janvier 2027 à septembre 2028, d'après le calendrier officiel de mon master. Jaune en entreprise, bleu à l'université.

`?pour=ENGIE` à la fin de l'adresse ouvre le site sur le nom d'une entreprise, avant le mien, et l'écrit en haut de l'immeuble.

## Lancer le site

Aucune installation, il faut seulement un petit serveur (les modules JavaScript ne se chargent pas depuis `file://`) :

```bash
python -m http.server 8000
```

puis ouvrir http://localhost:8000.

## Organisation

```
index.html, style.css   la page et sa mise en forme
js/app.js               assemble le tout
js/moteur.js            le moteur de points, en WebGL2 sans bibliothèque
js/scenes.js            où va chaque point dans chaque scène
js/scenes_parcours.js   les scènes de la fin : l'arbre, les langues, l'immeuble
js/branches.js          la forme de l'arbre, calculée depuis la liste des projets
js/calendrier.js        le calendrier d'alternance, jour par jour
js/monde.js             la caméra, le défilement, la souris, les étiquettes
js/carte_bancaire.js    ce qui est dessiné sur la carte de la fraude
js/communes.js          contours des communes et plan des rues
js/*.js                 un module par outil
donnees/                les fichiers lus par la page
images/nuit/            une photo de chaque scène, pour les appareils sans WebGL2
vendor/                 police, base SQL et modèle, avec leurs licences
construction/           scripts Python qui ont préparé donnees/
```

- Chaque point garde deux places, celle de la scène quittée et celle de la scène suivante. La carte graphique calcule le trajet, avec un départ décalé d'un point à l'autre.
- Les immeubles sont les seuls objets pleins : des blocs sombres dessinés avant les points, qui cachent ce qu'il y a derrière eux.
- Les scènes sont fabriquées dans un worker (`js/atelier.js`) pour que l'image ne saccade pas pendant ce temps.
- Si l'appareil peine, le site réduit la finesse puis le nombre de points, et les phrases comme « un point pour deux logements » suivent.
- Sans WebGL2, une photo remplace chaque scène, et tous les outils marchent. `?qualite=max` à la fin de l'adresse garde tous les points, même si l'appareil peine. Avec l'option « réduire les animations » du système, rien ne bouge tout seul.
- Les textes français sont dans `index.html`, l'anglais et les phrases construites par le code dans `js/textes.js`.
- Le modèle (38 Mo) ne se charge que quand on écrit sa propre phrase.

## Refaire les données

Il faut Python 3 avec `pandas`, `numpy`, `shapely`, `pyproj`, `onnxruntime`, `tokenizers<1`, `umap-learn` et `scikit-learn`, plus Node.js. Chaque script de `construction/` explique ses fichiers d'entrée en tête.

```bash
# fond de carte, puis simplification
python construction/carte.py communes.geojson arrondissements.geojson dim_commune.csv communes.json carte.geojson
npx mapshaper carte.geojson -clean -simplify visvalingam weighted 14% keep-shapes -clean -o donnees/carte.json format=topojson quantization=16000

# les rues de Paris, les grands axes et la Seine
git clone https://github.com/gdalle/GoogleHashCode2014Data
git clone https://github.com/ComplexNetTSP/MultilayerParis
python construction/rues.py GoogleHashCode2014Data/paris_54000.txt MultilayerParis/vertex/vertex.csv MultilayerParis/edge/edge.csv donnees/carte.json donnees/rues.bin

# prix et notes de fraude, à partir des deux autres dépôts
python construction/prix.py ../immo-idf/outputs/powerbi donnees
python construction/fraude.py ../fraud-detection creditcard.csv donnees/fraude.json

# films : les vecteurs, puis leur place dans le ciel
python construction/vecteurs.py tmdb_5000_movies.csv movies_1990_2024.json modele films/films.npz
python construction/films.py films modele donnees
python construction/ciel.py donnees/films.json donnees/films_histoire.bin donnees/films.json

# la Terre en points
npm pack world-atlas@2 && tar xzf world-atlas-*.tgz
python construction/terre.py package/countries-50m.json donnees/terre.bin donnees/pays.json
```

## Droits

© 2026 Hani Slimani, tous droits réservés sur le code, le design et les textes de ce site (voir [LICENSE](LICENSE)). Les données, la police, le modèle et les bibliothèques gardent leur propre licence, ci-dessous.

## Sources et licences

- Prix : [demandes de valeurs foncières](https://www.data.gouv.fr/fr/datasets/demandes-de-valeurs-foncieres-geolocalisees/) 2024 et 2025, DGFiP et Etalab, Licence Ouverte. Seulement des agrégats.
- Contours des communes : IGN, par [france-geojson](https://github.com/gregoiredavid/france-geojson). Arrondissements de Paris : [click_that_hood](https://github.com/codeforgermany/click_that_hood). Fusions de communes : [@etalab/decoupage-administratif](https://github.com/datagouv/decoupage-administratif).
- Rues de Paris : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), par les données du concours [Hash Code 2014](https://github.com/gdalle/GoogleHashCode2014Data). Grands axes d'Île-de-France : IGN, par [MultilayerParis](https://github.com/ComplexNetTSP/MultilayerParis) (F. Asgari, A. Sultan, H. Xiong, V. Gauthier et M. El-Yacoubi, [CT-Mapper](https://doi.org/10.1016/j.comcom.2016.04.014), 2016). Le fichier `donnees/rues.bin` est donc sous licence [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Contours des pays : [Natural Earth](https://www.naturalearthdata.com/), par [world-atlas](https://github.com/topojson/world-atlas) (ISC).
- Paiements : jeu [Credit Card Fraud Detection](https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud) de l'ULB. Le site ne contient que les notes du modèle, aucune transaction.
- Films : titres et années de [TMDB](https://www.themoviedb.org/). Ce site utilise les données de TMDB sans être approuvé ni certifié par TMDB.
- Inflation : prévisions du FMI, octobre 2026.
- Bibliothèques : [sql.js](https://sql.js.org/) (MIT), [ONNX Runtime Web](https://onnxruntime.ai/) (MIT). Modèle : [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) (Apache 2.0). Police : [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) (OFL 1.1). Les mots « مرحبا » et « ⴰⵣⵓⵍ » sont tracés depuis Readex Pro et Noto Sans Tifinagh (OFL 1.1). Les textes complets sont dans `vendor/licences/`.
