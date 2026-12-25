// L'arbre des compétences : une branche par outil, une fleur par projet où il a servi.
// Ici, seulement sa forme, partagée entre les points, les étiquettes et la souris.

import { OUTILS, PROJETS } from "./contenus.js";
import { hasard, melange } from "./maths.js";

// où finit chaque branche, et l'écart entre ses fleurs
const BOUTS = {
  python: [0.7, 13.5, -0.6, 3.2], ml: [6.5, 12.3, 0.9, 1.5], sql: [9.9, 9.1, -0.9, 1.5], powerbi: [10.9, 5.5, 1.5, 1.35], excel: [6.3, 5.6, 3.6, 0],
  tests: [-6.0, 12.5, 0.4, 2.3], java: [-10.0, 8.9, -0.9, 2.3], flux: [-11.0, 5.0, 1.6, 0], conteneurs: [-6.2, 5.5, 3.8, 0], windev: [-2.3, 8.1, 4.6, 0],
};
const BOUTS_RACINES = [[-10.2, -2.9, 1.6], [-5.6, -5.0, -0.8], [0.4, -5.9, 1.4], [5.9, -4.9, -0.8], [10.2, -2.8, 1.6]];
const CIME = 5.4;            // où le tronc finit de se séparer

export const bezier = ([a, b, c, d], u) => {
  const v = 1 - u;
  return [0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]);
};
/** L'axe du tronc, un peu tordu comme celui d'un olivier. */
export const tronc = (y) => [0.34 * Math.sin(y * 0.62), y, 0.22 * Math.sin(y * 0.8 + 1) - 0.18];
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norme = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };

export const BRANCHES = OUTILS.map((o) => {
  const [x, y, z, ecart] = BOUTS[o.cle];
  const bout = [x, y, z];
  const depart = 2.5 + (y - 5) * 0.32;
  const a = tronc(Math.min(depart, CIME));
  const dehors = norme([x, 0, z]);
  const plat = Math.hypot(x, z);
  // elle part vers le haut, s'éloigne, puis remonte vers la lumière
  const courbe = [a, plus(plus(a, [0, 1, 0], 2.6 + 0.1 * plat), dehors, plat * 0.16), plus(plus(bout, [0, 1, 0], -2.5), dehors, -plat * 0.12), bout];
  return { outil: o, bout, ecart, depart: Math.min(depart, CIME), courbe, plis: [0.55 + 0.05 * plat, y * 1.7 + x, 0.4 + 0.03 * plat, x * 0.9 - y] };
});
/** Le milieu d'une branche, à une fraction u de sa longueur ; elle n'est jamais tout à fait droite. */
export function axe({ courbe, plis: [a, f, b, g] }, u) {
  const p = bezier(courbe, u), k = Math.sin(Math.PI * Math.min(Math.max(u, 0), 1));
  return [p[0] + Math.sin(u * 7 + f) * a * k * 0.5, p[1] + Math.sin(u * 8.5 + g) * a * k * 0.75, p[2] + Math.cos(u * 6 + g) * b * k];
}

export const FLEURS = BRANCHES.flatMap((b, n) => {
  const cles = Object.keys(b.outil.projets);
  return cles.map((cle, k) => {
    const projet = PROJETS.find((p) => p.cle === cle);
    const a = k * 2.399963 + n * 1.3, e = 1 - (2 * k + 1) / cles.length, r = Math.sqrt(1 - e * e);
    const rayon = b.outil.bourgeon ? 0.74 : projet.grand ? 1.14 : 0.86;
    return { branche: n, outil: b.outil, projet, rayon, bourgeon: !!b.outil.bourgeon, place: plus(b.bout, [Math.cos(a) * r, e * 0.8 + 0.1, Math.sin(a) * r * 0.55], b.ecart) };
  });
});
// elles se poussent jusqu'à ce que chacune ait sa place, vue de face
for (let tour = 0; tour < 260; tour++) {
  for (let i = 0; i < FLEURS.length; i++) {
    for (let j = i + 1; j < FLEURS.length; j++) {
      const [a, b] = [FLEURS[i], FLEURS[j]];
      const d = moins(a.place, b.place);
      const loin = Math.hypot(d[0], d[1], d[2] * 0.12) || 0.01, veut = (a.rayon + b.rayon) * 1.02 + 0.10;
      if (loin >= veut) continue;
      const k = ((veut - loin) / loin) * 0.24;
      a.place = plus(a.place, [d[0], d[1], d[2] * 0.12], k);
      b.place = plus(b.place, [d[0], d[1], d[2] * 0.12], -k);
    }
  }
}
FLEURS.forEach((f, i) => {
  f.groupe = i + 1;
  const branche = BRANCHES[f.branche];
  const seule = Object.keys(f.outil.projets).length === 1;
  // le rameau quitte la branche là où elle passe au plus près de la fleur, un peu avant
  let mieux = 1, d = 1e9;
  for (let u = 0.4; u <= 1; u += 0.02) { const e = Math.hypot(...moins(f.place, axe(branche, u))); if (e < d) { d = e; mieux = u; } }
  f.fourche = seule ? 1 : Math.max(0.36, mieux - 0.16 - 0.03 * (i % 3));
  const a = axe(branche, f.fourche);
  const sens = norme(moins(axe(branche, Math.min(f.fourche + 0.04, 1)), axe(branche, f.fourche - 0.04)));
  const l = Math.hypot(...moins(f.place, a));
  f.rameau = [a, plus(a, sens, l * 0.42), plus(f.place, [0, -0.5, 0], l * 0.34), f.place];
});

/** Les racines : une courbe chacune, du pied du tronc jusqu'à son bout. */
export const COURBES_RACINES = BOUTS_RACINES.map((b) => [tronc(0), [b[0] * 0.10, -1.5, b[2] * 0.2], [b[0] * 0.62, b[1] * 0.72, b[2] * 0.8], b]);

/** Les brins : chacun monte d'une racine jusqu'à une fleur. Le tronc n'est que leur faisceau, comme le voulait Léonard de Vinci. */
export function brins(parFleur = 6) {
  const h = hasard(211);
  const tous = FLEURS.flatMap((f) => Array.from({ length: f.projet.grand ? parFleur + 1 : parFleur }, () => {
    const [x, , z] = f.place;
    return { fleur: f, angle: Math.atan2(z, x) + (h() - 0.5) * 2.2, ecart: Math.sqrt(h()) };
  }));
  // de gauche à droite dans le tronc, donc aussi dans les racines
  [...tous].sort((a, b) => b.fleur.place[0] - a.fleur.place[0]).forEach((b, i) => { b.racine = 4 - Math.floor((i / tous.length) * 5); });
  const total = tous.length;
  const enTronc = (y) => tous.reduce((s, b) => s + (BRANCHES[b.fleur.branche].depart >= y - 0.4 ? 1 : 0), 0);
  const enBranche = (n, u) => tous.reduce((s, b) => s + (b.fleur.branche === n && b.fleur.fourche >= u - 0.02 ? 1 : 0), 0);
  const gros = (n) => 0.050 * Math.sqrt(Math.max(n, 1));
  const niveaux = Array.from({ length: 15 }, (_, k) => enTronc((k / 14) * CIME));

  return tous.map((b) => {
    const { fleur } = b, branche = BRANCHES[fleur.branche], racine = COURBES_RACINES[b.racine];
    let pts = [], r = [];
    const evase = 0.9 + h() * 1.9;
    const [m, q] = [h() * 6.28, h() * 6.28];
    for (let k = 0; k < 16; k++) {
      const u = 1 - k / 16, p = bezier(racine, u * (0.6 + 0.4 * b.ecart)), v = u * u;
      pts.push([p[0] + Math.sin(u * 9 + m) * 0.42 * v, p[1] + Math.sin(u * 7 + q) * 0.55 * v, p[2] + Math.cos(u * 8 + m) * 0.5 * v]);
      r.push(gros(total / 5) * (1 - u * 0.5) + evase * Math.pow(u, 2.2));
    }
    const n = Math.max(Math.round(branche.depart * 2.4), 4);
    for (let k = 0; k < n; k++) { const y = (k / n) * branche.depart; pts.push(tronc(y)); r.push(gros(niveaux[Math.min(Math.round((y / CIME) * 14), 14)]) * (1 + 0.75 * Math.exp(-y / 0.7))); }
    for (let k = 0; k < 20; k++) { const u = (k / 20) * fleur.fourche; pts.push(axe(branche, u)); r.push(gros(enBranche(fleur.branche, u))); }
    for (let k = 0; k <= 12; k++) { pts.push(bezier(fleur.rameau, k / 12)); r.push(gros(7) * melange(1, 0.35, k / 12)); }
    for (let passe = 0; passe < 4; passe++) {
      pts = pts.map((p, i) => (i && i < pts.length - 1 ? [0, 1, 2].map((c) => (pts[i - 1][c] + 2 * p[c] + pts[i + 1][c]) / 4) : p));
      r = r.map((v, i) => (i && i < r.length - 1 ? (r[i - 1] + 2 * v + r[i + 1]) / 4 : v));
    }
    // un repère qui suit la courbe sans se tordre, pour écarter le brin de l'axe
    const sens = pts.map((_, i) => norme(moins(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])));
    const pied = 16;
    const cotes = Array(pts.length);
    cotes[pied] = [1, 0, 0];
    const redresser = (v, s) => norme(plus(v, s, -(v[0] * s[0] + v[1] * s[1] + v[2] * s[2])));
    for (let i = pied; i < pts.length; i++) cotes[i] = redresser(cotes[i - 1] ?? cotes[pied], sens[i]);
    for (let i = pied - 1; i >= 0; i--) cotes[i] = redresser(cotes[i + 1], sens[i]);
    let long = 0;
    const ligne = pts.map((p, i) => {
      const [a, s] = [cotes[i], sens[i]];
      const c = [s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]];
      const t = -b.angle + 0.30 * Math.max(p[1], 0);
      const q = plus(plus(p, a, Math.cos(t) * b.ecart * r[i]), c, Math.sin(t) * b.ecart * r[i]);
      if (i) long += Math.hypot(...moins(p, pts[i - 1]));
      return { q, long };
    });
    return { groupe: fleur.groupe, teinte: fleur.projet.teinte, ligne, long };
  });
}
