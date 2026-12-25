// ZHFlix : le calcul de recommandation du projet, refait dans la page.
// Un film = 384 nombres. Le profil = la moyenne des films choisis (average_embeddings).
// On propose les films dont les nombres pointent dans la même direction (cosinus).

import { brancherRecherche } from "./choix.js";
import { json, octets, simplifier } from "./donnees.js";
import { chargerModele, vecteur } from "./modele.js";
import { CIEL, placeFilm } from "./scenes.js";
import { langue, nombre, pourcent, selonLangue, t } from "./textes.js";

const DIM = 384;
const VOISINS = 8;
const CHOIX_MAX = 10; // ZHFlix regarde les 10 derniers favoris
const DEPART = ["Interstellar", "The Martian"];

const lire = async (nom) => new Int8Array((await octets(new URL(`../donnees/${nom}`, import.meta.url))).buffer);

let donnees = null;
/** Les films et leurs nombres : la scène et l'outil s'en servent, un seul téléchargement. */
export const lireFilms = () => (donnees ??= Promise.all([json("films.json"), lire("films_histoire.bin")]).then(([d, vecteurs]) => ({
  ...d, vecteurs,
  films: d.films.map(([titre, annee, x, y, z, r, region], i) => ({ i, titre, annee, x, y, z, r, region, cle: simplifier(titre) })),
})));

function normer(brut) {
  const v = new Float32Array(brut.length);
  for (let d = 0; d < brut.length; d += DIM) {
    let s = 0;
    for (let k = 0; k < DIM; k++) s += brut[d + k] ** 2;
    const norme = Math.sqrt(s);
    for (let k = 0; k < DIM; k++) v[d + k] = brut[d + k] / norme;
  }
  return v;
}
const propre = (texte) => texte.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const ligne = (v, i) => v.subarray(i * DIM, (i + 1) * DIM);

export function moyenne(v, ids) {
  const p = new Float32Array(DIM);
  for (const i of ids) for (let k = 0; k < DIM; k++) p[k] += v[i * DIM + k];
  const norme = Math.hypot(...p) || 1;
  return p.map((x) => x / norme);
}

export function plusProches(v, profil, sans, combien) {
  const notes = [];
  for (let i = 0; i < v.length / DIM; i++) {
    if (sans.has(i)) continue;
    let s = 0;
    for (let k = 0; k < DIM; k++) s += v[i * DIM + k] * profil[k];
    notes.push([i, s]);
  }
  return notes.sort((a, b) => b[1] - a[1]).slice(0, combien);
}

export async function demarrerFilms(monde) {
  const el = (id) => document.getElementById(id);
  const liste = el("voisins");
  const choisis = el("choisis");
  const titreCompte = el("titre-compte");
  const champFilm = el("film");
  const champHistoire = el("histoire");
  const etat = el("etat-modele");
  const modes = [...document.querySelectorAll("#demo-films [data-mode]")];

  const [d, avecBrut, histoiresBrut] = await Promise.all([lireFilms(), lire("films_zhflix.bin"), lire("histoires.bin")]);
  const { films } = d;
  const [avecTitre, sansTitre, histoires] = [normer(avecBrut), normer(d.vecteurs), normer(histoiresBrut)];
  const places = films.map(placeFilm);

  let mode = modes.find((b) => b.getAttribute("aria-pressed") === "true").dataset.mode;
  let picks = DEPART.map((n) => films.findIndex((f) => f.titre === n));
  let histoire = { n: 0, profil: ligne(histoires, 0) }; // n = numéro de l'histoire d'exemple, ou null
  let proches = [];
  let survol = null;

  function calculer() {
    if (mode === "histoire") proches = plusProches(sansTitre, histoire.profil, new Set(), VOISINS);
    else if (!picks.length) proches = [];
    else {
      const v = titreCompte.checked ? avecTitre : sansTitre;
      proches = plusProches(v, moyenne(v, picks), new Set(picks), VOISINS);
    }
    ecrireVoisins();
    montrer(true);
  }

  // ---------- le ciel : ce qui brille, ce qui est nommé, d'où l'on regarde
  const surPlace = () => ["films-pres", "services"].includes(monde?.pose());
  function montrer(viser = false) {
    if (!monde) return;
    const pris = new Set(mode === "films" ? picks : []);
    const rang = new Map(proches.map(([i], k) => [i, k + 1]));
    const pres = surPlace();
    monde.allumer("films", (g) => {
      if (!pres) return g === survol ? [3.6, 1, 1.7] : [1.7, 1, 1.12];
      if (pris.has(g)) return [3.4, 1, 2.1];
      if (rang.has(g)) return [g === survol ? 3.9 : 2.7, 1, 1.7];
      return g === survol ? [2.6, 1, 1.6] : [0.34, 0, 0.9];
    });
    const noms = [];
    if (pres) {
      if (survol !== null && !pris.has(survol) && !rang.has(survol)) noms.push({ p: places[survol], texte: `${films[survol].titre}, ${films[survol].annee}`, dx: 16, toujours: true });
      for (const i of pris) noms.push({ p: places[i], texte: films[i].titre, classe: "choisi", dx: 18, toujours: true, souple: true });
      for (const [i, k] of rang) noms.push({ p: places[i], html: `<b>${k}</b>${propre(films[i].titre)}`, classe: "voisin", dx: 14, souple: true });
    } else {
      if (survol !== null) noms.push({ p: places[survol], texte: `${films[survol].titre}, ${films[survol].annee}`, dx: 16, toujours: true });
      for (const [fr, en, x, y, z] of d.regions) noms.push({ p: placeFilm({ x, y, z }), texte: langue === "en" ? en : fr, classe: "region", dx: -40 });
    }
    monde.etiqueter("films", noms);

    // un fil de chaque film choisi vers ses voisins ; pour une histoire, un fil depuis le milieu
    const milieu = centre(proches.map(([i]) => i));
    const departs = mode === "films" ? [...pris].slice(-4).map((i) => places[i]) : [milieu];
    monde.tendre("films", !pres ? [] : departs.flatMap((a, k) => proches.map(([i], n) => {
      const b = places[i];
      const m = [0, 1, 2].map((q) => (a[q] + b[q]) / 2 + (places[i][q] - milieu[q]) * 0.18);
      return { debut: a, milieu: m, fin: b, couleur: [1, 0.78, 0.44], eclat: 0.62, phase: n * 0.13 + k * 0.4, vitesse: 0.24, epaisseur: 0.03 };
    })));

    if (!viser || !proches.length) return;
    const groupe = [...pris, ...proches.map(([i]) => i)];
    const c = centre(groupe);
    // on se place à l'extérieur du nuage, pour ne pas avoir d'étoile devant
    const dir = c.map((v, q) => (v - CIEL.centre[q]) * 0.09 + [0, 0.05, 1][q]);
    const points = groupe.map((i) => ({ p: places[i], l: 26 + films[i].titre.length * 7.6 }));
    monde.cadrer("films-pres", { scene: "films", cible: c, vers: dir, mini: 6, points, tourne: true, choisi: true });
    monde.cadrer("services", { scene: "films", cible: c, vers: [dir[0] - 0.3, dir[1] + 0.22, dir[2]], mini: 12, points, tourne: true, choisi: true });
  }
  const centre = (ids) => (ids.length ? [0, 1, 2].map((q) => ids.reduce((s, i) => s + places[i][q], 0) / ids.length) : CIEL.centre);

  function survoler(i) {
    if (i === survol) return;
    survol = i;
    [...liste.children].forEach((li, k) => li.classList.toggle("vise", proches[k]?.[0] === i));
    montrer();
  }
  monde?.surSurvol((scene, souris) => {
    if (scene !== "films") return;
    const i = souris ? monde.viser(souris, places, 0.045) : null;
    document.getElementById("nuit").style.cursor = i === null ? "" : "pointer";
    survoler(i);
  });
  monde?.surClic((scene, souris) => {
    if (scene !== "films") return;
    const i = monde.viser(souris, places, 0.06);
    if (i === null) return;
    if (surPlace()) basculer(i);
    else survoler(i);
  });
  monde?.surPose((pose, scene) => { if (scene === "films") montrer(); });

  // ---------- choix des films
  function basculer(i) {
    survol = null;
    if (mode === "histoire") {
      picks = [i];
      changerMode("films");
      return;
    }
    picks = picks.includes(i) ? picks.filter((p) => p !== i) : [...picks, i].slice(-CHOIX_MAX);
    ecrireChoisis();
    calculer();
  }
  function ecrireChoisis() {
    choisis.replaceChildren(...picks.map((i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = films[i].titre;
      b.setAttribute("aria-label", t("retirer-film", { film: films[i].titre }));
      b.addEventListener("click", () => basculer(i));
      li.append(b);
      return li;
    }));
  }
  function ecrireVoisins() {
    liste.replaceChildren(...proches.map(([i, note], k) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      const rang = document.createElement("i");
      rang.textContent = k + 1;
      const titre = document.createElement("b");
      titre.textContent = films[i].titre;
      const annee = document.createElement("span");
      annee.textContent = films[i].annee;
      const n = document.createElement("span");
      n.className = "ressemblance";
      n.textContent = nombre(note, 2);
      n.style.setProperty("--part", pourcent(Math.max(note, 0), 0).replace(/\s/g, ""));
      b.append(rang, titre, annee, n);
      b.title = t("ajouter-film");
      b.addEventListener("click", () => basculer(i));
      b.addEventListener("pointerenter", () => survoler(i));
      b.addEventListener("pointerleave", () => survoler(null));
      b.addEventListener("focus", () => survoler(i));
      b.addEventListener("blur", () => survoler(null));
      li.append(b);
      return li;
    }));
    el("aucun-film").hidden = proches.length > 0;
  }

  const chercher = (texte, max = 7) => {
    const cle = simplifier(texte);
    if (!cle) return [];
    const note = (f) => (f.cle.startsWith(cle) ? 0 : f.cle.includes(`-${cle}`) ? 1 : f.cle.includes(cle) ? 2 : 3);
    // les films sont déjà rangés du plus connu au moins connu
    return films.filter((f) => !picks.includes(f.i)).map((f) => [note(f), f]).filter(([n]) => n < 3)
      .sort((a, b) => a[0] - b[0]).slice(0, max).map(([, f]) => f);
  };
  brancherRecherche({
    champ: champFilm,
    liste: el("films-proposes"),
    chercher,
    ecrire: (f) => [f.titre, String(f.annee)],
    valider: (f) => {
      champFilm.value = "";
      basculer(f.i);
    },
  });
  titreCompte.addEventListener("change", calculer);

  // ---------- histoires
  const boutons = d.histoires.map((_, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.addEventListener("click", () => {
      histoire = { n: k, profil: ligne(histoires, k) };
      ecrireHistoires();
      calculer();
    });
    return b;
  });
  el("histoires").append(...boutons);
  const ecrireHistoires = () => boutons.forEach((b, k) => {
    b.textContent = d.histoires[k][langue === "en" ? 1 : 0];
    b.setAttribute("aria-pressed", String(histoire.n === k));
  });
  el("ma-histoire").addEventListener("submit", async (e) => {
    e.preventDefault();
    const phrase = champHistoire.value.trim();
    if (!phrase) return;
    try {
      etat.textContent = t("modele-charge", { part: pourcent(0, 0) });
      await chargerModele((part) => { etat.textContent = t("modele-charge", { part: pourcent(part, 0) }); });
      const debut = performance.now();
      const v = await vecteur(phrase);
      histoire = { n: null, profil: v };
      etat.textContent = t("modele-pret", { ms: nombre(performance.now() - debut) });
      ecrireHistoires();
      calculer();
    } catch (erreur) {
      console.error("modèle :", erreur);
      etat.textContent = t("modele-absent");
    }
  });

  function changerMode(m) {
    mode = m;
    for (const b of modes) b.setAttribute("aria-pressed", String(b.dataset.mode === m));
    el("depart-films").hidden = m !== "films";
    el("reglage-titre").hidden = m !== "films";
    el("depart-histoire").hidden = m !== "histoire";
    ecrireChoisis();
    calculer();
  }
  for (const b of modes) b.addEventListener("click", () => changerMode(b.dataset.mode));
  selonLangue(() => {
    ecrireHistoires();
    changerMode(mode);
  });

  return { chercher, prendre(i) { if (mode !== "films") changerMode("films"); if (!picks.includes(i)) basculer(i); } };
}
