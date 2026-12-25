// Les listes du site : projets, outils, études, emplois et langues.
// Chaque texte est donné en français puis en anglais.

import { AZUL, MARHABAN } from "./mots.js";

// les quatre grands projets ont une couleur, qu'ils gardent sur toutes les branches de l'arbre
const CLAIR = [0.80, 0.89, 1];
export const PROJETS = [
  { cle: "zhflix", nom: ["ZHFlix", "ZHFlix"], annee: 2026, outils: "Python, PostgreSQL, Elasticsearch, Kafka, Redis, Docker, Kubernetes", ancre: "zhflix", depot: "zhflix", teinte: [0.34, 0.60, 1], grand: true },
  { cle: "fraude", nom: ["Détection de fraude bancaire", "Bank fraud detection"], court: ["Fraude bancaire", "Bank fraud"], annee: 2026, outils: "Python, scikit-learn, XGBoost", ancre: "fraude", depot: "fraud-detection", teinte: [1, 0.30, 0.17], grand: true },
  { cle: "immo", nom: ["Observatoire du marché immobilier", "Housing market observatory"], court: ["immo-idf", "immo-idf"], annee: 2026, outils: "Python, SQL, DuckDB, Power BI", ancre: "immo", depot: "immo-idf", teinte: [1, 0.66, 0.20], grand: true },
  { cle: "paie", nom: ["Revue de rémunération", "Pay review"], court: ["Rémunération", "Pay review"], annee: 2026, outils: "Excel, Power Query, Python, Power BI", ancre: "remuneration", depot: "revue-remuneration", teinte: [0.24, 0.92, 0.60], grand: true },
  { cle: "vigenere", nom: ["Casser un code sans la clé", "Breaking a code without the key"], court: ["Code de Vigenère", "Vigenère cipher"], annee: 2025, outils: "Python", ancre: "vigenere", depot: "vigenere-codebreaker", teinte: CLAIR },
  { cle: "loups", nom: ["Loups et moutons", "Wolves and sheep"], annee: 2024, outils: "Python", ancre: "loups", depot: "predator-prey-simulation", teinte: CLAIR },
  { cle: "appariement", nom: ["Appariement stable", "Stable matching"], annee: 2026, outils: "Python", depot: "stable-matching-gale-shapley", teinte: CLAIR },
  { cle: "substitutions", nom: ["Casseur de substitutions", "Substitution breaker"], court: ["Substitutions", "Substitutions"], annee: 2025, outils: "Python", depot: "cipher-breaker", teinte: CLAIR },
  { cle: "processeur", nom: ["Émulateur de processeur", "CPU emulator"], court: ["Processeur", "CPU emulator"], annee: 2025, outils: "Java", depot: "cpu-emulator", teinte: CLAIR },
  { cle: "pinboard", nom: ["PinBoard", "PinBoard"], annee: 2025, outils: "Java, JavaFX", depot: "pinboard-vector-studio", teinte: CLAIR },
  { cle: "croises", nom: ["Mots croisés", "Crosswords"], outils: "Java", depot: "crossword-forge", teinte: CLAIR },
  { cle: "calcul", nom: ["Calcul symbolique", "Symbolic maths"], outils: "Java", depot: "expression-engine", teinte: CLAIR },
  { cle: "multi", nom: ["Multi-ensemble", "Multiset"], annee: 2025, outils: "Java", depot: "multiset-lab", teinte: CLAIR },
  { cle: "pharmacie", nom: ["Logiciel de pharmacie", "Pharmacy software"], court: ["Pharmacie", "Pharmacy"], annee: 2023, outils: "WinDev, HFSQL", teinte: CLAIR },
];

// une branche par outil, une fleur par projet où il a servi, et ce qu'il y fait
export const OUTILS = [
  { cle: "python", nom: ["Python", "Python"], projets: {
    zhflix: ["L'API du site, avec FastAPI", "The site's API, with FastAPI"],
    fraude: ["Nettoyage, entraînement et comparaison de quatre modèles", "Cleaning, training and comparing four models"],
    immo: ["La chaîne complète, du fichier brut aux indicateurs", "The whole chain, from raw files to indicators"],
    paie: ["Trois extractions fusionnées, 110 anomalies repérées", "Three extracts merged, 110 anomalies found"],
    appariement: ["Placer des étudiants en master, avec Gale-Shapley et trois modèles d'optimisation", "Placing students in master's degrees, with Gale-Shapley and three optimisation models"],
    vigenere: ["Retrouver une clé secrète avec des statistiques", "Finding a secret key with statistics"],
    substitutions: ["Retrouver un alphabet mélangé", "Recovering a scrambled alphabet"],
    loups: ["La simulation et une quarantaine de graphes", "The simulation and some forty charts"],
  } },
  { cle: "sql", nom: ["SQL", "SQL"], projets: {
    immo: ["868 955 lignes nettoyées et un modèle en étoile, avec DuckDB", "868,955 rows cleaned and a star schema, with DuckDB"],
    zhflix: ["Favoris, avis et listes, dans PostgreSQL", "Favourites, reviews and lists, in PostgreSQL"],
  } },
  { cle: "ml", nom: ["Machine learning", "Machine learning"], projets: {
    fraude: ["XGBoost, Random Forest, SVM et régression logistique, avec scikit-learn", "XGBoost, Random Forest, SVM and logistic regression, with scikit-learn"],
    zhflix: ["Un modèle de langue résume chaque film en 384 nombres", "A language model sums up each film in 384 numbers"],
  } },
  { cle: "powerbi", nom: ["Power BI", "Power BI"], bourgeon: true, apprend: ["Power BI est encore en bouton : je l'apprends en ce moment.", "Power BI is still in bud: I am learning it right now."], projets: {
    immo: ["Trois pages : vue d'ensemble, communes, évolution des prix", "Three pages: overview, towns, price changes"],
    paie: ["Quatre pages : campagne, contrôles, pays, écarts femmes-hommes", "Four pages: review, checks, countries, gender gaps"],
  } },
  { cle: "excel", nom: ["Excel, Power Query", "Excel, Power Query"], apprend: ["Power Query, je l'apprends en ce moment.", "Power Query: I am learning it right now."], projets: {
    paie: ["Toute la campagne en formules, pour 1 937 salariés fictifs", "The whole review in formulas, for 1,937 made-up employees"],
  } },
  { cle: "tests", nom: ["Tests, CI/CD", "Tests, CI/CD"], projets: {
    zhflix: ["11 tâches GitLab, des tests au déploiement", "11 GitLab jobs, from tests to deployment"],
    fraude: ["20 tests, relancés à chaque modification", "20 tests, run again on every change"],
    immo: ["23 tests et 8 contrôles qualité", "23 tests and 8 quality checks"],
    paie: ["60 tests, relancés à chaque modification", "60 tests, run again on every change"],
    appariement: ["30 tests", "30 tests"],
  } },
  { cle: "java", nom: ["Java", "Java"], projets: {
    processeur: ["Processeur, mémoires et écran, jusqu'à lancer la borne d'arcade Asteroids", "Processor, memory and screen, up to running the Asteroids arcade machine"],
    pinboard: ["Un éditeur de dessin vectoriel, avec retour en arrière illimité", "A vector drawing editor, with unlimited undo"],
    croises: ["Remplir une grille à partir d'un dictionnaire", "Filling a grid from a dictionary"],
    calcul: ["Évaluer, simplifier et dériver des expressions", "Evaluating, simplifying and differentiating expressions"],
    multi: ["Compter les mots de Guerre et Paix, le plus vite possible", "Counting the words in War and Peace, as fast as possible"],
  } },
  { cle: "flux", nom: ["Kafka, Redis, Elasticsearch", "Kafka, Redis, Elasticsearch"], projets: {
    zhflix: ["Les événements, le cache et le moteur de recherche", "Events, cache and search engine"],
  } },
  { cle: "conteneurs", nom: ["Docker, Kubernetes", "Docker, Kubernetes"], projets: {
    zhflix: ["8 conteneurs, et 2 à 6 copies de l'API selon la charge", "8 containers, and 2 to 6 copies of the API depending on load"],
  } },
  { cle: "windev", nom: ["WinDev", "WinDev"], projets: {
    pharmacie: ["Caisse, stock, fichier clients et rapports, avant la licence", "Till, stock, customer file and reports, before my bachelor's"],
  } },
];

// les racines : ce que la licence a posé dessous
export const RACINES = [
  ["Réseaux", "Networks"], ["Algorithmique", "Algorithms"], ["Statistiques", "Statistics"], ["Bases de données", "Databases"], ["C et Linux", "C and Linux"],
];

// les étoiles du parcours ; `vers` dit à quelles étoiles suivantes elles sont reliées
export const ETAPES_CIEL = [
  { quand: ["2023", "2023"], quoi: ["Bac de maths, 17,27 sur 20", "Maths baccalauréat, 17.27 out of 20"], plus: ["Béjaïa, Algérie", "Béjaïa, Algeria"], vers: [1] },
  { quand: ["2023 à 2026", "2023 to 2026"], quoi: ["Licence d'informatique", "BSc in computer science"], plus: ["Sorbonne Université", "Sorbonne Université"], vers: [2, 3, 4] },
  { quand: ["2024 à 2026", "2024 to 2026"], quoi: ["Ambassadeur de marque", "Brand ambassador"], plus: ["Nespresso, conseil et vente", "Nespresso, advice and sales"], emploi: true, vers: [5] },
  { quand: ["2024 à 2025", "2024 to 2025"], quoi: ["Employé commercial", "Shop assistant"], plus: ["Auchan, rayon et stocks", "Auchan, shelves and stock"], emploi: true, vers: [] },
  { quand: ["2026 à 2028", "2026 to 2028"], quoi: ["Master MIAGE", "MIAGE master's"], plus: ["Université Paris Cité, délégué de groupe", "Université Paris Cité, class rep"], vers: [5] },
  { quand: ["Maintenant", "Now"], quoi: ["Alternance en data", "Data apprenticeship"], plus: ["Votre entreprise ?", "Your company?"], libre: true, vers: [] },
];

// `mot` ou `trace` : le bonjour qui s'écrit dans le ciel
export const LANGUES = [
  { nom: ["Français", "French"], niveau: ["Bilingue", "Bilingual"], bonjour: "Bonjour", code: "fr", teinte: [0.36, 0.60, 1] },
  { nom: ["Anglais", "English"], niveau: ["Courant, C1", "Fluent, C1"], bonjour: "Hello", code: "en", teinte: [1, 0.60, 0.20] },
  { nom: ["Arabe", "Arabic"], niveau: ["Bilingue", "Bilingual"], bonjour: "Marhaban", code: "ar", trace: MARHABAN, teinte: [0.16, 0.90, 0.56] },
  { nom: ["Kabyle", "Kabyle"], niveau: ["Langue maternelle", "Mother tongue"], bonjour: "Azul", code: "kab", trace: AZUL, teinte: [1, 0.40, 0.16] },
];
