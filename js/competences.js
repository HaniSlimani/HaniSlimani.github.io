// Mes compétences : on choisit un outil ou un projet, et ses fleurs s'allument dans l'arbre

import { bezier, BRANCHES, COURBES_RACINES, FLEURS } from "./branches.js";
import { OUTILS, PROJETS, RACINES } from "./contenus.js";
import { allerVers } from "./defiler.js";
import { langue, selonLangue, t } from "./textes.js";

const el = (id) => document.getElementById(id);
const creer = (balise, texte, classe) => {
  const e = document.createElement(balise);
  if (texte) e.textContent = texte;
  if (classe) e.className = classe;
  return e;
};
/** La couleur d'un projet, de la lumière de la scène à celle de l'écran. */
const enCouleur = (teinte) => `rgb(${teinte.map((v) => Math.round(255 * Math.pow(v, 1 / 2.2))).join(" ")})`;

export function demarrerCompetences(monde) {
  const i = () => (langue === "en" ? 1 : 0);
  let par = "outil";
  let choix = { outil: OUTILS[0], projet: PROJETS[0] };
  let survol = null;                      // numéro de la fleur sous la souris
  const deChoix = (f) => (par === "outil" ? f.outil === choix.outil : f.projet === choix.projet);

  // ---------- le panneau
  const onglets = [...document.querySelectorAll("[data-par]")];
  const puces = { outil: el("puces-outils"), projet: el("puces-projets") };
  const boutons = { outil: [], projet: [] };
  for (const [quoi, liste] of [["outil", OUTILS], ["projet", PROJETS]]) {
    for (const x of liste) {
      const b = creer("button");
      b.type = "button";
      if (x.teinte) b.style.setProperty("--teinte", enCouleur(x.teinte));
      b.addEventListener("click", () => choisir(quoi, x));
      boutons[quoi].push([b, x]);
      puces[quoi].append(b);
    }
  }
  for (const o of onglets) o.addEventListener("click", () => choisir(o.dataset.par, choix[o.dataset.par]));

  const lien = (p) => {
    const a = creer(p.ancre || p.depot ? "a" : "b", (p.court ?? p.nom)[i()]);
    if (p.ancre) a.href = `#${p.ancre}`;
    else if (p.depot) a.href = `https://github.com/HaniSlimani/${p.depot}`;
    return a;
  };
  function ecrire() {
    for (const o of onglets) o.setAttribute("aria-pressed", String(o.dataset.par === par));
    for (const quoi of ["outil", "projet"]) {
      puces[quoi].hidden = quoi !== par;
      for (const [b, x] of boutons[quoi]) {
        b.textContent = (x.court ?? x.nom)[i()];
        b.setAttribute("aria-pressed", String(x === choix[quoi]));
      }
    }
    const lignes = FLEURS.filter(deChoix).map((f) => {
      const li = creer("li");
      li.style.setProperty("--teinte", enCouleur(f.projet.teinte));
      li.append(par === "outil" ? lien(f.projet) : creer("b", f.outil.nom[i()]), " ", creer("span", f.outil.projets[f.projet.cle][i()]));
      li.addEventListener("pointerenter", () => survoler(FLEURS.indexOf(f), true));
      li.addEventListener("pointerleave", () => survoler(null, true));
      return li;
    });
    el("preuves").replaceChildren(...lignes);
    const apprend = FLEURS.filter((f) => f.outil.apprend && deChoix(f)).map((f) => f.outil.apprend[i()]);
    el("note-arbre").textContent = [...new Set(apprend)].join(" ");
    el("note-arbre").hidden = !apprend.length;
    const p = choix.projet, suite = el("suite-projet");
    suite.hidden = par !== "projet" || !(p.ancre || p.depot);
    if (!suite.hidden) {
      suite.replaceChildren();
      if (p.ancre) { const a = creer("a", t("voir-projet")); a.href = `#${p.ancre}`; suite.append(a); }
      if (p.depot) { const a = creer("a", t("voir-code")); a.href = `https://github.com/HaniSlimani/${p.depot}`; suite.append(a); }
    }
  }
  function choisir(quoi, x) {
    par = quoi;
    choix = { ...choix, [quoi]: x };
    ecrire();
    if (!monde) return;
    nommer();
    relier();
    viser();
  }

  // ---------- dans l'arbre
  const etats = FLEURS.map(() => [1, 1]);
  let fond = 1;
  let fait = false;
  const pres = () => monde.pose() === "arbre-pres";
  function vouloir(f, n) {
    if (n === survol) return [1.15, 1.7];
    if (survol !== null && !pres()) return f.projet === FLEURS[survol].projet ? [1.05, 1.25] : [0.42, 1];
    if (pres()) return deChoix(f) ? [1, 1.12] : [0.12, 1];
    return [1, 1];
  }
  function relier() {
    const liste = [];
    if (pres() && par === "projet") {
      const lesSiennes = FLEURS.filter(deChoix).sort((a, b) => a.place[0] - b.place[0]);
      lesSiennes.slice(1).forEach((b, k) => {
        const a = lesSiennes[k], loin = Math.hypot(...b.place.map((v, c) => v - a.place[c]));
        liste.push({ debut: a.place, milieu: [0, 1, 2].map((c) => (a.place[c] + b.place[c]) / 2 + (c === 1 ? 0.24 * loin : c === 2 ? 2.2 : 0)), fin: b.place, couleur: choix.projet.teinte, eclat: 1, phase: k * 0.3, vitesse: 0.2, epaisseur: 0.05 });
      });
    }
    if (monde.scene() === "arbre") monde.tendre("arbre", liste);
  }
  const viser = () => monde.viserArbre(FLEURS.filter(deChoix));

  // un nom par branche ; de près, un nom par fleur allumée
  let bulle = null;
  function nommer() {
    if (!monde) return;
    const centre = [0, 7.5];
    const branches = BRANCHES.map((b, n) => {
      const siennes = FLEURS.filter((f) => f.branche === n);
      const [dx, dy] = [b.bout[0] - centre[0], b.bout[1] - centre[1]], d = Math.hypot(dx, dy);
      const dessous = b.bout[2] > 3 || (dx < 0 && dy < 0);
      const p = dessous ? [siennes[0].place[0], siennes[0].place[1] - siennes[0].rayon, siennes[0].place[2]]
        : siennes.map((f) => [f, (f.place[0] * dx + f.place[1] * dy) / d + f.rayon]).sort((x, y) => y[1] - x[1])[0][0].place.map((v, c) => v + [dx / d, dy / d, 0][c] * (siennes[0].rayon + 0.25));
      return { p, classe: "outil-nom", poses: ["arbre"], souple: true, cote: dessous ? 3 : Math.abs(dx) < 3 ? 2 : dx < 0 ? 1 : 0, dx: 8, html: `<b>${b.outil.nom[i()]}</b><small>${t(siennes.length > 1 ? "n-projets" : "un-projet", { n: siennes.length })}</small>`, rang: -siennes.length };
    }).sort((a, b) => a.rang - b.rang);
    const allumees = FLEURS.filter(deChoix).map((f) => ({
      p: [f.place[0] + f.rayon * 0.62, f.place[1] + f.rayon * 0.62, f.place[2]], classe: "outil-nom", poses: ["arbre-pres"], souple: true, dx: 10,
      html: `<b>${par === "outil" ? (f.projet.court ?? f.projet.nom)[i()] : f.outil.nom[i()]}</b>`,
    }));
    const racines = COURBES_RACINES.map((c, n) => ({ p: bezier(c, 0.86), classe: "racine", poses: ["arbre"], souple: true, cote: 3, texte: RACINES[n][i()] }));
    const vide = { p: () => (survol === null ? [0, 0, 0] : FLEURS[survol].place.map((v, c) => v + (c === 1 ? FLEURS[survol].rayon : 0))), classe: "bulle", force: 0, toujours: true, souple: true, cote: 2, texte: "" };
    [bulle] = monde.etiqueter("arbre", [vide, ...branches, ...allumees, ...racines]);
    montrerBulle();
  }
  function montrerBulle() {
    if (!bulle) return;
    bulle.force = survol === null ? 0 : 1;
    if (survol === null) return;
    const f = FLEURS[survol];
    bulle.el.style.setProperty("--teinte", enCouleur(f.projet.teinte));
    bulle.el.innerHTML = `<b>${f.projet.nom[i()]}</b><small>${f.outil.nom[i()]}</small><span>${f.outil.projets[f.projet.cle][i()]}</span>`;
    bulle.l = bulle.el.offsetWidth;
    bulle.h = bulle.el.offsetHeight;
  }
  function survoler(n, depuisListe = false) {
    if (n === survol) return;
    survol = n;
    montrerBulle();
    if (bulle && depuisListe) bulle.force = 0; // la liste donne déjà le texte
  }

  selonLangue(() => {
    el("texte-arbre").textContent = t(!monde ? "arbre-texte-photo" : matchMedia("(hover: none)").matches ? "arbre-texte-doigt" : "arbre-texte", { n: PROJETS.length });
    ecrire();
    nommer();
  });
  if (!monde) return;

  monde.quandScene("arbre", () => { relier(); viser(); });
  monde.surPose((pose, scene) => { if (scene === "arbre") relier(); });
  monde.surImage((dt) => {
    if (monde.scene() !== "arbre" || !monde.scenes.arbre) return;
    const k = 1 - Math.exp(-dt * 6);
    let bouge = false;
    const suivre = (v, but) => { if (Math.abs(but - v) < 0.012) return but; bouge = true; return v + (but - v) * k; };
    FLEURS.forEach((f, n) => { const but = vouloir(f, n); etats[n] = etats[n].map((v, c) => suivre(v, but[c])); });
    fond = suivre(fond, pres() ? 0.45 : 1);
    if (!bouge && fait) return;
    fait = !bouge;
    monde.allumer("arbre", (g) => (g && g <= FLEURS.length ? etats[g - 1] : g ? null : [fond, 1]));
  });

  const places = FLEURS.map((f) => f.place);
  const trouver = (souris) => (souris ? monde.viser(souris, places, pres() ? 0.16 : 0.075) : null);
  monde.surSurvol((scene, souris) => {
    if (scene !== "arbre") { if (survol !== null) survoler(null); return; }
    survoler(trouver(souris));
    el("nuit").style.cursor = survol === null ? "" : "pointer";
  });
  monde.surClic((scene, souris) => {
    if (scene !== "arbre") return;
    const n = trouver(souris);
    if (n === null) return;
    choisir("projet", FLEURS[n].projet);
    if (!pres()) allerVers(el("demo-outils").parentElement);
  });
}
