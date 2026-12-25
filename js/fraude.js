// Fraude : un faisceau analyse la carte, et chaque fraude trouvée en sort, en rouge, l'une après l'autre.
// La réglette déplace le seuil d'alerte. Son échelle est un logit, sinon tout s'écraserait contre 0 % et 100 %.

import { CARTE } from "./carte_bancaire.js";
import { json } from "./donnees.js";
import { borne } from "./maths.js";
import { enHauteur } from "./scenes.js";
import { nombre, pourcent, selonLangue, t } from "./textes.js";

const BORD = CARTE.l / 2 + 0.4;
const VITESSE = 2.3;       // largeur de carte parcourue par seconde, dans l'unité de la scène
const enNote = (l) => 1 / (1 + Math.exp(-l));
const ressort = (x) => { const u = borne(x) - 1; return 1 + 2.9 * u * u * u + 1.9 * u * u; }; // dépasse un peu, puis revient

function ecrireNote(p) {
  if (p < 0.01) return pourcent(p, 1);
  const decimales = p > 0.9999 ? 4 : p > 0.999 ? 3 : p > 0.99 ? 2 : p > 0.9 ? 1 : 0;
  return pourcent(p, decimales);
}

export async function demarrerFraude(monde) {
  const { fraudes, normaux } = await json("fraude.json");
  const el = (id) => document.getElementById(id);
  const reglette = el("seuil");
  const min = Number(reglette.min);
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const suspecte = (note) => note >= Number(reglette.value) && note > min;

  const ecrit = {};
  function compter(attrapees, ratees, fausses) {
    for (const [id, n] of Object.entries({ attrapees, ratees, fausses })) if (ecrit[id] !== n) el(id).textContent = nombre((ecrit[id] = n));
  }
  function bouger() {
    const v = Number(reglette.value);
    const note = ecrireNote(enNote(v));
    el("valeur-seuil").textContent = note;
    reglette.setAttribute("aria-valuetext", note);
    monde?.seuil(Math.max(enHauteur(v), 0.02));
    if (!enScene) {
      const n = fraudes.filter(suspecte).length;
      compter(n, fraudes.length - n, normaux.filter((x) => x >= v).length);
    }
  }

  // ---------- l'analyse
  let enScene = false;
  let lieux = null, autres = null;
  let x = 99, vu = 99;       // où est le faisceau, et jusqu'où la carte est déjà analysée
  let marche = false;
  let attente = 0;
  const etats = fraudes.map(() => ({ vue: 0, depuis: 9, sortie: 0 }));
  const lancer = (toutReprendre) => {
    x = -BORD - 0.4;
    marche = true;
    if (toutReprendre) vu = x;
  };

  // la note s'affiche un instant à côté de chaque fraude trouvée
  let bulles = [], compte = null, suivante = 0, silence = 0;
  function annoncer(n) {
    if (silence > 0 || !bulles.length) return;
    silence = 0.13;
    const b = bulles[suivante = (suivante + 1) % bulles.length];
    b.el.textContent = ecrireNote(enNote(fraudes[n]));
    b.p = [lieux[n][0], lieux[n][1], lieux[n][2]];
    b.cote = 0;
    b.reste = 1.15;
    b.force = 1;
  }
  function preparer() {
    if (!monde) return;
    const liste = monde.etiqueter("paiements", [
      { p: () => [marche ? Math.min(x, BORD - 3.4) : BORD - 3.4, CARTE.y + CARTE.h / 2 + 0.5, 0], classe: "compte", texte: " ", dx: 0, toujours: true, poses: ["paiements"] },
      ...Array.from({ length: 9 }, () => ({ p: [0, 0, 0], classe: "alerte", texte: "99,99 %", dx: 9, force: 0, reste: 0, souple: true })),
    ]);
    [compte, ...bulles] = liste;
    ecrit.compte = null;
  }

  monde?.surImage((dt, a, b, passage) => {
    const ici = (a === "paiements" && passage < 0.35) || (b === "paiements" && passage > 0.8);
    const s = monde.scenes.paiements;
    if (!s) return;
    if (a !== "paiements" && b !== "paiements") { enScene = false; return; }
    lieux ??= monde.infos.paiements.lieux;
    autres ??= monde.infos.paiements.autres;
    if (ici && !enScene) {
      enScene = true;
      if (calme) { vu = 99; marche = false; attente = 1e9; } else lancer(true);
    } else if (!enScene) { vu = -99; x = 99; }
    if (marche) {
      x += dt * VITESSE;
      vu = Math.max(vu, x);
      if (x > BORD + 0.4) { marche = false; attente = 5; vu = 99; }
    } else if (enScene && (attente -= dt) < 0) lancer(monde.pose() === "paiements");
    monde.balayer(marche ? x : 99, vu);
    silence -= dt;

    let trouvees = 0, ratees = 0;
    etats.forEach((e, n) => {
      const place = lieux[n][0];
      const vue = place > vu ? 0 : suspecte(fraudes[n]) ? 1 : 2;
      if (vue !== e.vue) {
        e.vue = vue;
        e.depuis = 0;
        if (vue === 1) annoncer(n);
      } else if (marche && vue === 1 && place <= x && place > x - dt * VITESSE && e.depuis > 0.6) e.depuis = 0.42; // le faisceau repasse : l'onde repart
      e.depuis += dt;
      e.sortie = vue === 1 ? ressort(e.depuis / 0.42) : e.sortie * Math.exp(-dt * 11);
      if (vue === 1) trouvees++;
      if (vue === 2) ratees++;
      const g = n * 4;
      s.valeurs[g] = borne(e.sortie * 63.75, 0, 255);
      s.valeurs[g + 1] = vue === 1 ? borne(e.depuis / 0.95) * 63.75 : 64;
      s.valeurs[g + 2] = vue === 2 && e.sortie > 0.08 ? 64 : vue * 64;
    });
    s.change = true;
    if (enScene) compter(trouvees, ratees, autres.reduce((n, [place, note]) => n + (place <= vu && note >= Number(reglette.value) ? 1 : 0), 0));
    for (const b of bulles) if (b.reste > 0 && (b.reste -= dt) <= 0) b.force = 0;
    if (compte && ecrit.compte !== trouvees) {
      ecrit.compte = trouvees;
      compte.el.textContent = t(trouvees < 2 ? "fraude-trouvee" : "fraudes-trouvees", { n: nombre(trouvees) });
    }
  });

  // sur un appareil lent on dessine moins de points : la phrase le dit
  let part = 1;
  const direNombre = () => { el("texte-fraude").innerHTML = t(part < 0.7 ? "fraude-texte-n" : "fraude-texte"); };
  monde?.surNombre((p) => { part = p; direNombre(); });
  selonLangue(direNombre);
  selonLangue(preparer);

  reglette.addEventListener("input", bouger);
  el("relancer").addEventListener("click", () => { if (enScene) lancer(true); });
  el("relancer").hidden = !monde || calme;
  selonLangue(bouger);
}
