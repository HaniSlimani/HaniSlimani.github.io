// © 2026 Hani Slimani. Tous droits réservés.

// Les scènes de la fin : ce que je sais faire, mes langues, mon calendrier.

import { cloche, hasard, melange } from "./maths.js";
import { axe, BRANCHES, brins, FLEURS } from "./branches.js";
import { dateDe, groupeJour, hauteur, IMMEUBLE, SEMAINES } from "./calendrier.js";
import { battre, etoiles, feuille, mer, spirale } from "./scenes.js";
import { N, AIGRETTE, ASCENSEUR, CHEMIN, CORDE, ETOILE, FENETRE, FIXE, GRAINE, RAMEAU, VOIE } from "./moteur.js";

const OR = [1, 0.62, 0.24], BLEU = [0.16, 0.38, 1], LUNE = [0.62, 0.78, 1];

// ---------------------------------------------------------------- Compétences : un arbre, ses branches et ses fleurs

export function sceneArbre() {
  const f = feuille();
  const h = hasard(171);
  let i = 0;
  // les brins, de la racine à la fleur : cuivre dessous, argent dans le tronc, puis la couleur du projet
  const tous = brins();
  const longueur = tous.reduce((s, b) => s + b.long, 0);
  const nb = Math.round(N * 0.27);
  for (const { ligne, long, groupe, teinte } of tous) {
    const n = Math.round((nb * long) / longueur);
    let k = 0;
    for (let j = 0; j < n; j++) {
      const l = ((j + h()) / n) * long;
      while (k < ligne.length - 2 && ligne[k + 1].long < l) k++;
      const [a, b] = [ligne[k], ligne[k + 1]];
      const u = Math.min(Math.max((l - a.long) / (b.long - a.long || 1), 0), 1);
      const [x, y, z] = [0, 1, 2].map((c) => melange(a.q[c], b.q[c], u) + cloche(h) * 0.007);
      const haut = Math.min(Math.max((y - 3) / 7, 0), 1), bas = Math.min(Math.max(-y / 3, 0), 1);
      const c = [0, 1, 2].map((m) => melange(melange([0.66, 0.80, 1][m], [1, 0.52, 0.22][m], bas), teinte[m], haut * 0.55));
      f.mettre(i++, x, y, z, l, c, (0.30 + 0.40 * h() * h()) * (1 - 0.45 * bas), RAMEAU, groupe);
    }
  }
  // de petites branches, qui se divisent, et leurs feuilles
  const pointer = (n, a, m, b, taille, force) => {
    for (let k = 0; k < n; k++) {
      const v = Math.pow(h(), 0.85);
      f.mettre(i++, ...[0, 1, 2].map((c) => (1 - v) * (1 - v) * a[c] + 2 * v * (1 - v) * m[c] + v * v * b[c]), taille, [0.60, 0.78, 1], force * (1 - 0.5 * v), AIGRETTE);
    }
  };
  const rameau = (a, sens, l, niveau) => {
    const n = Math.hypot(...sens) || 1;
    const b = [0, 1, 2].map((c) => a[c] + (sens[c] / n) * l + (c === 1 ? 0.16 * l : 0)), m = [0, 1, 2].map((c) => a[c] + (sens[c] / n) * l * 0.55);
    pointer(Math.round(22 * l + 7), a, m, b, 0.026, niveau ? 0.20 : 0.28);
    const feuilles = niveau ? 9 : 4;
    for (let k = 0; k < feuilles; k++) f.mettre(i++, b[0] + cloche(h) * 0.10, b[1] + cloche(h) * 0.10, b[2] + cloche(h) * 0.10, 0.034 + 0.02 * h(), h() < 0.5 ? [0.45, 0.95, 0.86] : [0.75, 0.92, 1], 0.26 + 0.3 * h(), AIGRETTE);
    if (niveau < 2) for (let k = 0; k < 3; k++) {
      const u = 0.4 + 0.6 * h(), depart = [0, 1, 2].map((c) => (1 - u) * (1 - u) * a[c] + 2 * u * (1 - u) * m[c] + u * u * b[c]);
      rameau(depart, [0, 1, 2].map((c) => sens[c] / n + cloche(h) * 0.75 + (c === 1 ? 0.25 : 0)), l * (0.42 + 0.24 * h()), niveau + 1);
    }
  };
  for (const b of BRANCHES) {
    const long = Math.hypot(...b.bout.map((v, c) => v - b.courbe[0][c]));
    for (let r = 0; r < 3 + long * 0.32; r++) {
      const u = 0.30 + 0.66 * h(), [p, q] = [axe(b, u - 0.05), axe(b, u + 0.05)];
      rameau(axe(b, u), [0, 1, 2].map((c) => (q[c] - p[c]) * 0.55 + cloche(h) * 0.62 + (c === 1 ? 0.35 : 0)), 0.8 + 1.5 * h(), 0);
    }
  }
  // les fleurs : des aigrettes de pissenlit ; celles des outils que j'apprends encore sont à demi fermées
  for (const { place, rayon, bourgeon, projet: { teinte, grand }, groupe, branche } of FLEURS) {
    const dirs = spirale(bourgeon ? 200 : grand ? 240 : 150);
    const vers = place.map((v, c) => v - axe(BRANCHES[branche], 0.8)[c]);
    const nv = Math.hypot(...vers) || 1;
    const clair = teinte.map((v) => melange(v, 1, 0.10));
    for (let [a, b, c] of dirs) {
      // les filaments d'un bourgeon se serrent autour de la tige
      if (bourgeon) [a, b, c] = [a, b, c].map((v, m) => v * 0.44 + (vers[m] / nv) * 0.9 + (m === 1 ? 0.25 : 0));
      const l = rayon * (0.84 + 0.18 * h());
      const pied = bourgeon ? place.map((v, m) => v - (vers[m] / nv) * rayon * 0.6) : place;
      for (let k = 0; k < 4; k++) { const u = 0.10 + 0.82 * h(); f.mettre(i++, pied[0] + a * l * u, pied[1] + b * l * u, pied[2] + c * l * u, 0.026, teinte, 0.16 + 0.18 * u, AIGRETTE, groupe); }
      for (let k = 0; k < 3; k++) f.mettre(i++, pied[0] + a * l + cloche(h) * 0.03, pied[1] + b * l + cloche(h) * 0.03, pied[2] + c * l + cloche(h) * 0.03, k ? 0.034 : 0.058, clair, k ? 0.55 : 1, AIGRETTE, groupe);
    }
    for (let k = 0; k < 36; k++) f.mettre(i++, place[0] + cloche(h) * 0.07, place[1] + cloche(h) * 0.07, place[2] + cloche(h) * 0.07, 0.05, teinte.map((v) => melange(v, 1, 0.5)), 0.7, AIGRETTE, groupe);
    // la lueur autour
    for (const [t, force] of [[2.4, 0.045], [1.7, 0.05], [1.7, 0.05], [0.7, 0.16]]) f.mettre(i++, ...place, rayon * t, teinte, force, AIGRETTE, groupe);
  }
  // une brume de feuilles donne son volume à la couronne
  for (const fin = i + 12000; i < fin; ) {
    const b = BRANCHES[Math.floor(h() * BRANCHES.length)], [x, y, z] = axe(b, 0.42 + 0.62 * h()), e = 0.75 + 0.3 * h();
    const vif = Math.pow(h(), 5);
    f.mettre(i++, x + cloche(h) * e, y + 0.35 + cloche(h) * e * 0.8, z + cloche(h) * e, 0.022 + 0.04 * vif, h() < 0.6 ? [0.26, 0.78, 0.80] : [0.50, 0.72, 1], 0.09 + 0.20 * h() + 0.6 * vif, AIGRETTE);
  }
  // le vent emporte quelques graines
  for (let k = 0; k < 1300; k++) {
    const { place, rayon, projet: { teinte }, groupe } = FLEURS[Math.floor(h() * FLEURS.length)];
    f.mettre(i++, place[0] + rayon * 0.7 * cloche(h) * 0.5, place[1] + rayon * cloche(h) * 0.4, place[2] + rayon * cloche(h) * 0.4, 0.05, teinte.map((v) => melange(v, 1, 0.4)), 0.9, GRAINE, groupe);
  }
  // l'herbe autour du pied, et la ligne du sol
  for (let k = 0; k < 9000; k++) {
    const r = Math.pow(h(), 0.62) * 17, a = h() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7;
    const brin = Math.pow(h(), 2.2) * 0.42 * Math.exp(-r / 14);
    f.mettre(i++, x + Math.sin(x * 3 + z) * brin * 0.3, brin - 0.02, z, 0.030, [melange(0.16, 0.7, Math.exp(-r / 3)), 0.80, melange(0.62, 0.7, Math.exp(-r / 3))], (0.10 + 0.60 * h() * h()) * Math.exp(-r / 7), VOIE);
  }
  if (i > N) throw new Error(`l'arbre a ${i - N} points de trop`);
  etoiles(f, h, i, N - i, { bas: 6, force: 0.5, finesse: 0.75 });
  return battre(f, 172);
}

// ---------------------------------------------------------------- Langues : un mot, et la voix qui le dit

export const PAROLE = { large: 15.5, haut: 5.2, y: 6 };

export function sceneParole({ dedans, bords, boite: [g, d, haut, bas], teinte }) {
  const f = feuille();
  const h = hasard(191);
  const e = Math.min(PAROLE.large / (d - g), PAROLE.haut / (bas - haut));
  const tirer = (liste) => { const k = Math.floor((h() * liste.length) / 2) * 2; return [(liste[k] + h() - (g + d) / 2) * e, PAROLE.y + ((haut + bas) / 2 - liste[k + 1] + h()) * e]; };
  const clair = teinte.map((v) => melange(v, 1, 0.62));
  let i = 0;
  for (const fin = Math.round(N * 0.52); i < fin; i++) {
    const bord = h() < 0.46, [x, y] = tirer(bord ? bords : dedans), m = Math.pow(h(), 6);
    f.mettre(i, x, y, bord ? (h() < 0.5 ? 0.34 : -0.34) + cloche(h) * 0.02 : (h() - 0.5) * 0.7, 0.026 + 0.05 * m, bord ? clair : teinte, (bord ? 0.40 : 0.20) + 0.5 * m, FIXE);
  }
  // un peu de poussière s'en détache
  for (const fin = i + 2600; i < fin; i++) { const [x, y] = tirer(bords); f.mettre(i, x, y, cloche(h) * 0.5, 0.036, clair, 0.55, GRAINE); }
  // la voix, en dessous : neuf cordes
  for (let c = 0; c < 9; c++) {
    for (let k = 0; k < 2100; k++) f.mettre(i++, (k / 2099 - 0.5) * 92, PAROLE.y - 4.7 + (c - 4) * 0.045, (c - 4) * 0.3, 0.032 + 0.014 * (c === 4), teinte.map((v) => melange(v, 1, c === 4 ? 0.5 : 0.1)), c === 4 ? 0.75 : 0.30, CORDE, 1);
  }
  etoiles(f, h, i, N - i, { bas: -12, force: 0.42, finesse: 0.75 });
  return battre(f, 192);
}

// ---------------------------------------------------------------- Rythme : un étage par semaine, une fenêtre par jour

const LUMIERES = { E: [OR, 0.62], U: [BLEU, 0.40], F: [LUNE, 0.035], S: [[0.55, 0.42, 1], 0.42] };
export const VUE_IMMEUBLE = [-15, 6.5, 62]; // l'œil de la vue d'ensemble : les reflets sont calculés pour lui
export const ENSEIGNES = [1000, 1001]; // le groupe de points de chaque enseigne, en français puis en anglais

export function sceneImmeuble({ enseignes = [] }) {
  const f = feuille();
  const h = hasard(151);
  const { large, profond, travee, etage, pied } = IMMEUBLE;
  const toit = pied + SEMAINES.length * etage;
  let i = 0;

  /** Une fenêtre : quatre rangées d'ampoules, le plafond plus clair que le sol, et parfois quelqu'un devant. */
  const fenetre = (place, demi, colonnes, y, [teinte, force], groupe) => {
    const qui = h() < 0.3 ? Math.floor(h() * (colonnes - 3)) : -9;
    for (let c = 0; c < colonnes; c++) {
      if (c === colonnes >> 1) continue; // le montant
      for (let r = 0; r < 4; r++) {
        const [x, z] = place(((c + 0.5) / colonnes) * 2 - 1);
        const ombre = r < 3 && c >= qui && c < qui + 2 ? 0.25 : 1;
        f.mettre(i++, x * 1 + 0, y + (r - 1.5) * 0.058, z, 0.040, teinte, force * [0.42, 0.55, 0.74, 1][r] * ombre * (0.82 + 0.3 * h()), FENETRE, groupe);
      }
    }
  };
  SEMAINES.forEach((semaine, n) => {
    const y = hauteur(n);
    [...semaine].forEach((jour, k) => fenetre((u) => [(k - 2) * travee + u * 0.585, profond], 0.585, 21, y, LUMIERES[jour], groupeJour(n, k)));
    // les bureaux d'angle font le tour : lundi à gauche, vendredi à droite
    for (const cote of [-1, 1]) {
      const k = cote < 0 ? 0 : 4;
      for (const b of [-1, 1]) fenetre((u) => [cote * large, (b * profond) / 2 + u * 1.16], 1.16, 13, y, LUMIERES[semaine[k]], groupeJour(n, k));
    }
    // la dalle ; plus claire quand un mois commence
    const debut = n === 0 || dateDe(n, 4).getUTCMonth() !== dateDe(n - 1, 4).getUTCMonth();
    for (let k = 0; k < (debut ? 96 : 20); k++) f.mettre(i++, (h() * 2 - 1) * large, y - etage / 2, profond + 0.02, 0.026, LUNE, debut ? 0.30 : 0.07, VOIE);
  });

  // les arêtes, le hall, l'enseigne et sa flèche
  for (let k = 0; k < 3200; k++) f.mettre(i++, (k & 1 ? 1 : -1) * large, h() * (toit + 1.7), (k & 2 ? 1 : -1) * profond, 0.026, LUNE, 0.17, VOIE);
  // le hall : de hautes vitres
  for (const [face, demi, pans] of [[0, large, 10], [-1, profond, 8], [1, profond, 8]]) {
    for (let pan = 0; pan < pans; pan++) for (let c = 0; c < 9; c++) for (let r = 0; r < 12; r++) {
      const u = (((pan + 0.12 + (0.76 * (c + 0.5)) / 9) / pans) * 2 - 1) * demi;
      f.mettre(i++, face ? face * large : u, 0.05 + r * 0.062, face ? u : profond, 0.040, [1, 0.80, 0.52], (0.16 + 0.34 * (1 - r / 12)) * (0.8 + 0.3 * h()), VOIE);
    }
  }
  for (let k = 0; k < 900; k++) { const u = h() * 2 - 1; f.mettre(i++, k & 1 ? u * large : (u < 0 ? -1 : 1) * large, k % 4 < 2 ? toit + 0.02 : toit + 1.7, k & 1 ? profond : (h() * 2 - 1) * profond, 0.03, LUNE, 0.34, VOIE); }
  for (let k = 0; k < 420; k++) f.mettre(i++, 0, toit + 1.7 + h() * 3.4, 0, 0.03, LUNE, 0.34, VOIE);
  for (let k = 0; k < 6; k++) f.mettre(i++, 0, toit + 5.15, 0, 0.34, [1, 0.10, 0.05], 0.8, ETOILE);
  enseignes.forEach(({ points, l, h: haut }, n) => {
    const e = Math.min((large * 1.86) / l, 0.92 / haut);
    for (let k = 0; k < points.length; k += 2) f.mettre(i++, (points[k] - l / 2) * e, toit + 0.86 + (points[k + 1] - haut / 2) * e, profond + 0.05, 0.034, [1, 0.94, 0.82], 0.62, FENETRE, ENSEIGNES[n]);
  });
  // les cabines d'ascenseur, sur le flanc
  for (let n = 1; n <= 5; n++) for (let k = 0; k < 46; k++) f.mettre(i++, large + 0.10, pied + h() * 0.24, -2.1 + n * 0.62 + h() * 0.2, 0.042, [1, 1, 1], 0.7, ASCENSEUR, n);

  // autour, la ville : des immeubles plus bas, allumés au hasard
  const batiments = [], blocs = [[0, 0, large - 0.03, profond - 0.03, 0, toit + 1.7]];
  for (let essai = 0; batiments.length < 118 && essai < 6000; essai++) {
    const z = -6 - Math.pow(h(), 0.85) * 74, x = (h() * 2 - 1) * (24 + -z * 0.95);
    const l = 0.9 + 1.3 * h() * h() + h() * 0.5, p = 0.9 + h() * 1.1;
    if (Math.abs(x) < 5.6 && z > -13) continue;
    if (batiments.some((b) => Math.abs(b.x - x) < b.l + l + 0.5 && Math.abs(b.z - z) < b.p + p + 0.5)) continue;
    const centre = Math.exp(-((x / 24) ** 2)) * Math.exp(-(((z + 30) / 28) ** 2));
    batiments.push({ x, z, l, p, haut: 2 + h() * 3.4 + centre * (3 + 11 * h() * h()) });
  }
  const allumees = [];
  for (const b of batiments) {
    const taux = 0.16 + 0.42 * h(), froid = h() < 0.26, cote = b.x > 0 ? -1 : 1;
    // certains se resserrent en montant
    const etages = b.haut > 6 && h() < 0.6 ? [[1, 0, 0.68], [0.68, 0.68, 0.9], [0.4, 0.9, 1]] : [[1, 0, 1]];
    for (const [k, de, a] of etages) {
      const [l, p] = [b.l * k, b.p * k];
      blocs.push([b.x, b.z, l - 0.03, p - 0.03, b.haut * de, b.haut * a]);
      for (let y = b.haut * de + 0.3; y < b.haut * a - 0.1; y += 0.4) {
        const entier = h() < 0.07 ? 1 : 0;
        for (let u = -l + 0.2; u < l; u += 0.34) if (h() < taux + entier) allumees.push([b.x + u, y, b.z + p, froid]);
        for (let u = -p + 0.2; u < p; u += 0.34) if (h() < taux * 0.8) allumees.push([b.x + cote * l, y, b.z + u, froid]);
      }
    }
    if (b.haut > 7.5) {
      for (let k = 0; k < 40; k++) f.mettre(i++, b.x, b.haut + h() * 1.3, b.z, 0.05, LUNE, 0.2, VOIE);
      for (let k = 0; k < 4; k++) f.mettre(i++, b.x, b.haut + 1.35, b.z, 0.30, [1, 0.10, 0.05], 0.6, ETOILE);
    }
  }
  const garder = Math.min(1, (N * 0.24) / allumees.length);
  for (const [x, y, z, froid] of allumees) {
    if (h() > garder) continue;
    f.mettre(i++, x, y, z, 0.135, froid ? [0.70, 0.85, 1] : h() < 0.8 ? [1, 0.60, 0.26] : [1, 0.86, 0.64], (0.10 + 0.42 * h() * h()) / (1 + Math.max(-z - 8, 0) * 0.014), VOIE);
  }

  // tout se reflète dans le fleuve : le point de l'eau où l'œil verrait chaque lumière
  const [ox, oy, oz] = VUE_IMMEUBLE;
  const reflet = (x, y, z, teinte, force, groupe = 0) => {
    const k = y / (y + oy);
    f.mettre(i++, x + (ox - x) * k + cloche(h) * 0.10, 0, z + (oz - z) * k + cloche(h) * 0.5, 0.05, teinte, force, CHEMIN, groupe);
  };
  for (let k = 0; k < 11000; k++) {
    const n = Math.floor(Math.pow(h(), 1.35) * SEMAINES.length), jour = Math.floor(h() * 5);
    const [teinte, force] = LUMIERES[SEMAINES[n][jour]];
    reflet((jour - 2) * travee + (h() - 0.5) * 1.17, hauteur(n), profond, teinte, Math.min(force * 1.5, 1), groupeJour(n, jour));
  }
  for (let k = 0; k < 7000; k++) {
    const [x, y, z, froid] = allumees[Math.floor(h() * allumees.length)];
    if (z > -34) reflet(x, y, z, froid ? [0.70, 0.85, 1] : [1, 0.60, 0.26], 0.30);
  }
  const eau = Math.round(N * 0.05);
  mer(f, h, i, eau, { z0: oz + 2, pres: 6, loin: 100, large: 6, force: 0.34 });
  i += eau;
  // les étoiles se perdent dans la lumière de la ville
  for (; i < N; i++) {
    const a = (h() - 0.5) * 2.8, e = 0.03 + 1.2 * Math.pow(h(), 0.9);
    f.mettre(i, Math.sin(a) * Math.cos(e) * 95, Math.sin(e) * 95, -Math.cos(a) * Math.cos(e) * 95, 0.08 + 0.20 * Math.pow(h(), 6), h() < 0.7 ? [0.70, 0.82, 1] : [1, 0.90, 0.76], (0.10 + 0.5 * h() * h()) * Math.min(e / 0.5, 1) ** 2, ETOILE);
  }
  return { ...battre(f, 152), blocs: new Float32Array(blocs.flat()) };
}
