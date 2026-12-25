// Les listes du site : projets, études, emplois, rythme et outils.
// Chaque texte est donné en français puis en anglais.

export const PROJETS = [
  { nom: "ZHFlix", ancre: "zhflix", depot: "zhflix", annee: 2026, outils: "Python, PostgreSQL, Elasticsearch, Kafka, Redis, Docker, Kubernetes" },
  { nom: "Détection de fraude bancaire", ancre: "fraude", depot: "fraud-detection", annee: 2026, outils: "Python, scikit-learn, XGBoost" },
  { nom: "Observatoire du marché immobilier", ancre: "immo", depot: "immo-idf", annee: 2026, outils: "Python, SQL, DuckDB, Power BI" },
  { nom: "Revue de rémunération", ancre: "remuneration", depot: "revue-remuneration", annee: 2026, outils: "Excel, Power Query, Python, Power BI" },
];

// projets de licence ; ceux qui ont une démonstration ont une ancre et ne sont pas dans la liste
export const INDEX = [
  {
    nom: "Casseur de Vigenère", titre: ["Casser un code sans la clé", "Breaking a code without the key"], ancre: "vigenere",
    depot: "vigenere-codebreaker", annee: 2025, outils: "Python",
  },
  {
    nom: "Prédateurs et proies", titre: ["Loups et moutons", "Wolves and sheep"], ancre: "loups",
    depot: "predator-prey-simulation", annee: 2024, outils: "Python",
  },
  {
    nom: "Appariement stable", titre: ["Appariement stable", "Stable matching"], depot: "stable-matching-gale-shapley", annee: 2026, outils: "Python",
    texte: ["Affecter des étudiants à des masters : Gale-Shapley, puis trois modèles d'optimisation", "Assigning students to master's degrees: Gale-Shapley, then three optimisation models"],
  },
  {
    nom: "Émulateur de processeur", titre: ["Émulateur de processeur", "CPU emulator"], depot: "cpu-emulator", annee: 2025, outils: "Java",
    texte: ["Mémoire, instructions et périphériques, jusqu'à lancer la borne d'arcade Asteroids", "Memory, instructions and devices, up to running the Asteroids arcade machine"],
  },
  {
    nom: "Cipher Breaker", titre: ["Casseur de substitutions", "Substitution breaker"], depot: "cipher-breaker", annee: 2025, outils: "Python",
    texte: ["Retrouver un alphabet mélangé grâce aux groupes de 4 lettres les plus courants en français", "Recovering a scrambled alphabet from the most common 4-letter groups in French"],
  },
  {
    nom: "PinBoard", titre: ["PinBoard", "PinBoard"], depot: "pinboard-vector-studio", annee: 2025, outils: "Java, JavaFX",
    texte: ["Un éditeur de dessin vectoriel, avec groupes et retour en arrière illimité", "A vector drawing editor, with groups and unlimited undo"],
  },
  {
    nom: "Crossword Forge", titre: ["Mots croisés", "Crosswords"], depot: "crossword-forge", outils: "Java",
    texte: ["Remplir une grille à partir d'un dictionnaire, par propagation de contraintes", "Filling a grid from a dictionary, by constraint propagation"],
  },
  {
    nom: "Expression Engine", titre: ["Calcul symbolique", "Symbolic maths"], depot: "expression-engine", outils: "Java",
    texte: ["Évaluer, simplifier et dériver des expressions", "Evaluating, simplifying and differentiating expressions"],
  },
  {
    nom: "MultiSet Lab", titre: ["Multi-ensemble", "Multiset"], depot: "multiset-lab", annee: 2025, outils: "Java",
    texte: ["Compter les mots de Guerre et Paix avec plusieurs structures de données, et comparer leur vitesse", "Counting the words in War and Peace with several data structures, and comparing their speed"],
  },
  {
    nom: "Application Pharmacie", titre: ["Logiciel de pharmacie", "Pharmacy software"], annee: 2023, outils: "WinDev, HFSQL",
    texte: ["Caisse, stock, fichier clients et rapports : un projet privé, fait avant la licence", "Till, stock, customer file and reports: a private project from before my bachelor's"],
  },
];

// frise : mois comptés depuis septembre 2023
export const FRISE = [
  { de: 0, a: 34, classe: "etudes", nom: ["Licence Informatique", "BSc in Computer Science"], ou: ["Sorbonne Université", "Sorbonne Université"] },
  { de: 13, a: 32, nom: ["Ambassadeur de marque", "Brand ambassador"], ou: ["Nespresso, à temps partiel", "Nespresso, part-time"] },
  { de: 15, a: 28, nom: ["Employé commercial", "Shop assistant"], ou: ["Auchan, à temps partiel", "Auchan, part-time"] },
  { de: 36, a: 61, classe: "etudes", nom: ["Master MIAGE, données de l'entreprise", "Master's in MIAGE, company data"], ou: ["Université Paris Cité", "Université Paris Cité"] },
  { de: 40, a: 61, classe: "libre", nom: ["Alternance en data", "Data apprenticeship"], ou: ["Contrat d'apprentissage, CFA numiA", "Apprenticeship contract, CFA numiA"], dans: ["Votre entreprise ?", "Your company?"] },
];

// les quatre étoiles du parcours
export const ETAPES_CIEL = [
  { quand: ["2023", "2023"], quoi: ["Baccalauréat, mention Très bien", "Baccalauréat, highest honours"] },
  { quand: ["2023 à 2026", "2023 to 2026"], quoi: ["Licence d'informatique, Sorbonne Université", "BSc in computer science, Sorbonne Université"] },
  { quand: ["2026 à 2028", "2026 to 2028"], quoi: ["Master MIAGE, Université Paris Cité", "MIAGE master's, Université Paris Cité"] },
  { quand: ["Maintenant", "Now"], quoi: ["Alternance en data", "Data apprenticeship"] },
];

// 1 = en entreprise, 0 = à l'université, du lundi au vendredi (calendrier officiel du groupe 1)
export const SEMAINES = [
  { quand: ["Jusqu'à fin janvier 2027, la plupart des semaines", "Until the end of January 2027, most weeks"], jours: [0, 0, 0, 1, 1] },
  { quand: ["De février à l'été 2027", "From February to summer 2027"], jours: [0, 0, 1, 1, 1] },
  { quand: ["Vacances universitaires et été", "University holidays and summer"], jours: [1, 1, 1, 1, 1] },
  { quand: ["M2, de la rentrée 2027 à début février 2028", "Second year, from autumn 2027 to early February 2028"], jours: [1, 1, 0, 0, 0] },
  { quand: ["Ensuite, jusqu'en septembre 2028", "Then, until September 2028"], jours: [1, 1, 1, 1, 1] },
];

export const COLONNES = [["ZHFlix", "ZHFlix"], ["Fraude", "Fraud"], ["Immo", "Housing"], ["Rémuné­ration", "Pay"]];
export const OUTILS = [
  { nom: ["Python", "Python"], ou: [1, 1, 1, 1] },
  { nom: ["SQL (PostgreSQL, DuckDB)", "SQL (PostgreSQL, DuckDB)"], ou: [1, 0, 1, 0] },
  { nom: ["Power BI", "Power BI"], ou: [0, 0, 1, 1] },
  { nom: ["Excel et Power Query", "Excel and Power Query"], ou: [0, 0, 0, 1] },
  { nom: ["scikit-learn, XGBoost", "scikit-learn, XGBoost"], ou: [0, 1, 0, 0] },
  { nom: ["Embeddings, Elasticsearch", "Embeddings, Elasticsearch"], ou: [1, 0, 0, 0] },
  { nom: ["Kafka, Redis", "Kafka, Redis"], ou: [1, 0, 0, 0] },
  { nom: ["Docker, Kubernetes", "Docker, Kubernetes"], ou: [1, 0, 0, 0] },
  { nom: ["Tests et intégration continue", "Tests and continuous integration"], ou: [1, 1, 1, 1] },
];
