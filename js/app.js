// © 2026 Hani Slimani. Tous droits réservés.

// Point d'entrée : la nuit d'abord, puis chaque outil séparément,
// pour qu'une panne dans l'un n'empêche pas les autres de marcher.

import { dessinerCarte } from "./carte_bancaire.js";
import { demarrerCompetences } from "./competences.js";
import { surveiller } from "./defiler.js";
import { json, octets } from "./donnees.js";
import { demarrerFilms, lireFilms } from "./films.js";
import { demarrerFraude } from "./fraude.js";
import { chargerLangues, demarrerLangues } from "./langues.js";
import { demarrerLoups } from "./loups.js";
import { copier } from "./message.js";
import { creerMonde, etapes, PAYS } from "./monde.js";
import { demarrerPalette } from "./palette.js";
import { demarrerParcours } from "./parcours.js";
import { demarrerRequetes } from "./requetes.js";
import { demarrerRythme, enseigne } from "./rythme.js";
import { demarrerSalaires } from "./salaires.js";
import { demarrerServices } from "./services.js";
import { changerLangue, langue, selonLangue, t } from "./textes.js";
import { demarrerVigenere } from "./vigenere.js";
import { demarrerVille, lireVille } from "./ville.js";

const el = (id) => document.getElementById(id);
const racine = document.documentElement;
const adresse = new URLSearchParams(location.search);
const essayer = async (nom, fn) => {
  try {
    return await fn();
  } catch (e) {
    console.error(`${nom} :`, e);
    return null;
  }
};

// ---------- langue : ?lang=en, sinon le dernier choix, sinon celle du navigateur
let voulue = adresse.get("lang");
try {
  voulue ??= localStorage.getItem("langue");
} catch (e) { /* stockage refusé : le réglage tient le temps de la visite */ }
voulue ??= (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
if (voulue === "en") changerLangue("en");
function basculerLangue() {
  changerLangue(langue === "fr" ? "en" : "fr");
  try {
    localStorage.setItem("langue", langue);
  } catch (e) { /* idem */ }
}
el("bouton-langue").addEventListener("click", basculerLangue);
selonLangue((l) => {
  const [texte, code, nom] = l === "fr" ? ["EN", "en", "Read this site in English"] : ["FR", "fr", "Lire ce site en français"];
  const b = el("bouton-langue");
  b.textContent = texte;
  b.lang = code;
  b.setAttribute("aria-label", nom);
});

// ---------- barre du haut, liens internes, copies
const descendre = () => racine.classList.toggle("descendu", scrollY > innerHeight * 0.35);
addEventListener("scroll", descendre, { passive: true });
descendre();
document.addEventListener("click", (e) => {
  const lien = e.target.closest?.('a[href^="#"]');
  const cible = lien && el(lien.hash.slice(1));
  if (cible) surveiller(cible);
});
const copierAdresse = () => copier("haniislimani@gmail.com", "adresse-copiee");
el("copier").addEventListener("click", copierAdresse);

// ---------- l'essentiel en 30 secondes
const bref = el("bref-boite");
const ouvrirBref = () => bref.showModal();
el("ouvrir-bref").addEventListener("click", ouvrirBref);
el("fermer-bref").addEventListener("click", () => bref.close());
bref.addEventListener("click", (e) => { if (e.target === bref) bref.close(); });
selonLangue(() => {
  el("bref-lignes").replaceChildren(...t("essentiel").map(([quoi, texte]) => {
    const div = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = quoi;
    dd.textContent = texte;
    div.append(dt, dd);
    return div;
  }));
});
el("copier-fiche").addEventListener("click", () => copier([...t("fiche"), "https://hanislimani.github.io/"].join("\n"), "fiche-copiee"));

// ---------- les étapes, à droite de l'écran
const actes = [...document.querySelectorAll(".acte")];
const liensVeille = actes.map((a) => {
  const lien = document.createElement("a");
  lien.href = `#${a.id}`;
  lien.append(document.createElement("span"), document.createElement("i"));
  el("veille").append(lien);
  return lien;
});
selonLangue((l) => actes.forEach((a, i) => { liensVeille[i].firstChild.textContent = (l === "en" && a.dataset.nomEn) || a.dataset.nom; }));
const situer = () => {
  let ici = 0;
  actes.forEach((a, i) => { if (a.getBoundingClientRect().top < innerHeight * 0.55) ici = i; });
  liensVeille.forEach((lien, i) => {
    if (i === ici) lien.setAttribute("aria-current", "true");
    else lien.removeAttribute("aria-current");
  });
};
addEventListener("scroll", situer, { passive: true });
situer();

// ---------- la nuit
// ?pour=ENGIE : le site s'ouvre sur le nom de l'entreprise, puis sur le mien
const pour = (adresse.get("pour") ?? "").replace(/[^\p{L}\p{N} &'.-]/gu, "").trim().slice(0, 24) || null;
const monde = await essayer("3D", async () => {
  if (racine.classList.contains("sans-3d")) return null;
  await Promise.all([330, 500, 620].map((g) => document.fonts.load(`${g} 100px "Hanken Grotesk"`)));
  return creerMonde(el("nuit"), el("etiquettes"), { nomAvant: pour, plein: adresse.get("qualite") === "max" });
});
if (!monde) {
  racine.classList.remove("avec-3d");
  racine.classList.add("sans-3d");
}

essayer("parcours", () => demarrerParcours(monde, pour));
essayer("compétences", () => demarrerCompetences(monde));
essayer("langues", () => demarrerLangues(monde));
essayer("rythme", () => demarrerRythme(monde, pour));
essayer("services", demarrerServices);
essayer("fraude", () => demarrerFraude(monde));
essayer("salaires", () => demarrerSalaires(monde));
essayer("vigenere", () => demarrerVigenere(monde));
essayer("loups", () => demarrerLoups(monde));

let ville = null;
let films = null;
if (monde) {
  monde.commencer();
  monde.demarrer();
  racine.dataset.pret = "oui";
  // les autres scènes arrivent pendant l'ouverture, dans l'ordre où on les croise
  await essayer("ciel", () => monde.charger("films", lireFilms));
  await essayer("carte bancaire", () => monde.charger("paiements", async () => ({ ...(await json("fraude.json")), encre: dessinerCarte() })));
  await essayer("ville", () => monde.charger("ville", lireVille));
}
essayer("films", async () => { films = await demarrerFilms(monde); });
const requetes = essayer("requetes", () => demarrerRequetes({
  voirCommune(nom) {
    const code = ville?.parNom(nom);
    return code ? () => ville.allerA(code) : null;
  },
}));
essayer("communes", async () => {
  ville = await demarrerVille(monde);
  (await requetes)?.reecrire?.();
});
essayer("palette", () => demarrerPalette({
  communes: () => ville,
  films: () => films,
  actions: {
    copierAdresse, langue: basculerLangue, bref: ouvrirBref,
    lienPour: (nom) => copier(`${location.origin}${location.pathname}?pour=${encodeURIComponent(nom)}`, "lien-perso", { nom }),
  },
}));
if (monde) {
  await essayer("Terre", () => monde.charger("terre", async () => {
    const [bits, pays] = await Promise.all([octets(new URL("../donnees/terre.bin", import.meta.url)), json("pays.json")]);
    return { bits, pays, noms: PAYS.map(([nom]) => nom) };
  }));
  await essayer("prairie", () => monde.charger("pre"));
  await essayer("arbre", () => monde.charger("arbre"));
  await essayer("parcours en 3D", () => monde.charger("parcours", () => ({ etapes: etapes() })));
  await essayer("langues en 3D", () => chargerLangues(monde));
  await essayer("immeuble", () => monde.charger("immeuble", () => ({ enseignes: pour ? [enseigne(pour), enseigne(pour)] : ["Votre entreprise", "Your company"].map(enseigne) })));
  await essayer("aube", () => monde.charger("aube"));
}
racine.dataset.pret = "tout";
