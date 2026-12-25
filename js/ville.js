// immo-idf : Paris la nuit. On bouge son budget, et les quartiers trop chers s'éteignent.

import { brancherRecherche } from "./choix.js";
import { chercheur, codeActuel, contour, lireCommunes } from "./communes.js";
import { allerVers } from "./defiler.js";
import { json, octets, prixCommunes, simplifier } from "./donnees.js";
import { copier } from "./message.js";
import { euros, nombre, ordinal, pourcent, selonLangue, t } from "./textes.js";

const ANNEE = "2025";
const VENTES_MINI = 10; // en dessous, une médiane ne veut pas dire grand chose
const SAINT_DENIS = "93066"; // a absorbé Pierrefitte en 2025 : pas comparable à 2024
// les noms écrits sur la ville, du plus utile au moins utile s'il manque de la place
const REPERES = ["75106", "93066", "93048", "75118", "93008", "92012", "92050", "75116", "75113", "94081", "75120", "92051", "94028", "78646", "95018", "93051", "92002", "94017", "93005", "78498"];
const OUVERTURE = 6;     // sur la vue d'ensemble, on n'en garde que quelques uns
const HAUT = 1000000, BAS = 250000; // le trajet du budget pendant la démonstration

let donnees = null;
export const lireVille = () => (donnees ??= Promise.all([json("carte.json"), prixCommunes(), octets(new URL("../donnees/rues.bin", import.meta.url))])
  .then(([topo, lignes, rues]) => ({ topo, lignes, rues })));

const nomCourt = (nom) => nom.replace(" Arrondissement", "").replace(/^Paris /, "Paris\u00a0"); // « Paris 6e » ne se coupe pas
const aParis = (code) => code.startsWith("751");

/** Pour chaque type de bien : code → prix, ventes, rang et évolution. */
function resumer(lignes) {
  const parType = {};
  for (const type of ["Appartement", "Maison"]) {
    const garder = lignes.filter((l) => l.type_bien === type && Number(l.nb_ventes) >= VENTES_MINI);
    const avant = new Map(garder.filter((l) => l.annee !== ANNEE).map((l) => [l.code, Number(l.prix_m2)]));
    const actuels = garder.filter((l) => l.annee === ANNEE).sort((a, b) => b.prix_m2 - a.prix_m2);
    const table = new Map();
    actuels.forEach((l, i) => {
      const prix = Number(l.prix_m2);
      const ancien = l.code === SAINT_DENIS ? undefined : avant.get(l.code);
      table.set(l.code, {
        prix, ventes: Number(l.nb_ventes), rang: i + 1, total: actuels.length,
        evolution: ancien ? prix / ancien - 1 : null,
      });
    });
    parType[type] = { table, cher: actuels[0], abordable: actuels.at(-1) };
  }
  return parType;
}

export async function demarrerVille(monde) {
  const { topo, lignes } = await lireVille();
  const communes = lireCommunes(topo);
  const parCode = new Map(communes.map((c) => [c.code, c]));
  const prix = resumer(lignes);
  const vendues = new Set(lignes.map((l) => codeActuel(l.code)));
  const ou = chercheur(communes);

  const el = (id) => document.getElementById(id);
  const lecture = el("lecture");
  const champ = el("commune");
  const budget = el("budget");
  const surface = el("surface");
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let type = "Appartement";
  let mode = "budget";
  let possibles = []; // les communes où le bien médian tient dans le budget
  let choisie = null;
  let survol = null;

  // adresse courte de chaque commune, pour pouvoir envoyer un lien
  const parAdresse = new Map();
  const adresses = new Map();
  for (const c of communes) {
    let a = simplifier(c.nom);
    if (parAdresse.has(a) || document.getElementById(a)) a += `-${c.code.slice(0, 2)}`;
    parAdresse.set(a, c.code);
    adresses.set(c.code, a);
  }

  const cout = (v) => v.prix * Number(surface.value);

  // ---------- l'éclairage : chaque commune a sa lumière, qui rejoint doucement sa cible
  const lumieres = communes.map(() => ({ vu: 1, but: 1, vif: 1, vifBut: 1, retard: 0 }));
  const auBudget = () => mode === "budget" && monde?.pose() === "ville-pres";
  let sol = [0, 0];        // là où la souris touche la ville
  let noms = [];           // les étiquettes : la bulle de la souris, la commune choisie, puis les repères

  function eclairer() {
    if (!monde) return;
    const bons = auBudget() ? new Set(possibles.map(([code]) => code)) : null;
    const plongee = choisie !== null && monde.pose() === "ville-pres";
    communes.forEach((c, i) => {
      const l = lumieres[i];
      const but = bons ? (bons.has(c.code) ? 1.7 : 0) : plongee && c.code !== choisie ? 0.62 : 1;
      if (but !== l.but) l.retard = Math.random() * 0.22;
      l.but = but;
      l.vifBut = c.code === survol ? 1.5 : 1;
    });
    for (const e of noms) {
      if (e.bulle) e.force = survol && !(plongee && survol === choisie) ? 1 : 0;
      else if (e.choix) e.force = plongee ? 1 : 0;
      else e.force = e.code !== survol && !plongee && (!bons || bons.has(e.code)) ? 1 : 0;
    }
    // le tour de la commune sous la souris, sinon celui de la commune choisie
    const tracee = survol ?? (plongee ? choisie : null);
    if (monde.scene() === "ville") monde.tendre("ville", tracee ? contour(parCode.get(tracee)) : []);
  }
  monde?.surImage((dt, a, b) => {
    const s = monde.scenes.ville;
    if (!s || (a !== "ville" && b !== "ville")) return;
    lumieres.forEach((l, i) => {
      if (l.vu === l.but && l.vif === l.vifBut) return;
      if (l.retard > 0) l.retard -= dt;
      else {
        const pas = dt * (l.but < l.vu ? 1.15 : 1.9);
        l.vu = Math.abs(l.but - l.vu) <= pas ? l.but : l.vu + Math.sign(l.but - l.vu) * pas;
      }
      l.vif = Math.abs(l.vifBut - l.vif) < 0.01 ? l.vifBut : l.vif + (l.vifBut - l.vif) * (1 - Math.exp(-dt * 9));
      const g = (communes[i].id + 1) * 4;
      s.valeurs[g] = Math.round(l.vu * 63.75);
      s.valeurs[g + 1] = Math.round(l.vif * 63.75);
      s.change = true;
    });
  });

  // ---------- les étiquettes et la caméra
  const ecriture = (code) => {
    const v = prix[type].table.get(code);
    const { nom } = parCode.get(code);
    return v ? `${nom} <b>${nombre(v.prix)} ${t("m2")}</b>` : nom;
  };
  function nommer() {
    if (!monde) return;
    const place = (c) => [c.centre[0], 0.05, c.centre[1]];
    noms = monde.etiqueter("ville", [
      { p: () => [sol[0], 0.05, sol[1]], classe: "commune", html: survol ? ecriture(survol) : "", dx: 18, dy: -20, toujours: true, souple: true, force: survol ? 1 : 0, bulle: true },
      ...(choisie ? [{ p: place(parCode.get(choisie)), classe: "commune", html: ecriture(choisie), dx: 14, dy: -10, toujours: true, souple: true, code: choisie, choix: true }] : []),
      ...REPERES.slice(0, innerWidth < 1350 ? 9 : 20).map((code, i) => ({ p: place(parCode.get(code)), classe: "commune", html: ecriture(code), dx: 10, dy: -8, souple: true, code, poses: i < OUVERTURE ? undefined : ["ville-pres"] })),
    ]);
  }
  function survoler(code) {
    if (code === survol) return;
    survol = code;
    document.getElementById("nuit").style.cursor = code ? "pointer" : "";
    const bulle = noms.find((e) => e.bulle);
    if (bulle && code) {
      bulle.el.innerHTML = ecriture(code);
      bulle.l = bulle.el.offsetWidth;
      bulle.h = bulle.el.offsetHeight;
    }
    eclairer();
    if (monde.pose() === "ville-pres") decrire(code ?? choisie);
  }
  function viser() {
    if (!monde) return;
    if (!choisie) { monde.decadrer("ville-pres"); return; }
    const c = parCode.get(choisie);
    const [x, z] = c.centre;
    // on regarde vers Paris, pour garder un repère au fond
    const n = Math.hypot(x, z) || 1;
    const [ax, az] = n < 6 ? [0.12, 0.9] : [x / n, z / n];
    monde.cadrer("ville-pres", { cible: [x, 0, z], vers: [ax, 0.78, az], mini: 4, marge: 0.09, points: contour(c).map((f) => ({ p: f.debut })), choisi: true });
  }

  monde?.surPose((pose, scene) => {
    if (scene !== "ville") return;
    if (pose === "ville-pres") annoncer();
    eclairer();
  });
  monde?.surSurvol((scene, souris) => {
    const ici = scene === "ville" && souris ? monde.auSol(souris) : null;
    const c = ici ? ou(...ici) : null;
    if (c) sol = ici;
    if (scene === "ville" || survol) monde.eclairer(c ? ici : null);
    survoler(c && vendues.has(c.code) ? c.code : null);
  });
  monde?.surClic((scene, souris) => {
    if (scene !== "ville") return;
    const ici = monde.auSol(souris);
    const c = ici ? ou(...ici) : null;
    const code = c && vendues.has(c.code) ? c.code : null;
    if (monde.pose() !== "ville-pres") { if (code) allerA(code, mode); return; }
    choisir(code === choisie ? null : code);
  });

  // ---------- la lecture
  function decrire(code) {
    lecture.replaceChildren();
    const ajouter = (balise, classe, texte) => {
      const e = document.createElement(balise);
      if (classe) e.className = classe;
      e.textContent = texte;
      lecture.append(e);
      return e;
    };
    const bien = { type: t(type === "Maison" ? "la-maison" : "l-appartement"), surface: nombre(Number(surface.value)), budget: euros(Number(budget.value)) };
    if (!code && mode === "budget") {
      const p = ajouter("p", "prix", nombre(possibles.length));
      const sur = document.createElement("small");
      sur.textContent = ` ${t("communes-sur", { total: nombre(prix[type].table.size) })}`;
      p.append(sur);
      const d = ajouter("p", "detail", t(possibles.length ? "budget-ou" : "budget-rien", bien));
      if (!possibles.length) return;
      if (monde && possibles.length < prix[type].table.size) d.append(" ", t("les-autres"));
      // à Paris, les maisons sont trop rares pour compter par arrondissement
      const paris = [...prix[type].table.keys()].filter(aParis).length;
      const reste = possibles.filter(([c]) => aParis(c)).length;
      if (paris === 20) d.append(" ", t(reste === 20 ? "paris-tout" : reste > 1 ? "paris-reste" : reste ? "paris-un" : "paris-rien", { n: nombre(reste) }));
      const plus = ajouter("p", "detail", `${t("les-plus-vendues")} `);
      const top = [...possibles].sort((a, b) => b[1].ventes - a[1].ventes).slice(0, 3);
      top.forEach(([c], i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = parCode.get(c).nom;
        b.addEventListener("click", () => choisir(c));
        plus.append(b, i < top.length - 1 ? ", " : ".");
      });
      return;
    }
    if (!code) {
      const { cher, abordable } = prix[type];
      ajouter("p", "nom", t("prix-extremes", {
        min: euros(Number(abordable.prix_m2)), communeMin: nomCourt(abordable.commune),
        max: euros(Number(cher.prix_m2)), communeMax: nomCourt(cher.commune),
      }));
      ajouter("p", "detail", t(matchMedia("(hover: none)").matches ? "bornes-aide-doigt" : "bornes-aide"));
      return;
    }
    const v = prix[type].table.get(code);
    ajouter("p", "nom", parCode.get(code).nom);
    if (!v) {
      ajouter("p", "detail", t("peu-de-ventes"));
      return;
    }
    const p = ajouter("p", "prix", nombre(v.prix));
    const unite = document.createElement("small");
    unite.textContent = ` ${t("m2")}`;
    p.append(unite);
    if (mode === "budget") {
      const ecart = Number(budget.value) - cout(v);
      ajouter("p", "detail", t(ecart >= 0 ? "budget-reste" : "budget-manque", { ...bien, cout: euros(cout(v)), ecart: euros(Math.abs(ecart)) }));
      return;
    }
    ajouter("p", "detail", t(v.rang === 1 ? "rang-un" : "rang", { rang: ordinal(v.rang), total: nombre(v.total), ventes: nombre(v.ventes) })
      + (v.evolution === null ? "" : ` ${t("evolution", { evolution: pourcent(v.evolution, 1, true) })}`));
    if (code === choisie) {
      const lien = ajouter("button", "", t("copier-lien"));
      lien.type = "button";
      lien.addEventListener("click", () => {
        copier(`${location.origin}${location.pathname}#${adresses.get(code)}`, "lien-copie");
      });
    }
  }

  function choisir(code) {
    arreter();
    choisie = code;
    decrire(code);
    nommer();
    viser();
    eclairer();
    champ.value = code ? parCode.get(code).nom : "";
    try {
      history.replaceState(null, "", code ? `#${adresses.get(code)}` : location.pathname + location.search);
    } catch (e) { /* page ouverte dans un cadre : tant pis pour l'adresse */ }
  }

  // ---------- recherche
  const index = communes.map((c) => ({ code: c.code, nom: c.nom, cle: simplifier(c.nom) }));
  const chercher = (texte, max = 8) => {
    const cle = simplifier(texte);
    if (!cle) return [];
    const note = (c) => (c.cle.startsWith(cle) ? 0 : c.cle.includes(`-${cle}`) ? 1 : c.cle.includes(cle) ? 2 : 3);
    return index.map((c) => [note(c), c]).filter(([n]) => n < 3)
      .sort((a, b) => a[0] - b[0] || (prix[type].table.get(b[1].code)?.ventes ?? 0) - (prix[type].table.get(a[1].code)?.ventes ?? 0))
      .slice(0, max).map(([, c]) => c);
  };
  brancherRecherche({
    champ, liste: el("propositions"), chercher,
    ecrire(c) {
      const v = prix[type].table.get(c.code);
      return [c.nom, v ? `${nombre(v.prix)} ${t("m2")}` : ""];
    },
    valider: (c) => choisir(c.code),
  });

  // ---------- budget : on éteint les communes où le bien médian coûte plus cher
  function calculer() {
    el("valeur-budget").textContent = euros(Number(budget.value));
    el("valeur-surface").textContent = `${nombre(Number(surface.value))} m²`;
    possibles = [...prix[type].table].filter(([code, v]) => parCode.has(code) && cout(v) <= Number(budget.value));
  }
  function refaire() {
    calculer();
    decrire(survol ?? choisie);
    eclairer();
  }
  const modes = [...document.querySelectorAll("[data-depart]")];
  function changerMode(nouveau) {
    mode = nouveau;
    for (const m of modes) m.setAttribute("aria-pressed", String(m.dataset.depart === mode));
    el("par-commune").hidden = mode !== "commune";
    el("par-budget").hidden = mode !== "budget";
  }
  for (const b of modes) {
    b.addEventListener("click", () => {
      changerMode(b.dataset.depart);
      calculer();
      if (mode === "budget") choisir(null);
      else { arreter(); refaire(); }
    });
  }
  for (const r of [budget, surface]) {
    r.addEventListener("pointerdown", arreter);
    r.addEventListener("input", () => { arreter(); refaire(); });
  }
  for (const r of document.querySelectorAll('input[name="type"]')) {
    r.addEventListener("change", () => {
      type = r.value;
      arreter();
      calculer();
      nommer();
      refaire();
    });
  }

  // ---------- la démonstration : à la première visite, le budget descend tout seul
  let demo = null, vue = false;
  function annoncer() {
    if (vue || mode !== "budget" || choisie || calme.matches) return;
    vue = true;
    demo = -0.25;
    budget.value = HAUT;
    lecture.setAttribute("aria-live", "off");
    refaire();
  }
  function arreter() {
    vue = true;
    if (demo === null) return;
    demo = null;
    lecture.setAttribute("aria-live", "polite");
  }
  monde?.surImage((dt) => {
    if (demo === null || !monde.scenes.ville) return;
    demo += dt / 6;
    const k = Math.min(Math.max(demo, 0), 1);
    // en proportion : autant de temps pour passer de 1 000 000 à 500 000 que de 500 000 à 250 000
    const valeur = HAUT * Math.pow(BAS / HAUT, k * k * (3 - 2 * k));
    if (Math.abs(Number(budget.value) - valeur) >= 5000 || k === 1) {
      budget.value = Math.round(valeur / 5000) * 5000;
      refaire();
    }
    if (k === 1) arreter();
  });

  // « un point pour deux logements » : vrai seulement si on dessine tous les points
  let part = 1;
  const direNombre = () => {
    const n = Math.round(219677 / ((monde?.infos.ville?.posees ?? 109838) * part));
    el("texte-immo").textContent = t("immo-texte-n", { n: t("nombres")[Math.min(n, 6) - 1] });
  };
  monde?.surNombre((p) => { part = p; direNombre(); });

  selonLangue(() => {
    direNombre();
    calculer();
    nommer();
    refaire();
  });

  function allerA(code, avec = "commune") {
    allerVers(document.getElementById("demo-ville").parentElement);
    changerMode(avec);
    choisir(code);
  }
  const depuisAdresse = () => {
    const code = parAdresse.get(decodeURIComponent(location.hash.slice(1)));
    if (code && code !== choisie) allerA(code);
  };
  window.addEventListener("hashchange", depuisAdresse);
  depuisAdresse();

  return { chercher, allerA, parNom: (nom) => index.find((c) => c.nom === nomCourt(nom))?.code };
}
