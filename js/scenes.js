// © 2026 Hani Slimani. Tous droits réservés.

// Chaque scène dit où va chaque point, avec quelle couleur et quel comportement.

import { cloche, hasard, melange } from "./maths.js";
import { CARTE, NUMERO, PAS, guilloche } from "./carte_bancaire.js";
import { chercheur, dedans } from "./communes.js";
import { TOUR } from "./reperes.js";
import { N, FIXE, MER, REFLET, ETOILE, FILM, CARTE as POINT_CARTE, FRAUDE, TRAINEE, ANNEAU, SIGNE, FAISCEAU, VILLE, GLOBE, PRE, SOLEIL, CHEMIN, VOIE, TRAFIC, FLEUVE, PHARE } from "./moteur.js";

export function feuille() {
  const pos = new Float32Array(N * 4);
  const col = new Uint8Array(N * 4);
  const grp = new Uint16Array(N);
  return {
    pos, col, grp,
    // couleurs en racine carrée : on garde le détail dans les sombres
    mettre(i, x, y, z, taille, [r, g, b], force, genre, groupe = 0) {
      pos[i * 4] = x; pos[i * 4 + 1] = y; pos[i * 4 + 2] = z; pos[i * 4 + 3] = taille;
      col[i * 4] = 255 * Math.sqrt(Math.min(r * force, 1));
      col[i * 4 + 1] = 255 * Math.sqrt(Math.min(g * force, 1));
      col[i * 4 + 2] = 255 * Math.sqrt(Math.min(b * force, 1));
      col[i * 4 + 3] = genre;
      grp[i] = groupe;
    },
  };
}

/** Mélange l'ordre des points : si on en dessine moins, chaque partie de la scène maigrit pareil. */
export function battre(s, graine = 3, utiles = N) {
  const h = hasard(graine);
  const ordre = new Uint32Array(N).map((_, i) => i);
  for (let i = utiles - 1; i > 0; i--) {
    const j = Math.floor(h() * (i + 1));
    const t = ordre[i]; ordre[i] = ordre[j]; ordre[j] = t;
  }
  const pos = new Float32Array(N * 4), col = new Uint8Array(N * 4), grp = new Uint16Array(N);
  for (let i = 0; i < N; i++) {
    const o = ordre[i];
    pos.set(s.pos.subarray(o * 4, o * 4 + 4), i * 4);
    col.set(s.col.subarray(o * 4, o * 4 + 4), i * 4);
    grp[i] = s.grp[o];
  }
  return { pos, col, grp };
}

/** Un texte sur une toile, lettre après lettre pour régler l'espace entre elles. */
export function composer(texte, { corps = 300, graisse = 400, serre = -0.045, bord = 12 } = {}) {
  const essai = document.createElement("canvas").getContext("2d");
  const police = `${graisse} ${corps}px "Hanken Grotesk"`;
  essai.font = police;
  const places = [...texte].map((_, i, l) => essai.measureText(l.slice(0, i).join("")).width + i * serre * corps);
  const large = essai.measureText(texte).width + (texte.length - 1) * serre * corps;
  const c = document.createElement("canvas");
  c.width = Math.ceil(large) + bord * 2;
  c.height = Math.ceil(corps * 1.12) + bord * 2;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#fff";
  x.font = police;
  [...texte].forEach((l, i) => x.fillText(l, bord + places[i], bord + corps * 0.86));
  return c;
}

/** Un mot donné en contours, sur une toile. */
export function dessinerTrace({ trace, boite: [x0, y0, x1, y1] }, haut = 300) {
  const e = haut / (y1 - y0), bord = 12;
  const c = document.createElement("canvas");
  c.width = Math.ceil((x1 - x0) * e) + bord * 2;
  c.height = haut + bord * 2;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.setTransform(e, 0, 0, e, bord - x0 * e, bord - y0 * e);
  x.fillStyle = "#fff";
  x.fill(new Path2D(trace));
  return c;
}

/** Les places d'un texte : l'intérieur des lettres, leurs bords, et la boîte qui les contient. */
export const lettres = (texte, options) => places(composer(texte, options));
export function places(c) {
  const { data, width, height } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
  const plein = (i, j) => i >= 0 && j >= 0 && i < width && j < height && data[(j * width + i) * 4 + 3] > 120;
  const dedans = [], bords = [];
  let [g, d, h, b] = [width, 0, height, 0];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      if (!plein(i, j)) continue;
      if (i < g) g = i; if (i > d) d = i; if (j < h) h = j; if (j > b) b = j;
      if (plein(i - 2, j) && plein(i + 2, j) && plein(i, j - 2) && plein(i, j + 2)) dedans.push(i, j);
      else bords.push(i, j);
    }
  }
  return { dedans, bords, g, d, h, b };
}

const AMBRE = [1, 0.58, 0.22], BLANC = [1, 0.97, 0.9], LUNE = [0.45, 0.66, 1];

/** Une mer vue de près : plus serrée au loin, comme l'œil la voit. */
export function mer(f, h, debut, nombre, { pres = 7, loin = 125, z0 = 19, large = 3, force = 0.75, teinte = LUNE, genre = MER } = {}) {
  for (let i = debut; i < debut + nombre; i++) {
    const d = pres * Math.pow(loin / pres, h());
    const x = (h() * 2 - 1) * (d * 0.95 + large);
    // tout près, l'eau redevient noire
    const pied = Math.min(d / (pres * 3.4), 1) ** 2;
    f.mettre(i, x, 0, z0 - d, 0.022 + 0.00115 * d, teinte, force * pied * (0.5 + 0.5 * h()), genre);
  }
}

export function etoiles(f, h, debut, nombre, { bas = 1, rayon = 95, force = 1, finesse = 1 } = {}) {
  const teintes = [[0.62, 0.76, 1], [0.85, 0.92, 1], [1, 0.95, 0.86], [1, 0.8, 0.56]];
  for (let i = debut; i < debut + nombre; i++) {
    const a = (h() - 0.5) * 2.6;
    const e = Math.pow(h(), 1.5) * 1.15 + bas / rayon;
    const m = Math.pow(h(), 6);
    f.mettre(i, Math.sin(a) * Math.cos(e) * rayon, Math.sin(e) * rayon, -Math.cos(a) * Math.cos(e) * rayon,
      (0.10 + 0.34 * m) * finesse, teintes[Math.floor(h() * 4)], force * (0.22 + 0.78 * h()), ETOILE);
  }
}

export const TITRE = { base: 0.45, graisse: 330 };

/** La mer, la nuit, et le reflet du nom. Les lettres elles-mêmes sont une image nette : voir le moteur. */
export function sceneNom(texte, { gauche, echelle, allume = true }) {
  const f = feuille();
  const h = hasard(11);
  const t = lettres(texte, { graisse: TITRE.graisse });
  const e = echelle;
  const { base } = TITRE;
  let i = 0;
  const tirer = (liste) => { const k = Math.floor(h() * (liste.length / 2)) * 2; return [gauche + (liste[k] + h() - t.g) * e, (t.b - liste[k + 1] + h()) * e]; };
  for (const fin = Math.round(N * 0.2); i < fin; i++) {
    const [x, y] = tirer(h() < 0.3 ? t.bords : t.dedans);
    f.mettre(i, x, -(base + y) * 0.94, 0.3, 0.036, h() < 0.5 ? [1, 0.84, 0.66] : [0.88, 0.93, 1], allume ? 0.42 + 0.5 * h() * h() : 0, REFLET);
  }
  // les lumières d'une côte, très loin
  for (const fin = i + 2200; i < fin; i++) {
    const g = Math.floor(h() * 9);
    f.mettre(i, (g - 4) * 17 + cloche(h) * 7, 0.15 + Math.abs(cloche(h)) * 0.32, -104 + h() * 6, 0.10 + 0.08 * h(), h() < 0.75 ? AMBRE : BLANC, 0.18 + 0.5 * h() * h(), ETOILE);
  }
  // la lueur de l'horizon se couche sur l'eau
  for (const fin = i + Math.round(N * 0.08); i < fin; i++) {
    const d = 9 * Math.pow(115 / 9, h()), a = 0.35 + cloche(h) * 0.09;
    f.mettre(i, Math.sin(a) * d, 0, 27 - Math.cos(a) * d, 0.022 + 0.0011 * d, [1, 0.56, 0.24], 0.5 + 0.4 * h(), CHEMIN);
  }
  const nb = Math.round(N * 0.58);
  mer(f, h, i, nb, { z0: 28, pres: 5, loin: 134, large: 4, force: 0.62 });
  i += nb;
  etoiles(f, h, i, 7000, { force: 0.62, finesse: 0.62 });
  i += 7000;
  // le reste attend dans l'eau, éteint : il servira aux scènes suivantes
  mer(f, h, i, N - i, { z0: 28, pres: 8, loin: 134, force: 0 });
  return battre(f, 5);
}

/** Un mot en lumière froide, sans mer : la clé retrouvée du chiffre de Vigenère. */
export function sceneMot(mot, { largeur = 15, base = 1.2 } = {}) {
  const f = feuille();
  const h = hasard(131);
  const t = lettres(mot || " ", { graisse: 620, serre: 0.01 });
  const e = Math.min(largeur / Math.max(t.d - t.g, 1), 4.6 / Math.max(t.b - t.h, 1));
  const tirer = (liste) => { const k = Math.floor(h() * (liste.length / 2)) * 2; return [(liste[k] + h() - (t.g + t.d) / 2) * e, (t.b - liste[k + 1] + h()) * e]; };
  let i = 0;
  for (const fin = Math.round(N * 0.5); i < fin && t.dedans.length; i++) {
    const bord = h() < 0.45;
    const [x, y] = tirer(bord ? t.bords : t.dedans);
    const m = Math.pow(h(), 5);
    f.mettre(i, x, base + y, bord ? (h() - 0.5) * 0.6 : 0.3 - Math.pow(h(), 3) * 0.6, 0.026 + 0.05 * m, bord ? [0.62, 1, 0.86] : [0.16, 0.86, 0.62], (bord ? 0.5 : 0.18) + 0.45 * m, FIXE);
  }
  // autour, les lettres du message en vrac
  for (const fin = i + Math.round(N * 0.3); i < fin; i++) {
    const colonne = Math.floor(h() * 90);
    f.mettre(i, (colonne / 89 - 0.5) * 62, h() * 26 - 6, -16 - (colonne % 7) * 3.2, 0.05 + 0.05 * h(), [0.10, 0.62, 0.46], 0.05 + 0.32 * Math.pow(h(), 4), ETOILE);
  }
  etoiles(f, h, i, N - i, { force: 0.5 });
  return { ...battre(f, 132), taille: [(t.d - t.g) * e, (t.b - t.h) * e] };
}

/** Directions régulières sur une sphère (spirale de Fibonacci). */
export function spirale(m) {
  const d = [];
  for (let k = 0; k < m; k++) {
    const y = 1 - (2 * k + 1) / m, r = Math.sqrt(1 - y * y), a = k * 2.399963;
    d.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  return d;
}

// ---------------------------------------------------------------- ZHFlix : un ciel de films

export const CIEL = { centre: [0, 15, -6], rayon: 12.5 };
// une couleur par région du ciel
export const TEINTES = [
  [1, 0.80, 0.30],   // dessins animés
  [0.36, 1, 0.72],   // magie et dragons
  [1, 0.36, 0.14],   // super-héros
  [0.38, 0.66, 1],   // espace
  [0.60, 0.46, 1],   // futurs sombres
  [0.78, 0.84, 0.92], // guerre
  [0.22, 0.86, 1],   // espions
  [1, 0.58, 0.18],   // police et gangsters
  [0.90, 0.92, 0.60], // enquêtes
  [0.95, 0.12, 0.08], // horreur
  [1, 0.72, 0.56],   // histoires d'amour
];
export const PETALES = 96;

export const placeFilm = (f) => [CIEL.centre[0] + f.x * CIEL.rayon * 1.25, CIEL.centre[1] + f.y * CIEL.rayon * 0.8, CIEL.centre[2] + f.z * CIEL.rayon];

/** Chaque film est une étoile de 96 points : la longueur de chaque branche est un des 384 nombres du film. */
export function sceneFilms(films, vecteurs) {
  const f = feuille();
  const h = hasard(31);
  const dirs = spirale(PETALES);
  let i = 0;
  films.forEach((film, n) => {
    const [x, y, z] = placeFilm(film);
    const r = 0.13 + 0.26 * film.r;
    const v = vecteurs.subarray(n * 384, (n + 1) * 384);
    let max = 0;
    for (let k = 0; k < 384; k++) max = Math.max(max, Math.abs(v[k]));
    const teinte = TEINTES[film.region];
    for (let k = 0; k < PETALES; k++, i++) {
      const force = v[k * 4] / max;
      const long = r * (0.16 + 1.5 * Math.abs(force));
      const [a, b, c] = dirs[k];
      const coeur = 1 - Math.min(Math.abs(force) * 1.6, 1);
      f.mettre(i, x + a * long, y + b * long, z + c * long, 0.03 + 0.035 * film.r,
        [melange(teinte[0], 1, coeur * 0.45), melange(teinte[1], 1, coeur * 0.45), melange(teinte[2], 1, coeur * 0.45)],
        0.22 + 0.2 * film.r, FILM, n);
    }
  });
  const teintes = [[0.62, 0.76, 1], [1, 0.93, 0.82], [0.8, 0.88, 1]];
  for (; i < N; i++) {
    const [a, b, c] = [cloche(h), cloche(h) * 0.7, cloche(h)];
    const n = Math.hypot(a, b, c) || 1, r = 32 + h() * 60;
    f.mettre(i, (a / n) * r, 14 + (b / n) * r, (c / n) * r - 6, 0.05 + 0.16 * Math.pow(h(), 5), teintes[i % 3], 0.15 + 0.5 * h(), ETOILE);
  }
  return battre(f, 32);
}

// ---------------------------------------------------------------- Fraude : une carte faite de paiements

export const NOTE_MIN = -6.907;
export const enHauteur = (note) => (note - NOTE_MIN) * 0.2;

/** Un point de la carte par paiement ; une fraude trouvée en sort, plus ou moins loin selon la note du modèle. */
export function sceneCarte({ fraudes, normaux, paiements, encre }) {
  const f = feuille();
  const h = hasard(47);
  const { l, h: haut, y: milieu, coin, nx, ny } = CARTE;
  // les cases de la carte, coins arrondis
  const cases = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = -l / 2 + (i + 0.5) * PAS, y = haut / 2 - (j + 0.5) * PAS;
      const a = Math.max(Math.abs(x) - (l / 2 - coin), 0), b = Math.max(Math.abs(y) - (haut / 2 - coin), 0);
      if (Math.hypot(a, b) <= coin) cases.push([i, j, x, y, Math.min(l / 2 - Math.abs(x), haut / 2 - Math.abs(y))]);
    }
  }
  // autant de cases que de paiements : on retire le surplus sur le bord du bas
  const surplus = cases.length - paiements;
  const retirees = new Set(Array.from({ length: Math.max(surplus, 0) }, (_, k) => cases.length - 1 - Math.round(k * (nx * 0.9 / Math.max(surplus, 1)))));
  const gardees = cases.filter((_, k) => !retirees.has(k)).slice(0, paiements);

  // qui est où : les fraudes bien réparties, le reste au hasard
  const lieux = [];
  const prises = new Set();
  for (let n = 0; n < fraudes.length; n++) {
    let k, essais = 0;
    do {
      k = Math.floor(h() * gardees.length);
      essais++;
    } while (essais < 400 && (gardees[k][4] < 0.4 || lieux.some(([x, y]) => Math.hypot(x - gardees[k][2], y - milieu - gardees[k][3]) < 1.12 - essais * 0.0018)));
    prises.add(k);
    lieux.push([gardees[k][2], milieu + gardees[k][3], enHauteur(fraudes[n])]);
  }
  const notes = new Map(), autres = [];
  for (const note of normaux) {
    let k;
    do k = Math.floor(h() * gardees.length); while (prises.has(k) || notes.has(k));
    notes.set(k, note);
    autres.push([gardees[k][2], note]);
  }

  let i = 0;
  const numero = new Map();
  NUMERO.forEach(({ x, y, l: a, h: b }, n) => { for (let u = 0; u < a; u++) for (let v = 0; v < b; v++) numero.set((y + v) * nx + x + u, [n + 1, (u + 0.5) / a, (v + 0.5) / b]); });
  gardees.forEach(([c, d, x, y, bord], k) => {
    const note = notes.has(k) ? Math.max(enHauteur(notes.get(k)), 0.011) : 0;
    const signe = numero.get(d * nx + c);
    if (signe) {
      f.mettre(i, x, milieu + y, note, 0.036, [1, 1, 1], 1, POINT_CARTE, signe[0]);
      f.col[i * 4] = 255 * signe[1];
      f.col[i * 4 + 1] = 255 * signe[2];
      i++;
      return;
    }
    const texte = encre[(d * nx + c) * 2] / 255, puce = encre[(d * nx + c) * 2 + 1] / 255;
    const trait = guilloche(c, d);
    const penche = 0.5 + x / l * 0.7 - y / haut * 0.35;
    let teinte = [melange(0.012, 0.050, penche), melange(0.055, 0.050, penche), melange(0.17, 0.20, penche)];
    teinte = teinte.map((v, n) => v * (0.36 + 3.1 * trait) + (bord < PAS * 2.2 ? [0.20, 0.32, 0.55][n] : 0));
    teinte = teinte.map((v, n) => melange(melange(v, 1, texte), [0.95, 0.60, 0.20][n] * (0.42 + 0.3 * h()), puce));
    f.mettre(i++, x, milieu + y, note, texte > 0.4 ? 0.046 : 0.036, teinte, 1, POINT_CARTE);
  });
  // la tranche
  for (let k = 0; k < 3600; k++, i++) {
    const u = ((k >> 1) / 1800) * 2 * (l + haut);
    const [x, y] = u < l ? [u - l / 2, haut / 2] : u < l + haut ? [l / 2, u - l - haut / 2] : u < 2 * l + haut ? [u - l - haut - l / 2, -haut / 2] : [-l / 2, u - 2 * l - haut - haut / 2];
    const a = Math.max(Math.abs(x) - (l / 2 - coin), 0), b = Math.max(Math.abs(y) - (haut / 2 - coin), 0);
    const r = Math.hypot(a, b) || 1;
    const px = a && b ? Math.sign(x) * (l / 2 - coin + (a / r) * coin) : x, py = a && b ? Math.sign(y) * (haut / 2 - coin + (b / r) * coin) : y;
    f.mettre(i, px, milieu + py, k & 1 ? -0.12 : 0, 0.03, [0.45, 0.62, 0.95], k & 1 ? 0.28 : 0.6, VOIE);
  }

  // chaque fraude : un cœur, un fil jusqu'à la carte, un cercle fixe et une onde
  lieux.forEach(([x, y, z], n) => {
    for (const [taille, force] of [[0.62, 0.10], [0.62, 0.10], [0.36, 0.36], [0.36, 0.36], [0.22, 0.85], [0.17, 1]]) f.mettre(i++, x, y, z, taille, [1, 1, 1], force, FRAUDE, n);
    for (let k = 0; k < 44; k++) f.mettre(i++, x + cloche(h) * 0.006, y + cloche(h) * 0.006, h() * z, 0.030, [1, 1, 1], 1, TRAINEE, n);
    for (let k = 0; k < 64; k++) f.mettre(i++, x, y, (k / 64) * 12.566, 0.034, [k < 32 ? 1 : 0, 0, 0], 1, ANNEAU, n);
  });
  // le faisceau
  for (let k = 0; k < 1100; k++) f.mettre(i++, 0, milieu + (k / 1099 - 0.5) * haut * 1.17, 0.05, 0.05, [0.50, 0.82, 1], 0.9, FAISCEAU);
  for (let k = 0; k < 3000; k++) f.mettre(i++, 0, milieu + (h() - 0.5) * haut * 1.17, 0.1 + Math.pow(h(), 1.6) * 3.2, 0.03 + 0.02 * h(), [0.34, 0.70, 1], 0.26, FAISCEAU);

  // autour, des paquets de seize chiffres par groupes de quatre
  for (let v = 0; v < 150; v++) {
    const z = -5 - Math.pow(h(), 0.75) * 50;
    const y = milieu + (h() - 0.5) * (25 - z * 0.72);
    const corps = 0.40 + 0.16 * h() - z * 0.004;
    const vitesse = Math.round((0.8 + 3.4 * h()) * 100);
    const force = 0.014 + 0.17 * Math.pow(h(), 3.2);
    let x = -60 + h() * 12;
    for (let k = 0; k < 96 && x < 60; k++) {
      f.mettre(i++, x, y, z, corps, [0.42, 0.66, 1], force, SIGNE, vitesse);
      x += corps * (k % 16 === 15 ? 5 + 12 * h() : k % 4 === 3 ? 1.35 : 0.66);
    }
  }
  const utiles = i;
  for (; i < N; i++) f.mettre(i, (h() - 0.5) * 60, 6 + h() * 14, -20 - h() * 40, 0.02, [0, 0, 0], 0, ETOILE);
  return { ...battre(f, 48, utiles), lieux, autres, utiles };
}

// ---------------------------------------------------------------- immo-idf : les lumières de la ville

// du sodium des banlieues au blanc des beaux quartiers
const RAMPE = [[1600, 0.95, 0.27, 0.05], [2700, 1, 0.36, 0.08], [4000, 1, 0.47, 0.14], [6000, 1, 0.58, 0.23], [8000, 1, 0.68, 0.34], [9600, 1, 0.81, 0.56], [12000, 1, 0.97, 0.94]];
export function couleurPrix(prix) {
  const n = Math.max(RAMPE.findIndex((r) => prix < r[0]), 1) || 1;
  const fin = prix >= RAMPE.at(-1)[0] ? RAMPE.length - 1 : n;
  const [a, b] = [RAMPE[fin - 1], RAMPE[fin]];
  const k = Math.min(Math.max((prix - a[0]) / (b[0] - a[0]), 0), 1);
  return [1, 2, 3].map((i) => melange(a[i], b[i], k));
}

/** L'Île-de-France vue d'avion, la nuit : un point pour deux ventes, posé dans une rue de sa commune. */
export function sceneVille(communes, { traits, grande, paris, axes, seine }) {
  const f = feuille();
  const h = hasard(59);
  // les rues de chaque commune
  const ou = chercheur(communes);
  const rues = new Map(communes.map((c) => [c.id, { liste: [], cumul: [], total: 0 }]));
  const lire = (k) => {
    const [x1, z1, x2, z2] = traits.subarray(k * 4, k * 4 + 4);
    const l = Math.hypot(x2 - x1, z2 - z1) || 1e-6;
    return { x1, z1, dx: (x2 - x1) / l, dz: (z2 - z1) / l, l };
  };
  for (let k = 0; k < paris + axes; k++) {
    const { x1, z1, dx, dz, l } = lire(k);
    const c = ou(x1 + (dx * l) / 2, z1 + (dz * l) / 2);
    if (!c) continue;
    const r = rues.get(c.id);
    r.total += l * (k < paris ? (grande[k] ? 2.1 : 1) : 1);
    r.liste.push(k);
    r.cumul.push(r.total);
  }
  const tirer = ({ liste, cumul, total }) => {
    const v = h() * total;
    let a = 0, b = cumul.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (cumul[m] < v) a = m + 1; else b = m; }
    return liste[a];
  };

  const total = communes.reduce((s, c) => s + c.ventes, 0);
  const nb = Math.min(Math.round(total / 2), Math.round(N * 0.86));
  let i = 0, reste = 0;
  for (const c of communes) {
    reste += (c.ventes / total) * nb;
    const n = Math.floor(reste);
    reste -= n;
    const prix = c.prix || 1600;
    const teinte = couleurPrix(prix);
    const r = rues.get(c.id);
    const arrondissement = c.code.startsWith("75");
    const biais = h() * 3.14;
    for (let k = 0; k < n && i < N; k++) {
      let x, z, vive = false;
      if (arrondissement) {
        // dans une vraie rue, d'un côté ou de l'autre
        const s = tirer(r), t = lire(s), u = h() * t.l;
        vive = grande[s] === 1;
        const cote = (h() < 0.5 ? -1 : 1) * (vive ? 0.017 : 0.007) * (0.8 + 0.4 * h());
        x = t.x1 + t.dx * u - t.dz * cote;
        z = t.z1 + t.dz * u + t.dx * cote;
      } else {
        for (let essai = 0; essai < 7; essai++) {
          let dx = Math.cos(biais), dz = Math.sin(biais), ox = c.centre[0], oz = c.centre[1], u = cloche(h) * c.rayon * 0.42, v = cloche(h) * c.rayon * 0.42;
          if (r.liste.length) {
            const t = lire(tirer(r));
            [dx, dz, ox, oz, u, v] = [t.dx, t.dz, t.x1, t.z1, h() * t.l, 0];
            if (h() < 0.42) { v = (h() < 0.5 ? -1 : 1) * 0.012; vive = true; } else v = cloche(h) * 0.42;
          }
          // autour des axes, des rues à angle droit
          if (!vive || !r.liste.length) { if (h() < 0.5) v = Math.round(v / 0.085) * 0.085 + cloche(h) * 0.004; else u = Math.round(u / 0.105) * 0.105 + cloche(h) * 0.004; }
          x = ox + dx * u - dz * v;
          z = oz + dz * u + dx * v;
          if (c.polygones.some((p) => dedans(p, x, z))) break;
        }
      }
      const vif = Math.pow(h(), 5);
      f.mettre(i++, x, 0.004 + 0.02 * h() * h(), z, (vive ? 0.027 : 0.019) + 0.045 * vif, teinte, (vive ? 0.42 : 0.19) + 0.55 * vif, VILLE, c.id + 1);
    }
  }
  const posees = i;

  // les voitures : blanches quand elles viennent vers nous, rouges quand elles s'éloignent
  const routes = [], poids = [];
  let somme = 0;
  for (let k = 0; k < paris + axes; k++) {
    if (!grande[k]) continue;
    const { x1, z1, l } = lire(k);
    const loin = Math.hypot(x1, z1);
    if (loin > 34) continue;
    somme += l * (k < paris ? 1 : 1.5) / (1 + Math.pow(loin / 13, 2));
    routes.push(k);
    poids.push(somme);
  }
  for (const fin = i + 11500; i < fin; i++) {
    const { x1, z1, dx, dz, l } = lire(tirer({ liste: routes, cumul: poids, total: somme }));
    const sens = h() < 0.5 ? 1 : -1, cote = 0.008;
    const [px, pz] = [-dz * sens * cote, dx * sens * cote];
    const [a, b] = sens > 0 ? [0, l] : [l, 0];
    f.mettre(i, x1 + dx * a + px, z1 + dz * a + pz, x1 + dx * b + px, z1 + dz * b + pz, dz * sens > 0 ? [1, 0.94, 0.84] : [1, 0.10, 0.04], dz * sens > 0 ? 0.62 : 0.5, TRAFIC, (ou(x1 + (dx * l) / 2, z1 + (dz * l) / 2)?.id ?? -1) + 1);
  }
  // la Seine
  const eau = [], cumul = [];
  let long = 0;
  for (let k = paris + axes; k < paris + axes + seine; k++) {
    const t = lire(k);
    long += t.l / (1 + Math.hypot(t.x1, t.z1) * 0.06);
    eau.push(k);
    cumul.push(long);
  }
  for (const fin = i + 4600; i < fin; i++) {
    const t = lire(tirer({ liste: eau, cumul, total: long })), u = h() * t.l, v = cloche(h) * 0.030;
    f.mettre(i, t.x1 + t.dx * u - t.dz * v, 0.002, t.z1 + t.dz * u + t.dx * v, 0.022, [0.26, 0.50, 0.95], 0.34, FLEUVE);
  }
  // la tour Eiffel et son phare
  const profil = (v) => TOUR.large * 0.5 * (0.93 * Math.pow(1 - v, 2.3) + 0.045 * (1 - v) + 0.012);
  for (let k = 0; k < 1500; k++) {
    let v = Math.pow(h(), 1.25), a = profil(v), x, z;
    const etage = [0.175, 0.36, 0.84][Math.floor(h() * 3)];
    if (k % 5 === 0) { v = etage; a = profil(v) * 1.06; }
    const cote = Math.floor(h() * 4), s = k % 5 === 0 || v > 0.36 ? h() * 2 - 1 : (h() < 0.5 ? -1 : 1) * (1 - h() * 0.34 * (1 - v));
    [x, z] = [[s, 1], [s, -1], [1, s], [-1, s]][cote];
    f.mettre(i++, TOUR.x + x * a, v * TOUR.haut, TOUR.z + z * a, 0.018, [1, 0.66, 0.28], 0.5 + 0.5 * h(), VOIE);
  }
  for (let k = 0; k < 520; k++) f.mettre(i++, Math.pow(h(), 1.2) * 9, cloche(h), k & 1 ? 3.1416 : 0, 0.05, [0.80, 0.88, 1], 0.34, PHARE);
  etoiles(f, h, i, N - i, { bas: 4, force: 0.5, finesse: 0.7 });
  return { ...battre(f, 60), posees };
}

// ---------------------------------------------------------------- Rémunération : la Terre

export const TERRE = { centre: [0, 5, 0], rayon: 9 };
export const surTerre = (lon, lat, r = TERRE.rayon) => {
  const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
};

export function sceneTerre(bits, { m, pays }, noms) {
  const f = feuille();
  const h = hasard(71);
  let i = 0;
  for (let k = 0; k < m; k++) {
    if (!((bits[k >> 3] >> (k & 7)) & 1)) continue;
    const y = 1 - (2 * (k + 0.5)) / m;
    const lat = (Math.asin(y) * 180) / Math.PI;
    const lon = (((k + 0.5) * 180 * (1 + Math.sqrt(5))) % 360) - 180;
    f.mettre(i++, ...surTerre(lon, lat), 0.05, [0.30, 0.55, 0.95], 0.34 + 0.2 * h(), GLOBE, 0);
  }
  noms.forEach((nom, n) => {
    const liste = pays[nom] ?? [];
    for (let k = 0; k < liste.length; k += 2) f.mettre(i++, ...surTerre(liste[k], liste[k + 1], TERRE.rayon + 0.02), 0.05, [1, 0.70, 0.28], 0.5 + 0.4 * h(), GLOBE, n + 1);
    if (!liste.length) { // Singapour est trop petit pour la grille : un point brillant
      for (let k = 0; k < 500; k++) f.mettre(i++, ...surTerre(103.82 + cloche(h) * 0.5, 1.35 + cloche(h) * 0.5, TERRE.rayon + 0.03), 0.05, [1, 0.70, 0.28], 0.8, GLOBE, n + 1);
    }
  });
  // l'air autour de la planète, puis le ciel
  for (let k = 0; k < 24000; k++) {
    const [a, b, c] = [cloche(h), cloche(h), cloche(h)];
    const q = Math.hypot(a, b, c) || 1;
    const r = TERRE.rayon * (1.012 + Math.pow(h(), 3) * 0.09);
    f.mettre(i++, (a / q) * r, (b / q) * r, (c / q) * r, 0.035, [0.25, 0.5, 1], 0.12 * h(), GLOBE, 0);
  }
  for (; i < N; i++) {
    const [a, b, c] = [cloche(h), cloche(h), cloche(h)];
    const n = Math.hypot(a, b, c) || 1, r = 45 + h() * 60;
    f.mettre(i, (a / n) * r, 5 + (b / n) * r, (c / n) * r, 0.08 + 0.26 * Math.pow(h(), 6), h() < 0.7 ? [0.7, 0.82, 1] : [1, 0.86, 0.66], 0.2 + 0.7 * h(), ETOILE);
  }
  return battre(f, 72);
}

// ---------------------------------------------------------------- Licence : le pré des loups et des moutons

export function scenePre() {
  const f = feuille();
  const h = hasard(83);
  let i = 0;
  const herbe = (x, z, taille) => f.mettre(i++, x, 0, z, taille, [0.08, 0.62, 0.38], 0.26 + 0.55 * h() * h(), PRE);
  const cote = 285;
  for (let a = 0; a < cote; a++) {
    for (let b = 0; b < cote; b++) herbe(-20 + ((a + h()) / cote) * 40, -20 + ((b + h()) / cote) * 40, 0.055);
  }
  // au-delà, le même pré se répète jusqu'à l'horizon
  while (i < N * 0.93) {
    const d = 6 * Math.pow(120 / 6, h());
    const x = (h() * 2 - 1) * (d * 0.95 + 6), z = 24 - d;
    if (Math.abs(x) < 20 && z > -20 && z < 20) continue;
    herbe(x, z, 0.03 + 0.0016 * d);
  }
  etoiles(f, h, i, N - i, { bas: 5 });
  return battre(f, 84);
}

// ---------------------------------------------------------------- Parcours : la Voie lactée et une constellation

/** Les étapes, posées dans le ciel comme les étoiles d'une constellation. */
export function sceneParcours(etapes) {
  const f = feuille();
  const h = hasard(97);
  let i = 0;
  etapes.forEach(([x, y, z, force], n) => {
    for (let k = 0; k < 420; k++) {
      const s = 0.05 + 0.16 * Math.pow(h(), 2.2);
      const [a, b, c] = [cloche(h), cloche(h), cloche(h)];
      f.mettre(i++, x + a * s, y + b * s, z + c * s, 0.05, h() < 0.5 ? [1, 0.78, 0.42] : [1, 0.95, 0.86], 0.5 * force, VOIE, n + 1);
    }
  });
  const bande = Math.round(N * 0.74);
  for (let k = 0; k < bande; k++, i++) {
    // une bande penchée, avec des trous sombres au milieu
    const u = (h() * 2 - 1) * 74;
    let v = cloche(h) * (4.4 + 2.6 * Math.exp(-(u * u) / 500));
    const trou = Math.sin(u * 0.21) * 1.6 + Math.sin(u * 0.57 + 1) * 0.7;
    if (Math.abs(v - trou) < 1.1 && h() < 0.78) v += Math.sign(v - trou || 1) * 2.1;
    const x = u * 0.92 - v * 0.36, y = 21 + u * 0.33 + v * 0.92;
    const chaud = Math.exp(-(v * v) / 26) * Math.exp(-((u - 8) ** 2) / 900);
    f.mettre(i, x, y, -58 + cloche(h) * 5, 0.07 + 0.10 * Math.pow(h(), 4),
      [melange(0.42, 1, chaud), melange(0.58, 0.78, chaud), melange(1, 0.52, chaud)], 0.10 + 0.24 * h() * h(), VOIE);
  }
  etoiles(f, h, i, N - i, { bas: 2, rayon: 80 });
  return battre(f, 98);
}

// ---------------------------------------------------------------- Contact : le jour se lève

export function sceneAube() {
  const f = feuille();
  const h = hasard(101);
  let i = 0;
  const centre = [0, 1.2, -60], R = 8.6;
  for (; i < N * 0.36; ) {
    const a = h() * 6.283, r = Math.sqrt(h()) * R;
    const y = centre[1] + Math.sin(a) * r;
    if (y < 0.05) continue;
    const bord = r / R;
    f.mettre(i++, centre[0] + Math.cos(a) * r, y, centre[2], 0.13 + 0.05 * h(), [1, melange(0.80, 0.48, bord * bord), melange(0.46, 0.14, bord * bord)], 0.34 + 0.4 * h() * h(), SOLEIL);
  }
  // le chemin de lumière sur l'eau
  for (const fin = i + Math.round(N * 0.3); i < fin; i++) {
    const d = 7 * Math.pow(76 / 7, h());
    const large = 0.6 + d * 0.085;
    f.mettre(i, cloche(h) * large, 0, 19 - d, 0.026 + 0.0013 * d, h() < 0.6 ? [1, 0.66, 0.28] : [1, 0.86, 0.60], 0.85, CHEMIN);
  }
  const k = i, n = Math.round(N * 0.26);
  mer(f, h, k, n, { teinte: [0.62, 0.62, 0.78], force: 0.8 });
  i = k + n;
  etoiles(f, h, i, N - i, { bas: 14, force: 0.35 });
  return battre(f, 102);
}
