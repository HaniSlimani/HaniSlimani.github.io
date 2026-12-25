// Rémunération : quelle augmentation donne le même pouvoir d'achat dans un autre pays ?
// Même formule que src/international.py du projet revue-remuneration

import { surTerre, TERRE } from "./scenes.js";
import { langue, pourcent, selonLangue, t } from "./textes.js";

// inflation 2027, prévisions du FMI (octobre 2026), fichier pays.csv du projet
const PAYS = [
  { nom: ["France", "France"], lieu: ["en France", "in France"], inflation: 0.022, place: [2.5, 46.6], ecart: [14, 26] },
  { nom: ["Royaume-Uni", "United Kingdom"], lieu: ["au Royaume-Uni", "in the United Kingdom"], inflation: 0.028, place: [-2, 53.5], ecart: [-150, -26] },
  { nom: ["États-Unis", "United States"], lieu: ["aux États-Unis", "in the United States"], inflation: 0.028, place: [-98, 39] },
  { nom: ["Singapour", "Singapore"], lieu: ["à Singapour", "in Singapore"], inflation: 0.022, place: [103.8, 1.35] },
  { nom: ["Japon", "Japan"], lieu: ["au Japon", "in Japan"], inflation: 0.026, place: [138, 36.5] },
];

export const reelle = (hausse, inflation) => (1 + hausse) / (1 + inflation) - 1;
export const equivalente = (hausse, depart, arrivee) => (1 + reelle(hausse, depart)) * (1 + arrivee) - 1;

export function demarrerSalaires(monde) {
  const el = (id) => document.getElementById(id);
  const choix = el("pays");
  const reglette = el("hausse");
  const barres = el("barres-paie");
  let depart = 0;
  let auto = 1; // sans action du visiteur, le globe visite les pays l'un après l'autre
  let touche = false;

  const boutons = PAYS.map((_, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.addEventListener("click", () => {
      depart = k;
      touche = true;
      calculer();
    });
    choix.append(b);
    return b;
  });
  const lignes = PAYS.map((_, k) => {
    const div = document.createElement("div");
    div.innerHTML = '<b></b><div class="piste"><i class="inflation"></i><i class="reel"></i></div><strong></strong>';
    div.addEventListener("pointerenter", () => { touche = true; monde?.versPays(...vue(k)); });
    barres.append(div);
    return div;
  });
  const legende = document.createElement("p");
  legende.className = "note";
  barres.append(legende);

  const vue = (k) => [PAYS[k].place[0] + (k === 0 ? 6 : 0), PAYS[k].place[1] * 0.62 + 4];

  // les arcs : du pays de départ vers les quatre autres
  function arcs() {
    const [a, b] = PAYS[depart].place;
    const p = surTerre(a, b);
    return PAYS.filter((_, k) => k !== depart).map((q, k) => {
      const r = surTerre(...q.place);
      const m = [0, 1, 2].map((i) => p[i] + r[i]);
      const n = Math.hypot(...m) || 1;
      const loin = Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) / TERRE.rayon;
      const haut = TERRE.rayon * (1 + 0.62 * loin) + 0.6;
      return { debut: p, milieu: m.map((v) => (v / n) * haut), fin: r, couleur: [1, 0.76, 0.40], eclat: 1.1, phase: k * 0.27, vitesse: 0.22, epaisseur: 0.055 };
    });
  }

  function calculer() {
    const i = langue === "en" ? 1 : 0;
    const hausse = Number(reglette.value) / 100;
    const d = PAYS[depart];
    const reel = reelle(hausse, d.inflation);
    el("valeur-hausse").textContent = pourcent(hausse);
    // l'échelle s'arrête à 9 % : la plus grande équivalence possible est 8,6 %
    const enLargeur = (v) => `${Math.max((v / 0.09) * 100, 0)}%`;
    PAYS.forEach((p, k) => {
      const total = equivalente(hausse, d.inflation, p.inflation);
      const [nom, piste, montant] = lignes[k].children;
      nom.textContent = p.nom[i];
      const [inflation, gain] = piste.children;
      const mange = Math.max(Math.min(total, p.inflation), 0);
      inflation.style.width = enLargeur(mange);
      gain.style.width = enLargeur(reel >= 0 ? total - mange : p.inflation - mange);
      gain.classList.toggle("perte", reel < 0);
      montant.textContent = pourcent(total);
      lignes[k].classList.toggle("depart", k === depart);
      boutons[k].textContent = p.nom[i];
      boutons[k].setAttribute("aria-pressed", String(k === depart));
    });
    el("conclusion-paie").textContent = t(reel >= 0 ? "paie-meme" : "paie-perte", {
      hausse: pourcent(hausse), lieu: d.lieu[i], reel: pourcent(Math.abs(reel)),
    });
    legende.textContent = t("paie-legende");
    if (!monde) return;
    monde.versPays(...vue(depart));
    // le pays de départ d'abord : les autres se rangent autour de lui
    monde.etiqueter("terre", PAYS.map((p, k) => ({
      p: surTerre(...p.place, TERRE.rayon * 1.01), classe: `pays${k === depart ? " ici" : ""}`, dx: p.ecart?.[0] ?? 14, dy: p.ecart?.[1] ?? 0, toujours: k === depart, souple: true,
      html: `<b>${pourcent(equivalente(hausse, d.inflation, p.inflation))}</b>${p.nom[i]}`,
    })).sort((a, b) => b.toujours - a.toujours));
    monde.tendre("terre", arcs(), { globe: true });
    tendu = true;
  }
  let tendu = false;

  reglette.addEventListener("input", () => { touche = true; calculer(); });
  selonLangue(calculer);
  if (!monde) return;
  monde.quandScene("terre", calculer);
  // le tour du monde, tant que personne n'a touché aux réglages
  let attente = 0;
  monde.surImage((dt) => {
    if (monde.scene() !== "terre" || touche) return;
    attente += dt;
    if (attente < 4.2) return;
    attente = 0;
    monde.versPays(...vue(auto));
    auto = (auto + 1) % PAYS.length;
  });
}
