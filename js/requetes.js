// immo-idf : une vraie base SQL dans le navigateur (SQLite compilé en WebAssembly)

import { csv, prixCommunes } from "./donnees.js";
import { INDEX, PROJETS } from "./contenus.js";
import { langue, nombre, selonLangue, t } from "./textes.js";

const EXEMPLES = [
  {
    nom: ["Les 10 communes les moins chères", "The 10 cheapest towns"],
    sql: `SELECT commune, departement, prix_m2, nb_ventes
FROM prix_communes
WHERE type_bien = 'Appartement' AND annee = 2025 AND nb_ventes >= 10
ORDER BY prix_m2
LIMIT 10;`,
  },
  {
    nom: ["Un 30 m² à moins de 70 000 €", "30 m² for under €70,000"],
    sql: `SELECT commune, departement, prix_m2 * 30 AS prix_30_m2, nb_ventes
FROM prix_communes
WHERE type_bien = 'Appartement' AND annee = 2025
  AND nb_ventes >= 50 AND prix_m2 * 30 < 70000
ORDER BY nb_ventes DESC;`,
  },
  {
    nom: ["Ce qui a le plus monté en un an", "Biggest rises in a year"],
    sql: `SELECT b.commune, a.prix_m2 AS en_2024, b.prix_m2 AS en_2025,
       ROUND(100.0 * b.prix_m2 / a.prix_m2 - 100, 1) AS hausse_pct
FROM prix_communes a
JOIN prix_communes b ON b.code = a.code AND b.type_bien = a.type_bien
WHERE a.annee = 2024 AND b.annee = 2025 AND a.type_bien = 'Appartement'
  AND a.nb_ventes >= 100 AND b.nb_ventes >= 100
ORDER BY hausse_pct DESC
LIMIT 10;`,
  },
  {
    nom: ["Le podium de chaque département", "Top 3 in each department"],
    sql: `SELECT departement, rang, commune, prix_m2
FROM (
  SELECT departement, commune, prix_m2,
         RANK() OVER (PARTITION BY departement ORDER BY prix_m2 DESC) AS rang
  FROM prix_communes
  WHERE type_bien = 'Maison' AND annee = 2025 AND nb_ventes >= 20
)
WHERE rang <= 3;`,
  },
  {
    nom: ["Mes projets en Python", "My Python projects"],
    sql: `SELECT nom, annee, outils, depot
FROM projets
WHERE outils LIKE '%Python%'
ORDER BY annee DESC;`,
  },
];

const TABLES = {
  prix_communes: {
    code: "TEXT", commune: "TEXT", departement: "TEXT", type_bien: "TEXT", annee: "INTEGER",
    nb_ventes: "INTEGER", prix_m2: "INTEGER", prix_median: "INTEGER",
  },
  prix_departements: {
    departement: "TEXT", type_bien: "TEXT", mois: "TEXT", nb_ventes: "INTEGER",
    prix_m2: "INTEGER", prix_median: "INTEGER", surface_m2: "INTEGER",
  },
  projets: { nom: "TEXT", annee: "INTEGER", outils: "TEXT", depot: "TEXT" },
};
const MAX = 200;

let base = null;
async function ouvrirBase() {
  const adresse = new URL("../vendor/sql-wasm.js", import.meta.url).href;
  await new Promise((ok, non) => {
    const s = document.createElement("script");
    s.src = adresse;
    s.onload = ok;
    s.onerror = () => non(new Error("sql-wasm.js"));
    document.head.append(s);
  });
  const [SQL, communes, departements] = await Promise.all([
    window.initSqlJs({ locateFile: (f) => new URL(f, adresse).href }),
    prixCommunes(),
    csv("prix_departements.csv"),
  ]);
  const b = new SQL.Database();
  const projets = [...PROJETS, ...INDEX].map((p) => ({ nom: p.nom, annee: p.annee ?? null, outils: p.outils, depot: p.depot ? `github.com/HaniSlimani/${p.depot}` : null }));
  b.run("BEGIN");
  for (const [table, lignes] of [["prix_communes", communes], ["prix_departements", departements], ["projets", projets]]) {
    const colonnes = Object.entries(TABLES[table]);
    b.run(`CREATE TABLE ${table} (${colonnes.map(([c, type]) => `${c} ${type}`).join(", ")})`);
    const inserer = b.prepare(`INSERT INTO ${table} VALUES (${colonnes.map(() => "?").join(", ")})`);
    for (const l of lignes) inserer.run(colonnes.map(([c, type]) => (type === "INTEGER" && l[c] !== null ? Number(l[c]) : l[c])));
    inserer.free();
  }
  b.run("COMMIT");
  return b;
}

export function demarrerRequetes({ voirCommune }) {
  const champ = document.getElementById("requete");
  const etat = document.getElementById("etat-sql");
  const sortie = document.getElementById("resultat");
  const exemples = document.getElementById("exemples");
  let dernier = null; // dernier résultat, pour le réécrire si la langue change

  const annoncer = (texte, souci = false) => {
    etat.textContent = texte;
    etat.classList.toggle("souci", souci);
  };

  function ecrire({ colonnes, lignes, ms }) {
    const table = document.createElement("table");
    const tete = table.createTHead().insertRow();
    const nombres = colonnes.map((_, i) => lignes.every((l) => l[i] === null || typeof l[i] === "number"));
    colonnes.forEach((c, i) => {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = c;
      if (nombres[i]) th.className = "nombre";
      tete.append(th);
    });
    const corps = table.createTBody();
    for (const l of lignes.slice(0, MAX)) {
      const tr = corps.insertRow();
      l.forEach((v, i) => {
        const td = tr.insertCell();
        if (nombres[i]) {
          td.className = "nombre";
          td.textContent = v === null ? "" : /annee/.test(colonnes[i]) ? v : nombre(v, Number.isInteger(v) ? 0 : 1);
        } else if (colonnes[i] === "commune" && voirCommune(v)) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = v;
          b.addEventListener("click", () => voirCommune(v)());
          td.append(b);
        } else {
          td.textContent = v ?? "";
        }
      });
    }
    sortie.replaceChildren(...(lignes.length ? [table] : []));
    sortie.scrollTop = 0;
    const n = nombre(lignes.length);
    const temps = nombre(ms, ms < 10 ? 1 : 0);
    annoncer(!lignes.length ? t("aucune-ligne")
      : t(lignes.length === 1 ? "une-ligne" : lignes.length > MAX ? "lignes-coupees" : "lignes", { n, ms: temps }));
  }

  async function executer() {
    if (!base) {
      annoncer(t("chargement-sql"));
      base = ouvrirBase();
    }
    let b;
    try {
      b = await base;
    } catch (e) {
      base = null;
      annoncer(t("sql-absent"), true);
      return;
    }
    try {
      const debut = performance.now();
      const resultats = b.exec(champ.value);
      const ms = performance.now() - debut;
      const r = resultats.at(-1);
      dernier = { colonnes: r?.columns ?? [], lignes: r?.values ?? [], ms };
      ecrire(dernier);
    } catch (e) {
      dernier = null;
      sortie.replaceChildren();
      annoncer(t("erreur-sql", { erreur: e.message }), true);
    }
  }

  const boutons = EXEMPLES.map((ex) => {
    const b = document.createElement("button");
    b.type = "button";
    b.addEventListener("click", () => {
      champ.value = ex.sql;
      marquer();
      executer();
    });
    exemples.append(b);
    return b;
  });
  const marquer = () => boutons.forEach((b, i) => b.setAttribute("aria-pressed", String(champ.value === EXEMPLES[i].sql)));

  champ.value = EXEMPLES[0].sql;
  marquer();
  champ.addEventListener("input", marquer);
  champ.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      executer();
    }
  });
  document.getElementById("executer").addEventListener("click", executer);

  document.getElementById("schema").replaceChildren(...Object.entries(TABLES).map(([nom, colonnes]) => {
    const p = document.createElement("p");
    const gras = document.createElement("b");
    gras.textContent = nom;
    p.append(gras, ` (${Object.keys(colonnes).join(", ")})`);
    return p;
  }));

  selonLangue(() => {
    boutons.forEach((b, i) => { b.textContent = EXEMPLES[i].nom[langue === "en" ? 1 : 0]; });
    if (dernier) ecrire(dernier);
  });

  // la base pèse 700 Ko : on ne la charge que quand on approche de la console
  const guet = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return;
    guet.disconnect();
    executer();
  }, { rootMargin: "600px" });
  guet.observe(champ);

  return { executer, reecrire: () => dernier && ecrire(dernier) };
}
