// Mon rythme d'alternance : un immeuble où chaque étage est une semaine et chaque fenêtre un jour

import { dateDe, groupeJour, hauteur, IMMEUBLE, jours, placeJour, prochaine, SEMAINES } from "./calendrier.js";
import { hasard } from "./maths.js";
import { lettres } from "./scenes.js";
import { ENSEIGNES } from "./scenes_parcours.js";
import { langue, selonLangue, t } from "./textes.js";

// les grandes périodes : la semaine où elles commencent, et les jours en entreprise du lundi au vendredi
export const PERIODES = [
  { de: 0, jours: "00011", quand: ["Jusqu'à fin janvier 2027", "Until the end of January 2027"] },
  { de: 4, jours: "00111", quand: ["De février à début juillet 2027", "From February to early July 2027"] },
  { de: 27, jours: "11111", quand: ["L'été 2027", "Summer 2027"] },
  { de: 35, jours: "11000", quand: ["De la rentrée 2027 à début février 2028", "From autumn 2027 to early February 2028"] },
  { de: 57, jours: "11111", quand: ["De février à septembre 2028", "From February to September 2028"] },
];
const LIEUX = { E: "en-entreprise", U: "a-univ", F: "ferie", S: "soutenance" };

/** Le nom posé en haut de l'immeuble, en points. */
export function enseigne(texte) {
  const m = lettres(texte, { corps: 120, graisse: 560, serre: -0.02 });
  const tous = [...m.dedans, ...m.bords], h = hasard(17), points = [];
  for (let k = 0; k < 2600; k++) {
    const q = Math.floor((h() * tous.length) / 2) * 2;
    points.push(tous[q] + h() - m.g, m.b - tous[q + 1] + h());
  }
  return { points, l: m.d - m.g, h: m.b - m.h };
}

export function demarrerRythme(monde, pour) {
  const el = (id) => document.getElementById(id);
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const reglette = el("semaine");
  const premiere = prochaine();
  const total = jours(premiere);
  const fin = SEMAINES.length - 1;
  let choisie = premiere;
  let survol = null;                       // [semaine, jour] sous la souris
  reglette.min = premiere;
  reglette.max = fin;
  reglette.value = premiere;

  const ecrire = (date, options) => new Intl.DateTimeFormat(langue === "en" ? "en-GB" : "fr-FR", { timeZone: "UTC", ...options }).format(date).replace(/^1 /, langue === "en" ? "1 " : "1er ");
  const chez = () => (pour ? t("chez-nom", { nom: pour }) : t("chez-vous"));

  // ---------- les étages s'allument un par un, en comptant les jours
  let attente = 0;
  let front = calme.matches || !monde ? fin + 1 : premiere;
  let compte = null;
  function compter() {
    const n = front > fin || !attente ? total : jours(premiere, Math.min(Math.floor(front), SEMAINES.length));
    if (n === compte) return;
    compte = n;
    el("compte-rythme").textContent = n;
  }
  function eclairer() {
    const pres = monde.pose() === "rythme-pres";
    const visee = survol && groupeJour(...survol);
    monde.allumer("immeuble", (g) => {
      if (g === ENSEIGNES[langue === "en" ? 0 : 1]) return [0, 1, 1, 1];
      if (!g || g > SEMAINES.length * 5) return null;
      const n = Math.floor((g - 1) / 5);
      const avance = front - n;
      // les semaines déjà passées restent éteintes
      const r = n < premiere ? 0 : avance >= 2.5 || front > fin ? 1 : avance <= 0 ? 0.24 : 0.24 + 1.3 * Math.min(avance, 1);
      return [r, g === visee ? 2.6 : pres && n === choisie ? 1.55 : 1, 1, 1];
    });
  }

  // ---------- la semaine choisie
  const cases = Array.from({ length: 5 }, () => {
    const li = document.createElement("li");
    li.append(document.createElement("span"), document.createElement("b"), document.createElement("small"));
    el("jours-semaine").append(li);
    return li;
  });
  const barres = SEMAINES.slice(premiere).map((s) => {
    const i = document.createElement("i");
    i.style.setProperty("--n", s.split("E").length - 1);
    el("barrette").append(i);
    return i;
  });
  const boutons = PERIODES.map((p, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.hidden = (PERIODES[k + 1]?.de ?? SEMAINES.length) <= premiere;
    b.addEventListener("click", () => { reglette.value = Math.max(p.de, premiere); changer(); });
    el("periodes").append(b);
    return b;
  });

  function cadre() {
    const { large: a, profond: p, etage } = IMMEUBLE;
    const [bas, haut] = [hauteur(choisie) - etage * 0.42, hauteur(choisie) + etage * 0.42];
    const e = 0.05;
    const trait = (debut, fin2) => ({ debut, milieu: debut.map((v, i) => (v + fin2[i]) / 2), fin: fin2, couleur: [1, 0.95, 0.86], eclat: 0.9, phase: 9, vitesse: 0, epaisseur: 0.03 });
    return [bas, haut].flatMap((y) => [trait([-a - e, y, p + e], [a + e, y, p + e]), trait([-a - e, y, p + e], [-a - e, y, -p - e])])
      .concat([-a - e, a + e].map((x) => trait([x, bas, p + e], [x, haut, p + e])));
  }

  function changer() {
    choisie = Number(reglette.value);
    const semaine = SEMAINES[choisie];
    el("valeur-semaine").textContent = ecrire(dateDe(choisie), { day: "numeric", month: "long", year: "numeric" });
    [...semaine].forEach((quoi, k) => {
      const [jour, numero, ou] = cases[k].children;
      cases[k].className = quoi;
      jour.textContent = ecrire(dateDe(choisie, k), { weekday: "short" }).replace(".", "");
      numero.textContent = dateDe(choisie, k).getUTCDate();
      ou.textContent = t(`case-${quoi}`);
    });
    barres.forEach((b, k) => b.classList.toggle("ici", k + premiere === choisie));
    const la = [...semaine].map((q, k) => (q === "E" ? ecrire(dateDe(choisie, k), { weekday: "long" }) : null)).filter(Boolean);
    const liste = new Intl.ListFormat(langue === "en" ? "en-GB" : "fr-FR").format(la);
    const reste = jours(choisie);
    el("conclusion-rythme").textContent = `${la.length === 5 ? t("semaine-entiere", { chez: chez() }) : t("semaine-jours", { chez: chez(), liste })} ${t("reste-jours", { n: reste })}`;
    boutons.forEach((b, k) => b.setAttribute("aria-pressed", String(choisie >= PERIODES[k].de && choisie < (PERIODES[k + 1]?.de ?? SEMAINES.length))));
    if (!monde) return;
    monde.allerEtage(choisie);
    if (monde.scene() === "immeuble") { monde.tendre("immeuble", monde.pose() === "rythme-pres" ? cadre() : []); eclairer(); }
  }
  reglette.addEventListener("input", changer);

  // ---------- les noms des mois, à côté des étages, et le jour sous la souris
  function nommer() {
    if (!monde) return;
    const { large, profond, etage } = IMMEUBLE;
    const liste = [];
    for (let n = premiere; n <= fin; n++) {
      const d = dateDe(n, 4);
      if (n !== premiere && d.getUTCMonth() === dateDe(n - 1, 4).getUTCMonth()) continue;
      const janvier = d.getUTCMonth() === 0 || n === premiere;
      liste.push({ p: [large, hauteur(n) - etage * 0.1, profond], dx: 14, classe: `mois${janvier ? " an" : ""}`, texte: ecrire(d, janvier ? { month: "long", year: "numeric" } : { month: "long" }), prime: janvier ? 0 : 1 });
    }
    const sousLaSouris = { p: () => (survol ? placeJour(...survol) : [0, 0, 0]), force: 0, classe: "commune jour", dx: 20, dy: -30, toujours: true, souple: true, texte: "" };
    pointer(monde.etiqueter("immeuble", [sousLaSouris, ...liste.sort((a, b) => a.prime - b.prime)])[0]);
  }
  let etiquette = null;
  function pointer(e = etiquette) {
    etiquette = e;
    if (!e) return;
    e.force = survol ? 1 : 0;
    if (!survol) return;
    const quoi = SEMAINES[survol[0]][survol[1]];
    e.el.innerHTML = `<b>${ecrire(dateDe(...survol), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</b><small>${t(LIEUX[quoi])}</small>`;
    e.l = e.el.offsetWidth;
    e.h = e.el.offsetHeight;
  }

  selonLangue(() => {
    el("suite-rythme").textContent = t("titre-rythme", { chez: chez() });
    boutons.forEach((b, k) => {
      const p = PERIODES[k], n = p.jours.split("1").length - 1;
      b.innerHTML = `<span class="vitres" aria-hidden="true">${[...p.jours].map((j) => `<i class="${j === "1" ? "E" : "U"}"></i>`).join("")}</span><span>${p.quand[langue === "en" ? 1 : 0]}</span><small>${t("jours-semaine", { n })}</small>`;
    });
    compte = null;
    compter();
    changer();
    nommer();
  });
  if (!monde) return;

  monde.quandScene("immeuble", () => { eclairer(); changer(); });
  monde.surPose((pose, scene) => { if (scene === "immeuble") changer(); });
  monde.surImage((dt) => {
    if (front > fin || monde.scene() !== "immeuble" || !monde.scenes.immeuble) return;
    // une seconde pour que l'immeuble se forme, puis cinq pour monter jusqu'en haut
    attente += dt;
    if (attente < 0.7) { compter(); return; }
    front += (dt * (SEMAINES.length - premiere)) / 5;
    compter();
    eclairer();
  });

  const places = SEMAINES.flatMap((_, n) => (n < premiere ? [null, null, null, null, null] : [0, 1, 2, 3, 4].map((k) => placeJour(n, k))));
  const trouver = (souris) => {
    const i = souris && monde.viser(souris, places, monde.pose() === "rythme-pres" ? 0.13 : 0.03);
    return i === null || i === undefined ? null : [Math.floor(i / 5), i % 5];
  };
  monde.surSurvol((scene, souris) => {
    const vu = scene === "immeuble" ? trouver(souris) : null;
    if (String(vu) === String(survol)) return;
    survol = vu;
    if (scene === "immeuble") eclairer();
    pointer();
    document.getElementById("nuit").style.cursor = survol ? "pointer" : "";
  });
  monde.surClic((scene, souris) => {
    if (scene !== "immeuble") return;
    const vu = trouver(souris);
    if (!vu) return;
    survol = vu;
    pointer();
    reglette.value = vu[0];
    changer();
  });
}
