// Le monde : une seule nuit, que l'on traverse en faisant défiler la page.
// Chaque bloc marqué data-pose dans le HTML correspond à une place de caméra.

import { FABRIQUES } from "./atelier.js";
import { FLEURS } from "./branches.js";
import { hauteur, IMMEUBLE, SEMAINES } from "./calendrier.js";
import { CARTE, dessinerSignes } from "./carte_bancaire.js";
import { borne, douce, melange, melange3, perspective, projeter, regarder, tourner } from "./maths.js";
import { creerMoteur, N } from "./moteur.js";
import { CIEL, TERRE, TITRE, composer, lettres, sceneMot, sceneNom } from "./scenes.js";
import { PAROLE, VUE_IMMEUBLE } from "./scenes_parcours.js";

const CHAMP = 0.66;

// couleurs du ciel, de l'horizon et de la mer pour chaque scène (lumière, pas écran)
const CIELS = {
  nom: { zenith: [0.0016, 0.0032, 0.0085], horizon: [0.010, 0.022, 0.045], lueur: [1, 0.42, 0.13], abysse: [0.0008, 0.0018, 0.0045], nuee: [0.005, 0.009, 0.020], astre: [0.35, 0, 0.5, 0.12], mer: 1 },
  films: { zenith: [0.0014, 0.0022, 0.0075], horizon: [0.003, 0.006, 0.018], lueur: [0.2, 0.3, 0.9], abysse: [0.001, 0.002, 0.006], nuee: [0.012, 0.013, 0.040], astre: [0, 0.5, 0.8, 0.04], mer: 0 },
  paiements: { zenith: [0.0008, 0.0014, 0.0042], horizon: [0.0024, 0.0050, 0.0150], lueur: [0.10, 0.28, 0.90], abysse: [0.0008, 0.0014, 0.0042], nuee: [0.002, 0.005, 0.014], astre: [0.1, 0.02, 0.7, 0.06], mer: 0 },
  ville: { zenith: [0.0010, 0.0018, 0.0060], horizon: [0.009, 0.010, 0.020], lueur: [1, 0.46, 0.16], abysse: [0.0010, 0.0013, 0.0032], nuee: [0.005, 0.005, 0.010], astre: [0, 0, 1.2, 0.055], mer: 1 },
  terre: { zenith: [0.0008, 0.0014, 0.0045], horizon: [0.0014, 0.0026, 0.008], lueur: [0, 0, 0], abysse: [0.0008, 0.0014, 0.0045], nuee: [0.003, 0.006, 0.020], astre: [0, 0, 0.6, 0], mer: 0 },
  pre: { zenith: [0.0010, 0.0028, 0.0052], horizon: [0.010, 0.030, 0.036], lueur: [0.55, 0.85, 0.80], abysse: [0.0008, 0.0030, 0.0026], nuee: [0.004, 0.010, 0.012], astre: [0.45, 0.02, 0.35, 0.10], mer: 1 },
  cle: { zenith: [0.0008, 0.0022, 0.0030], horizon: [0.003, 0.014, 0.016], lueur: [0.1, 0.8, 0.6], abysse: [0.0006, 0.0020, 0.0024], nuee: [0.002, 0.012, 0.012], astre: [0, 0.05, 0.6, 0.03], mer: 0 },
  parcours: { zenith: [0.0014, 0.0020, 0.0070], horizon: [0.006, 0.010, 0.026], lueur: [1, 0.5, 0.2], abysse: [0.0008, 0.0014, 0.004], nuee: [0.010, 0.010, 0.026], astre: [0.2, 0, 0.5, 0.03], mer: 0 },
  arbre: { zenith: [0.0012, 0.0024, 0.0066], horizon: [0.004, 0.010, 0.020], lueur: [0.3, 0.8, 0.7], abysse: [0.001, 0.002, 0.004], nuee: [0.004, 0.009, 0.018], astre: [0, 0.02, 0.8, 0.02], mer: 0 },
  langues: { zenith: [0.0010, 0.0014, 0.0050], horizon: [0.004, 0.006, 0.018], lueur: [0.4, 0.5, 1], abysse: [0.001, 0.0015, 0.005], nuee: [0.006, 0.007, 0.020], astre: [0, -0.1, 0.7, 0.03], mer: 0 },
  immeuble: { zenith: [0.0016, 0.0040, 0.0130], horizon: [0.014, 0.020, 0.044], lueur: [1, 0.42, 0.14], abysse: [0.001, 0.002, 0.006], nuee: [0.006, 0.007, 0.014], astre: [0.5, 0, 0.8, 0.10], mer: 1 },
  aube: { zenith: [0.005, 0.030, 0.066], horizon: [0.29, 0.140, 0.038], lueur: [1.6, 0.64, 0.12], abysse: [0.004, 0.008, 0.018], nuee: [0.050, 0.030, 0.012], astre: [0, 0.02, 0.5, 0.55], mer: 1 },
};
CIELS.avant = CIELS.nom;

// les étoiles du parcours : en travers sur un écran large, en hauteur sur un téléphone
const ETAPES_LARGE = [[-11.6, 7.4, 0, 1], [-7.4, 11.4, -1, 1.2], [-1.2, 14.0, 0, 0.9], [-3.8, 8.0, 0, 0.9], [3.2, 9.6, -1, 1.2], [8.4, 13.4, 0, 1.7]];
const ETAPES_HAUTE = [[-5.2, 3.4, 0, 1], [-2.4, 7.4, -1, 1.2], [-5.0, 12.0, 0, 0.9], [0.8, 4.4, 0, 0.9], [1.2, 9.8, -1, 1.2], [-1.4, 16.0, 0, 1.7]];
export const etapes = () => (innerWidth / innerHeight < 0.95 ? ETAPES_HAUTE : ETAPES_LARGE);
export const PAYS = [["France", 2.5, 46.6], ["Royaume-Uni", -2, 53.5], ["États-Unis", -98, 39], ["Singapour", 103.8, 1.35], ["Japon", 138, 36.5]];

export function creerMonde(toile, calque, { nomAvant = null, plein = false } = {}) {
  const moteur = creerMoteur(toile);
  if (!moteur) return null;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const telephone = matchMedia("(max-width: 860px)");
  const scenes = {};     // nom → scène envoyée à la carte graphique
  const infos = {};      // ce que la fabrique renvoie en plus des points
  const attentes = {};

  // ---------- fabriquer les scènes
  let ouvrier = null;
  let numero = 0;
  const rendus = new Map();
  try {
    ouvrier = new Worker(new URL("./atelier.js", import.meta.url), { type: "module" });
    ouvrier.onmessage = ({ data }) => { rendus.get(data.id)?.(data); rendus.delete(data.id); };
    ouvrier.onerror = () => {
      ouvrier = null;
      for (const [, f] of rendus) f({ perdu: true });
      rendus.clear();
    };
  } catch (e) { ouvrier = null; }
  function fabriquer(nom, donnees) {
    const ici = () => FABRIQUES[nom](donnees);
    if (!ouvrier) return new Promise((ok) => setTimeout(() => ok(ici()), 30));
    return new Promise((ok, non) => {
      const id = ++numero;
      const secours = setTimeout(() => { if (rendus.delete(id)) ok(ici()); }, 9000);
      rendus.set(id, (r) => {
        clearTimeout(secours);
        if (r.perdu) ok(ici());
        else if (r.erreur) non(new Error(r.erreur));
        else ok(r.s);
      });
      ouvrier.postMessage({ id, nom, donnees });
    });
  }
  /** Charge une scène une seule fois. `lire` va chercher ses données. */
  function charger(nom, lire = () => ({}), fabrique = nom) {
    attentes[nom] ??= (async () => {
      const s = await fabriquer(fabrique, await lire());
      const { pos, col, grp, blocs, ...reste } = s;
      infos[nom] = reste;
      scenes[nom] = moteur.envoyer({ pos, col, grp, blocs });
      placer();
      return { ...reste, scene: scenes[nom] };
    })();
    return attentes[nom];
  }

  // ---------- le nom : des lettres nettes au-dessus de l'eau, et leur reflet en points
  const titres = {};     // nom → { image, boite }
  const portrait = () => innerWidth / innerHeight < 0.95;
  const largeurNom = () => (portrait() ? 9 : 20);
  let enPortrait = null;
  function ecrireNom() {
    if (enPortrait === portrait() && scenes.nom) return;
    enPortrait = portrait();
    if (scenes.parcours) {              // l'écran a tourné : la constellation change de forme
      fabriquer("parcours", { etapes: etapes() }).then((s) => {
        moteur.oublier(scenes.parcours);
        scenes.parcours = moteur.envoyer(s);
        for (const fn of quandScene.get("parcours") ?? []) fn();
      });
    }
    const L = largeurNom();
    const mesure = lettres("Hani Slimani", { graisse: TITRE.graisse });
    const taille = L / (mesure.d - mesure.g);
    const ecrire = (nom, texte) => {
      const t = lettres(texte, { graisse: TITRE.graisse });
      const echelle = Math.min(taille, (L * (enPortrait ? 1 : 1.35)) / (t.d - t.g));
      const net = composer(texte, { graisse: TITRE.graisse, corps: 600 });
      const e = echelle / 2, bord = 12, g = bord + (t.g - bord) * 2, bas = bord + (t.b + 1 - bord) * 2;
      if (titres[nom]) moteur.effacer(titres[nom].image);
      titres[nom] = { image: moteur.imprimer(net), boite: [-L / 2 - g * e, TITRE.base + (bas - net.height) * e, net.width * e, net.height * e] };
      if (scenes[nom]) moteur.oublier(scenes[nom]);
      scenes[nom] = moteur.envoyer(sceneNom(texte, { gauche: -L / 2, echelle }));
    };
    if (nomAvant) ecrire("pour", nomAvant);
    ecrire("nom", "Hani Slimani");
    if (scenes.avant) moteur.oublier(scenes.avant);
    scenes.avant = moteur.envoyer(sceneNom(nomAvant ?? "Hani Slimani", { gauche: -L / 2, echelle: taille, allume: false }));
  }

  // ---------- places de caméra
  const poses = {};      // nom → { scene, oeil, cible, decalage, … }
  const vues = {};       // la même chose, mais en mouvement vers sa cible
  function poser(nom, p) {
    poses[nom] = { ...poses[nom], ...p };
    vues[nom] ??= { oeil: [...poses[nom].oeil], cible: [...poses[nom].cible], decalage: [...(poses[nom].decalage ?? [0, 0])] };
  }
  // la place que le panneau laisse à la scène, en pixels : gauche, haut, droite, bas
  function libre(nom) {
    if (telephone.matches) return [6, 56, innerWidth - 6, innerHeight * 0.52];
    const r = blocs.find((b) => b.dataset.pose === nom)?.querySelector(".panneau")?.getBoundingClientRect();
    if (!r) return [0, 0, innerWidth, innerHeight];
    return r.left > innerWidth - r.right ? [0, 62, r.left, innerHeight] : [r.right, 62, innerWidth - 44, innerHeight];
  }
  /** Là où commence le texte d'un écran : la scène s'arrête juste au-dessus. */
  const debutTexte = (nom) => blocs.find((b) => b.dataset.pose === nom).querySelector(".texte").offsetTop - 8;
  const cadres = {};     // nom → { scene, cible, vers, mini, points… }
  /** Recule juste assez pour que les points (et leur étiquette, large de `l`) tiennent à côté du panneau, puis les centre. */
  function cadrer(nom, c = {}) {
    const { scene, cible, vers, mini, points = [], marge = 0.05, tourne = false, maxi = 90, place = libre } = (cadres[nom] = { ...cadres[nom], ...c });
    const [g, t, d, b] = place(nom);
    const l = innerWidth, h = innerHeight;
    const proj = perspective(CHAMP, l / h);
    const n = Math.hypot(...vers);
    const essayer = (az) => {
      const v = [(vers[0] * Math.cos(az) + vers[2] * Math.sin(az)) / n, vers[1] / n, (vers[2] * Math.cos(az) - vers[0] * Math.sin(az)) / n];
      for (let loin = mini; ; loin *= 1.04) {
        const oeil = cible.map((x, i) => x + v[i] * loin);
        const { vue } = regarder(oeil, cible);
        const boite = [1e9, 1e9, -1e9, -1e9];
        let devant = true;
        for (const { p, l: nomLarge = 0 } of points) {
          const [nx, ny, w] = projeter(vue, proj, p);
          if (w < 1.5) { devant = false; break; }
          const x = (nx * 0.5 + 0.5) * l, y = (0.5 - ny * 0.5) * h;
          boite[0] = Math.min(boite[0], x);
          boite[1] = Math.min(boite[1], y);
          boite[2] = Math.max(boite[2], x + Math.min(nomLarge, (d - g) * (telephone.matches ? 0.39 : 0.26)));
          boite[3] = Math.max(boite[3], y);
        }
        const tient = devant && boite[2] - boite[0] <= (d - g) * (1 - 2 * marge) && boite[3] - boite[1] <= (b - t) * (1 - 2 * marge);
        if (tient || loin > maxi) return { oeil, loin, milieu: points.length ? [(boite[0] + boite[2]) / 2, (boite[1] + boite[3]) / 2] : [l / 2, h / 2] };
      }
    };
    // un groupe étalé en largeur tient mieux vu sous un autre angle : on garde celui qui oblige le moins à reculer
    const angles = tourne ? [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9] : [0];
    const { oeil, milieu } = angles.map((az) => ({ az, ...essayer(az) })).sort((p, q) => p.loin * (1 + Math.abs(p.az) * 0.12) - q.loin * (1 + Math.abs(q.az) * 0.12))[0];
    poser(nom, { scene, oeil, cible, decalage: [(g + d - 2 * milieu[0]) / l, (2 * milieu[1] - t - b) / h] });
  }
  // le nom s'aligne sur le texte de l'ouverture ; l'eau garde assez de place pour le reflet
  let dNom = 10;
  let decalageNom = [0, 0];
  const yeuxNom = () => [[0, 1.5, dNom], [0, 1.1, 0]];
  function mesurerNom() {
    const l = innerWidth, h = innerHeight, tan = Math.tan(CHAMP / 2);
    const part = enPortrait ? 0.86 : Math.min(0.6, (0.6 * 2.3 * h) / l);
    dNom = largeurNom() / (part * 2 * tan * (l / h));
    const texte = document.querySelector(".ouverture .texte").getBoundingClientRect();
    const eau = Math.min(h * 0.57, texte.top + scrollY - Math.max(84, h * 0.12));
    const [oeil, cible] = yeuxNom();
    const [, ny] = projeter(regarder(oeil, cible).vue, perspective(CHAMP, l / h), [0, TITRE.base, 0]);
    decalageNom = [(2 * texte.left) / l - 1 + part, 1 - (2 * eau) / h - ny];
  }

  function placer() {
    const petit = telephone.matches;
    mesurerNom();
    const cote = (x, y = 0) => (petit ? [0, 0.34] : [x, y]);
    const recul = petit ? 1.5 : 1;
    const [oeilNom, cibleNom] = yeuxNom();
    poser("nom", { scene: "nom", oeil: oeilNom, cible: cibleNom, decalage: decalageNom });
    poser("films", { scene: "films", oeil: [0, 3, 25 * recul], cible: [0, 14.5, -5], decalage: cote(0.24, 0.02) });
    if (!petit) poser("paiements", { scene: "paiements", oeil: [-11, 8.4, 22.5], cible: [0, 5.2, 0], decalage: [0.385, 0.12] });
    poser("ville", petit
      ? { scene: "ville", oeil: [-13.6, 5.2, 5.4], cible: [-2.6, 0, -0.6], decalage: [0, 0.36] }
      : { scene: "ville", oeil: [-10.2, 3.1, 2.9], cible: [-1.7, 0.05, -0.6], decalage: [0.25, 0.05] });
    poser("terre", { scene: "terre", oeil: [0, 5.5, 31 * recul], cible: [0, 5, 0], decalage: cote(0.3, 0) });
    poser("pre", { scene: "pre", oeil: [0, 5.2, 25 * recul], cible: [0, 0.4, 2], decalage: cote(0.16, 0.1) });
    // à côté d'un panneau : ce qui doit rester visible est dans `points`
    const autour = (nom, scene, oeil, cible, points = [], assez = 3) => {
      if (cadres[nom]?.choisi) { cadrer(nom); return; }
      const vers = oeil.map((v, i) => v - cible[i]);
      cadrer(nom, { scene, cible, vers, mini: Math.hypot(...vers) * recul, maxi: Math.hypot(...vers) * recul * assez, points: points.map((p) => ({ p })) });
    };
    const { centre: [, y, ], rayon: r } = TERRE;
    // la petite couronne quand il y a la place, Paris seul sinon
    const place = libre("ville-pres");
    const serre = petit || place[2] - place[0] < 640;
    const ville = Array.from({ length: 10 }, (_, k) => [Math.cos(k * 0.6283) * (serre ? 6.6 : 9) - 0.3, 0, Math.sin(k * 0.6283) * (serre ? 6 : 7.4) - 0.6]);
    autour("films-pres", "films", [0, 9, 18], [0, 15, -5]);
    autour("services", "films", [-6, 19, 22], [0, 15, -6]);
    const { l: cl, h: ch, y: cy } = CARTE;
    const coins = [-1, 1].flatMap((a) => [-1, 1].map((b) => [(a * cl) / 2, cy + (b * ch) / 2, 0]));
    if (petit) autour("paiements", "paiements", [-8, 8, 20], [0, cy, 0], coins);
    autour("paiements-pres", "paiements", [6.5, 8.8, 19], [0, cy, 0.6], [[-cl / 2, cy, 2.8], ...coins]);
    autour("ville-pres", "ville", [1.5, 11, 13], [-0.3, 0, 0], ville);
    autour("sql", "ville", [-13, 5.4, 7], [-0.3, 0, 0], ville);
    autour("terre-pres", "terre", [0, 6, 25], [0, y, 0], [[-r * 0.86, y, 0], [r * 0.86, y, 0], [0, y - r * 0.8, 0], [0, y + r, 0]]);
    autour("pre-pres", "pre", [-7, 12, 19], [0, 0, 1]);
    const [ml, mh] = infos.cle?.taille ?? [11, 4];
    autour("cle", "cle", [0, 2.6, 26], [0, 2.6, 0], [[-ml / 2, 1.2, 0], [ml / 2, 1.2 + mh, 0]]);
    cadrer("parcours", {
      scene: "parcours", cible: [0, 11, 0], vers: [0, -9, 26], mini: 24, maxi: 120, marge: 0.02,
      points: etapes().flatMap(([x, y, z]) => [{ p: [x, y, z] }, { p: [x, petit ? y - 1.5 : y, z], l: petit ? 146 : 250 }]),
      place: () => (petit ? [6, 74, innerWidth - 6, debutTexte("parcours") - 8] : [innerWidth * 0.04, 96, innerWidth * 0.955, debutTexte("parcours")]),
    });
    cadrer("langues", {
      scene: "langues", cible: [0, 4.4, 0], vers: [0, 0.6, 27], mini: petit ? 20 : 25, maxi: 120, marge: 0.03,
      points: [[-PAROLE.large / 2, PAROLE.y - 5.4, 0], [PAROLE.large / 2, PAROLE.y + PAROLE.haut / 2, 0]].map((p) => ({ p })),
      place: () => (petit ? [6, 66, innerWidth - 6, debutTexte("langues")] : [0, 70, innerWidth, debutTexte("langues")]),
    });
    // l'immeuble entier, flèche comprise, à droite du texte (au-dessus sur un téléphone)
    const toit = hauteur(SEMAINES.length);
    cadrer("rythme", {
      scene: "immeuble", cible: [0, 14.5, 0], vers: VUE_IMMEUBLE.map((v, i) => v - [0, 14.5, 0][i]), mini: 40, maxi: 200, marge: 0,
      points: [[0, toit + 5, 0], [-IMMEUBLE.large, 0, -IMMEUBLE.profond], [IMMEUBLE.large, 0, IMMEUBLE.profond]].map((p) => ({ p, l: p[0] > 0 ? 120 : 0 })),
      place: () => (petit ? [10, 60, innerWidth - 10, debutTexte("rythme")] : [innerWidth * 0.48, 66, innerWidth - 60, innerHeight * 0.80]),
    });
    viserEtage();
    // l'arbre entier, des racines à la cime
    cadrer("arbre", {
      scene: "arbre", cible: [0, 5.4, 0], vers: [2.5, 0.6, 37], mini: 24, maxi: 120, marge: 0,
      points: [[-12.6, 9, 0], [12.9, 6, 0], [0.8, 18.2, 0], [0, petit ? -3 : -5.6, 0]].map((p) => ({ p })),
      place: () => (petit ? [6, 74, innerWidth - 6, debutTexte("arbre")] : [innerWidth * 0.38, 118, innerWidth - 150, innerHeight * 0.96]),
    });
    viserArbre();
    poser("aube", { scene: "aube", oeil: [0, 1.7, 22], cible: [0, 3.1, 0], decalage: petit ? [0, 0.1] : [0, 0.12] });
  }

  // l'immeuble de près : la caméra monte avec la semaine choisie
  let etage = 0;
  function viserEtage() {
    const y = hauteur(etage), { large: a, profond: b } = IMMEUBLE;
    cadrer("rythme-pres", {
      scene: "immeuble", cible: [0, y + 0.6, 0], vers: [-6.4, 1.5, 14], mini: 9, maxi: 60, marge: 0.04,
      points: [{ p: [-a, y - 2.2, b] }, { p: [a, y + 2.8, b], l: 130 }, { p: [-a, y, -b] }],
    });
  }

  // l'arbre de près : la caméra vole jusqu'aux fleurs choisies
  let fleurs = FLEURS;
  function viserArbre(liste = fleurs) {
    fleurs = liste;
    const boite = [0, 1, 2].map((c) => [Math.min(...liste.map((f) => f.place[c])), Math.max(...liste.map((f) => f.place[c]))]);
    const cible = boite.map(([a, b]) => (a + b) / 2);
    cadrer("arbre-pres", {
      scene: "arbre", cible, vers: [cible[0] * 0.5, 1.4, 15], mini: 10.5, maxi: 90, marge: 0.07,
      points: liste.flatMap(({ place: [x, y, z], rayon: r }) => [{ p: [x - r, y - r, z] }, { p: [x + r, y + r, z], l: 130 }]),
    });
  }

  // ---------- défilement
  const blocs = [...document.querySelectorAll("[data-pose]")];
  let but = 0;
  let f = 0;
  function mesurer() {
    const h = innerHeight;
    but = 0;
    for (let i = 1; i < blocs.length; i++) but += douceRampe((h * 0.92 - blocs[i].getBoundingClientRect().top) / (h * 0.8));
  }
  const douceRampe = (x) => borne(x);

  // ---------- souris : un sillage qui pousse les points
  const souris = { x: 0, y: 0, vx: 0, vy: 0, la: false, px: 0, py: 0 };
  const { sillage } = moteur;
  const champX = new Float32Array(sillage.l * sillage.h), champY = new Float32Array(sillage.l * sillage.h);
  addEventListener("pointermove", (e) => {
    souris.x = (e.clientX / innerWidth) * 2 - 1;
    souris.y = 1 - (e.clientY / innerHeight) * 2;
    souris.la = true;
  }, { passive: true });
  function pousser(dt) {
    const { l, h } = sillage;
    const perte = Math.exp(-dt * 1.7);
    const dx = souris.x - souris.px, dy = souris.y - souris.py;
    souris.px = souris.x; souris.py = souris.y;
    const force = souris.la && Math.hypot(dx, dy) < 0.8 ? 1 : 0;
    const cx = (souris.x * 0.5 + 0.5) * l, cy = (souris.y * 0.5 + 0.5) * h;
    const r = 5.2, rap = innerWidth / innerHeight;
    let bouge = false;
    for (let j = 0, i = 0; j < h; j++) {
      for (let k = 0; k < l; k++, i++) {
        champX[i] *= perte;
        champY[i] *= perte;
        if (force) {
          const a = k + 0.5 - cx, b = j + 0.5 - cy;
          const q = Math.exp(-(a * a + b * b) / (r * r));
          if (q > 0.01) {
            champX[i] = borne(champX[i] + dx * q * 2.6 + (a / r) * q * Math.hypot(dx, dy) * 1.6, -1, 1);
            champY[i] = borne(champY[i] + dy * q * 2.6 + (b / r) * q * Math.hypot(dx, dy) * 1.6 * rap * 0.6, -1, 1);
          }
        }
        const x = Math.round(128 + champX[i] * 127), y = Math.round(128 + champY[i] * 127);
        if (sillage.valeurs[i * 2] !== x || sillage.valeurs[i * 2 + 1] !== y) {
          sillage.valeurs[i * 2] = x;
          sillage.valeurs[i * 2 + 1] = y;
          bouge = true;
        }
      }
    }
    if (bouge) sillage.envoyer();
  }

  // ---------- tourner autour de la scène en faisant glisser
  const orbite = { az: 0, el: 0, vaz: 0, vel: 0, tient: false };
  toile.addEventListener("pointerdown", (e) => {
    orbite.tient = true;
    orbite.x = e.clientX;
    orbite.y = e.clientY;
    orbite.trajet = 0;
    toile.setPointerCapture?.(e.pointerId);
  });
  toile.addEventListener("pointermove", (e) => {
    if (!orbite.tient) return;
    const dx = e.clientX - orbite.x, dy = e.clientY - orbite.y;
    orbite.x = e.clientX;
    orbite.y = e.clientY;
    orbite.trajet += Math.hypot(dx, dy);
    orbite.vaz = -dx * 0.0042;
    orbite.vel = dy * 0.0026;
    orbite.az += orbite.vaz;
    orbite.el = borne(orbite.el + orbite.vel, -0.5, 0.9);
  });
  const lacher = (e) => {
    if (!orbite.tient) return;
    orbite.tient = false;
    if (e.type === "pointerup" && orbite.trajet < 6) for (const fn of surClic) fn(sceneIci(), vers(e));
  };
  toile.addEventListener("pointerup", lacher);
  toile.addEventListener("pointercancel", lacher);
  const surClic = [], surSurvol = []; // chaque projet écoute, et ne répond que si c'est sa scène
  const vers = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
  toile.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !orbite.tient) for (const fn of surSurvol) fn(sceneIci(), vers(e)); });
  toile.addEventListener("pointerleave", () => { for (const fn of surSurvol) fn(sceneIci(), null); });

  // ---------- étiquettes posées sur la scène
  const etiquettes = new Map(); // scène → [{ p, el, … }]
  function etiqueter(scene, liste) {
    for (const e of etiquettes.get(scene) ?? []) e.el.remove();
    etiquettes.set(scene, liste.map((e) => {
      const el = document.createElement("div");
      el.className = `etiquette ${e.classe ?? ""}`;
      if (e.html) el.innerHTML = e.html;
      else el.textContent = e.texte;
      el.style.opacity = 0;
      calque.append(el);
      return { ...e, el };
    }));
    tailles = true;
    return etiquettes.get(scene);
  }
  let tailles = true;

  // ---------- boucle
  let temps = 0;
  let avant = performance.now();
  let actif = null;
  let naissance = calme.matches ? 1 : 0;
  let commence = false;
  let seuil = 1.38;
  let seuilBut = 1.38;
  const lampe = { but: [0, 0, 1.4, 0], vue: [0, 0, 1.4, 0] }; // x, z, rayon, force
  const reglage = { sable: 1, flou: 5 };   // la ville est un plan fixe et net : la souris la pousse moins
  let balai = [99, 99];  // le faisceau de l'analyse : où il est, jusqu'où il est passé
  const globe = { lon: 0.05, lat: 0.62, butLon: 0.05, butLat: 0.62 };
  const fils = { scene: null, force: 0, liste: [] };
  let nombre = telephone.matches ? Math.round(N * 0.68) : N;
  const surNombre = [];
  let finesse = 1;       // baisse si l'appareil peine
  let halo = 0.16;
  let dernier = null;    // vue courante, pour projeter
  const surImage = [];

  let poseIci = null;
  const surPose = [];
  const quandScene = new Map(); // scène → fonctions à lancer quand on y arrive
  const sceneIci = () => actif?.scene;

  function taille() {
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    moteur.mesurer(Math.max(Math.round(innerWidth * dpr), 2), Math.max(Math.round(innerHeight * dpr), 2), finesse);
    ecrireNom();
    placer();
    for (const n in vues) Object.assign(vues[n], { decalage: [...poses[n].decalage] });
    if (!commence) for (const n in vues) Object.assign(vues[n], { oeil: [...poses[n].oeil], cible: [...poses[n].cible] });
    mesurer();
    tailles = true;
  }

  // l'appareil suit-il ? on regarde la durée médiane des images et on allège si besoin
  const durees = [];
  function surveiller(ms) {
    if (plein || document.hidden || ms > 400) return;
    durees.push(ms);
    if (durees.length < 45) return;
    const mediane = durees.sort((a, b) => a - b)[22];
    durees.length = 0;
    if (mediane < 24) return;
    if (finesse > 0.72) finesse = finesse > 0.9 ? 0.85 : 0.7;
    else if (nombre > N * 0.45) {
      nombre = Math.round(nombre * 0.7);
      for (const fn of surNombre) fn(nombre / N);
    }
    else if (finesse > 0.5) finesse = 0.5;
    else return;
    taille();
  }

  const vivant = { x: 0, y: 0 };
  function image(maintenant) {
    if (!enMarche) return;
    requestAnimationFrame(image);
    const ms = maintenant - avant;
    avant = maintenant;
    const dt = Math.min(ms / 1000, 0.1);
    surveiller(ms);
    avancer(dt);
  }

  function avancer(dt) {
    temps += calme.matches ? 0 : dt;
    mesurer();
    // un grand saut (menu, Ctrl+K) : on coupe au plus près au lieu de tout retraverser
    if (Math.abs(but - f) > 2.5) f = but - Math.sign(but - f) * 1.2;
    f += (but - f) * (1 - Math.exp(-dt * (calme.matches ? 40 : 4.6)));
    if (Math.abs(but - f) < 0.0004) f = but;

    let i = Math.min(Math.floor(f), blocs.length - 1);
    let k = f - i;
    let p = poses[blocs[i].dataset.pose];
    let q = poses[blocs[Math.min(i + 1, blocs.length - 1)].dataset.pose];
    const vp = vues[blocs[i].dataset.pose];
    const vq = vues[blocs[Math.min(i + 1, blocs.length - 1)].dataset.pose];
    for (const [v, w] of [[vp, p], [vq, q]]) {
      const e = 1 - Math.exp(-dt * 2.4);
      v.oeil = melange3(v.oeil, w.oeil, e);
      v.cible = melange3(v.cible, w.cible, e);
      v.decalage = [melange(v.decalage[0], w.decalage[0], e), melange(v.decalage[1], w.decalage[1], e)];
    }
    const e = douce(k);
    actif = k < 0.5 ? p : q;

    let oeil = melange3(vp.oeil, vq.oeil, e);
    let cible = melange3(vp.cible, vq.cible, e);
    const decalage = [melange(vp.decalage[0], vq.decalage[0], e), melange(vp.decalage[1], vq.decalage[1], e)];

    // scènes de départ et d'arrivée ; une scène pas encore prête laisse la place à la précédente
    let nomA = p.scene, nomB = q.scene, passage = nomA === nomB ? 0 : k;
    if (!scenes[nomB]) { nomB = nomA; passage = 0; }
    if (!scenes[nomA]) { nomA = nomB; passage = 0; }
    if (!scenes[nomA]) { nomA = nomB = "nom"; passage = 0; }
    let [sceneA, sceneB] = [scenes[nomA], scenes[nomB]];
    if (mue) {
      mue.k = Math.min(mue.k + dt / 1.7, 1);
      if (nomA === nomB && nomA === mue.nom) { sceneA = mue.de; passage = mue.k; }
      if (mue.k === 1) mue = null;
    }
    let ciel = melerCiel(CIELS[p.scene], CIELS[q.scene], p.scene === q.scene ? 0 : e);

    // ouverture : la mer d'abord, puis une lueur passe et les lettres restent allumées
    const enVue = [];
    const auNom = nomA === "nom" ? 1 - douce(passage * 2.4) : nomB === "nom" ? douce((passage - 0.6) * 2.5) : 0;
    if (naissance < 1 && commence) {
      const vitesse = f > 0.05 ? 2.2 : 1;
      naissance = Math.min(naissance + (dt / (scenes.pour ? 8 : 4.4)) * vitesse, 1);
      const n = naissance;
      const ouvre = nomA === "nom" && passage < 0.02;
      if (scenes.pour) {
        enVue.push({ ...titres.pour, lever: borne(n / 0.3), force: auNom * (1 - douce((n - 0.48) / 0.08)) });
        enVue.push({ ...titres.nom, lever: borne((n - 0.56) / 0.36), force: auNom });
        if (ouvre && n < 0.5) { nomA = "avant"; nomB = "pour"; passage = borne(n / 0.3); }
        else if (ouvre) { nomA = "pour"; nomB = "nom"; passage = borne((n - 0.5) / 0.4); }
      } else {
        enVue.push({ ...titres.nom, lever: borne((n - 0.1) / 0.7), force: auNom });
        if (ouvre) { nomA = "avant"; nomB = "nom"; passage = borne((n - 0.1) / 0.8); }
      }
      const r = 1 - Math.pow(1 - naissance, 3);
      const petit = enPortrait ? 0.4 : 1;
      oeil = melange3([-7 * petit, 0.7, dNom * 0.8], oeil, r);
      cible = melange3([1.6 * petit, 1.5, 0], cible, r);
    } else if (auNom > 0) enVue.push({ ...titres.nom, lever: 1, force: auNom });
    // la caméra respire, suit un peu la souris, et tourne quand on fait glisser
    const tourne = ["films", "ville", "terre", "pre", "arbre"].includes(sceneIci());
    if (!orbite.tient) {
      orbite.az += orbite.vaz;
      orbite.vaz *= Math.exp(-dt * 3);
      const retour = Math.exp(-dt * (tourne ? 0.12 : 2.5));
      orbite.az *= retour;
      orbite.el *= retour;
    }
    const suivi = telephone.matches || calme.matches ? 0 : 1;
    vivant.x += ((souris.la ? souris.x : 0) * suivi - vivant.x) * (1 - Math.exp(-dt * 1.8));
    vivant.y += ((souris.la ? souris.y : 0) * suivi - vivant.y) * (1 - Math.exp(-dt * 1.8));
    const lent = sceneIci() === "films" ? 0.16 : sceneIci() === "ville" ? 0.12 : sceneIci() === "arbre" ? 0.10 : 0.03;
    const az = Math.sin(temps * 0.06) * lent + vivant.x * 0.05 + (tourne && sceneIci() !== "terre" ? orbite.az : 0);
    const el = -vivant.y * 0.018 + (tourne && sceneIci() !== "terre" ? orbite.el : 0);
    oeil = tournerAutour(oeil, cible, az, el);

    if (sceneIci() === "terre" && orbite.tient) { globe.butLon += orbite.vaz * 1.4; globe.butLat = borne(globe.butLat + orbite.vel, -1.2, 1.3); }
    const vg = 1 - Math.exp(-dt * 2.2);
    let ecart = globe.butLon - globe.lon;
    ecart -= Math.round(ecart / (2 * Math.PI)) * 2 * Math.PI;
    globe.lon += ecart * vg;
    globe.lat += (globe.butLat - globe.lat) * vg;
    seuil += (seuilBut - seuil) * (1 - Math.exp(-dt * 9));
    const enVille = sceneIci() === "ville" ? 1 : 0;
    reglage.sable += (1 - 0.88 * enVille - reglage.sable) * (1 - Math.exp(-dt * 4));
    reglage.flou += (5 - 3.4 * enVille - reglage.flou) * (1 - Math.exp(-dt * 4));
    lampe.but[2] = Math.max(oeil[1] * 0.075, 0.2);
    lampe.vue = lampe.vue.map((v, n) => (lampe.vue[3] < 0.02 && n < 2 ? lampe.but[n] : v + (lampe.but[n] - v) * (1 - Math.exp(-dt * 10))));

    // l'eau et le pré s'arrêtent à une centaine de mètres : l'horizon descend jusqu'à leur bord
    ciel.ligne = (ciel.mer * Math.max(oeil[1], 0)) / (Math.max(oeil[2], 1) + (sceneIci() === "pre" ? 94 : 104));

    const forceFils = fils.scene && nomA === fils.scene && fils.liste.length ? 1 - douce(passage * 2.5) : nomB === fils.scene && fils.liste.length ? douce((passage - 0.6) * 2.5) : 0;
    fils.force += (forceFils - fils.force) * (1 - Math.exp(-dt * 5));

    for (const fn of surImage) fn(dt, nomA, nomB, passage);
    if (!calme.matches) pousser(dt);

    const [l, h] = moteur.taille;
    const tan = Math.tan(CHAMP / 2);
    const { vue, repere } = regarder(oeil, cible);
    const proj = perspective(CHAMP, l / h);
    dernier = { vue, proj, decalage, oeil, repere, champ: [(tan * l) / h, tan], rotation: tourner(globe.lon, globe.lat) };
    moteur.dessiner({
      a: scenes[nomA] === scenes[nomB] ? sceneA : scenes[nomA], b: scenes[nomB] ?? scenes[nomA], passage, vue, repere, proj, oeil, decalage,
      champ: [(tan * l) / h, tan], temps, pixels: (h * finesse) / (2 * tan), net: Math.hypot(oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]),
      balai, lampe: lampe.vue, sable: reglage.sable, flou: reglage.flou, seuil, eclat: Math.pow(N / nombre, 0.55), remous: nomA === "avant" || nomA === "pour" ? 0 : 3, globe: dernier.rotation, centreGlobe: TERRE.centre, nombre,
      titres: enVue, fils: fils.force, filsGlobe: fils.globe, halo, voile, ciel,
    });
    voile += (1 - voile) * (1 - Math.exp(-dt * 1.6));
    const nomPose = blocs[k < 0.5 ? i : Math.min(i + 1, blocs.length - 1)].dataset.pose;
    if (poseIci !== nomPose) {
      const avantScene = poses[poseIci]?.scene;
      poseIci = nomPose;
      document.documentElement.dataset.scene = actif.scene;
      if (avantScene !== actif.scene) toile.style.cursor = "";
      for (const fn of surPose) fn(nomPose, actif.scene);
      if (avantScene !== actif.scene) for (const fn of quandScene.get(actif.scene) ?? []) fn();
    }
    montrerEtiquettes(nomA, nomB, passage);
  }
  let voile = 0;
  let mue = null;        // une scène en train de changer de forme : { nom, de, k }

  const obstacles = [...document.querySelectorAll(".texte > *, .panneau, .descendre")];
  let sousMenu = false;
  function montrerEtiquettes(a, b, passage) {
    const gene = [];
    for (const o of obstacles) {
      const r = o.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) gene.push([r.left - 10, r.top - 6, r.right + 10, r.bottom + 6]);
    }
    const dessous = gene.some((r) => r[1] < 40 && r[3] > 24);
    if (dessous !== sousMenu) document.documentElement.classList.toggle("dessous", (sousMenu = dessous));
    gene.push([0, 0, innerWidth, 58]);
    for (const [scene, liste] of etiquettes) {
      const force = scene === a && scene === b ? 1 : scene === a ? 1 - douce(passage * 3) : scene === b ? douce((passage - 0.7) * 3.4) : 0;
      if (tailles) for (const e of liste) { e.l = e.el.offsetWidth; e.h = e.el.offsetHeight; }
      const prises = [];
      for (const e of liste) {
        let o = e.poses && !e.poses.includes(poseIci) ? 0 : force * (e.force ?? 1);
        let x = 0, y = 0;
        if (o > 0.01) {
          let p = typeof e.p === "function" ? e.p() : e.p;
          if (scene === "terre") {
            const r = dernier.rotation;
            p = [0, 1, 2].map((n) => r[n] * p[0] + r[3 + n] * p[1] + r[6 + n] * p[2] + TERRE.centre[n]);
            const n = [p[0] - TERRE.centre[0], p[1] - TERRE.centre[1], p[2] - TERRE.centre[2]];
            const v = [dernier.oeil[0] - p[0], dernier.oeil[1] - p[1], dernier.oeil[2] - p[2]];
            if (n[0] * v[0] + n[1] * v[1] + n[2] * v[2] < 0) o = 0;
          }
          const [nx, ny, w] = projeter(dernier.vue, dernier.proj, p, dernier.decalage);
          x = (nx * 0.5 + 0.5) * innerWidth;
          y = (0.5 - ny * 0.5) * innerHeight;
          if (w < 0.5 || x < -80 || x > innerWidth + 80 || y < -40 || y > innerHeight + 40) o = 0;
          const dx = e.dx ?? 12, dy = e.dy ?? 0;
          const cotes = [[dx, dy], [-dx - e.l, dy], [-e.l / 2, dy - e.h / 2 - 15], [-e.l / 2, dy + e.h / 2 + 15], [-6, dy - e.h / 2 - 15], [-6, dy + e.h / 2 + 15]];
          const touche = (g, r, m) => g[0] < r[2] + m && g[0] + e.l > r[0] - m && g[1] < r[3] + m / 5 && g[1] + e.h > r[1] - m / 5;
          const place = (n) => [x + cotes[n][0], y - e.h / 2 + cotes[n][1]];
          const seule = (g) => !prises.some((r) => touche(g, r, 10));
          const dedans = (g) => !gene.some((r) => touche(g, r, 0)) && g[0] + e.l < innerWidth - 8 && g[0] > 4;
          // on garde le côté déjà choisi tant qu'il convient, pour que les noms ne sautent pas
          e.cote ??= 0;
          if (o && e.souple && !(seule(place(e.cote)) && dedans(place(e.cote)))) {
            const n = cotes.findIndex((_, c) => seule(place(c)) && dedans(place(c)));
            if (n >= 0) { e.cote = n; e.vu = 0; }
          }
          const boite = place(e.cote);
          if (o && !(dedans(boite) && (e.toujours || seule(boite)))) o = 0;
          if (o) prises.push([boite[0], boite[1], boite[0] + e.l, boite[1] + e.h]);
          e.el.style.transform = `translate(${boite[0].toFixed(1)}px, ${boite[1].toFixed(1)}px)`;
        }
        e.vu = (e.vu ?? 0) + (o - (e.vu ?? 0)) * 0.18;
        e.el.style.opacity = e.vu < 0.02 ? 0 : e.vu.toFixed(2);
      }
    }
    tailles = false;
  }

  let enMarche = false;
  function demarrer() {
    if (enMarche) return;
    enMarche = true;
    avant = performance.now();
    requestAnimationFrame(image);
  }
  addEventListener("resize", taille);
  document.addEventListener("visibilitychange", () => { avant = performance.now(); });
  toile.addEventListener("webglcontextlost", (e) => { e.preventDefault(); enMarche = false; document.documentElement.classList.add("sans-3d"); });

  moteur.signes(dessinerSignes());
  taille();

  return {
    charger, cadrer, etiqueter,
    decadrer(nom) { if (cadres[nom]) cadres[nom].choisi = false; placer(); }, demarrer, scenes, infos,
    avancer, // pour les photos : avance le temps à la main
    commencer() {
      mesurer();
      f = but;
      if (but > 0.3) naissance = 1;
      commence = true;
      for (const n in vues) Object.assign(vues[n], { oeil: [...poses[n].oeil], cible: [...poses[n].cible] });
    },
    /** État d'un groupe : [éclat, mise en avant, taille, hauteur], 1 = normal. */
    allumer(nom, fn) {
      const s = scenes[nom];
      if (!s) return;
      for (let g = 0; g < 2048; g++) {
        const v = fn(g);
        for (let k = 0; k < 4; k++) s.valeurs[g * 4 + k] = borne(Math.round((v?.[k] ?? 1) * 63.75), 0, 255);
      }
      s.change = true;
    },
    seuil(v) { seuilBut = v; },
    balayer(x, vu) { balai = [x, vu]; },
    /** Une lampe au-dessus de la ville, là où passe la souris. */
    eclairer(place) { lampe.but = [...(place ?? lampe.but.slice(0, 2)), lampe.but[2], place ? 1 : 0]; },
    /** Où la souris touche le sol (y = 0) ; rien au-dessus de l'horizon. */
    auSol([x, y]) {
      const { repere: r, champ, decalage: d, oeil: o } = dernier;
      const a = (x - d[0]) * champ[0], b = (y - d[1]) * champ[1];
      const v = [0, 1, 2].map((n) => r[n] * a + r[3 + n] * b - r[6 + n]);
      if (v[1] > -0.01) return null;
      const k = -o[1] / v[1];
      return k > 130 ? null : [o[0] + v[0] * k, o[2] + v[2] * k];
    },
    tendre(scene, liste, { globe: g = false } = {}) {
      fils.scene = scene;
      fils.liste = liste;
      fils.globe = g;
      moteur.tendre(liste);
    },
    versPays(lon, lat) { globe.butLon = (lon * Math.PI) / 180; globe.butLat = (lat * Math.PI) / 180; },
    /** Donne une autre forme à une scène : ses points s'envolent de l'une vers l'autre. */
    changer(nom, vers) {
      if (!scenes[vers] || scenes[nom] === scenes[vers]) return;
      mue = scenes[nom] ? { nom, de: scenes[nom], k: 0 } : null;
      scenes[nom] = scenes[vers];
    },
    viserArbre,
    allerEtage(n) { etage = n; viserEtage(); },
    pre: moteur.pre,
    surImage: (fn) => surImage.push(fn),
    surClic: (fn) => surClic.push(fn),
    surSurvol: (fn) => surSurvol.push(fn),
    /** Le point le plus proche du doigt ou de la souris, parmi une liste de places. */
    viser([x, y], places, portee = 0.05) {
      let mieux = null, d = portee;
      places.forEach((p, i) => {
        if (!p) return;
        const [a, b, w] = projeter(dernier.vue, dernier.proj, p, dernier.decalage);
        if (w < 1) return;
        const e = Math.hypot((a - x) * (innerWidth / innerHeight), b - y);
        if (e < d) { d = e; mieux = i; }
      });
      return mieux;
    },
    ecrire(nom, mot, options) {
      const s = sceneMot(mot, options);
      if (scenes[nom]) moteur.oublier(scenes[nom]);
      scenes[nom] = moteur.envoyer(s);
      infos[nom] = { taille: s.taille };
      placer();
    },
    scene: sceneIci,
    pose: () => poseIci,
    surPose: (fn) => surPose.push(fn),
    /** Part des points vraiment dessinée : les phrases « un point pour… » en dépendent. */
    surNombre(fn) { surNombre.push(fn); fn(nombre / N); },
    quandScene(nom, fn) { quandScene.set(nom, [...(quandScene.get(nom) ?? []), fn]); },
    CIEL,
  };
}

const melerCiel = (a, b, t) => ({
  zenith: melange3(a.zenith, b.zenith, t), horizon: melange3(a.horizon, b.horizon, t), lueur: melange3(a.lueur, b.lueur, t),
  abysse: melange3(a.abysse, b.abysse, t), nuee: melange3(a.nuee, b.nuee, t), astre: a.astre.map((v, i) => melange(v, b.astre[i], t)),
  mer: melange(a.mer, b.mer, t), ligne: 0,
});

function tournerAutour(oeil, cible, az, el) {
  const d = [oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]];
  const r = Math.hypot(...d);
  const a = Math.atan2(d[0], d[2]) + az;
  const e = borne(Math.asin(d[1] / r) + el, -1.35, 1.35);
  return [cible[0] + Math.sin(a) * Math.cos(e) * r, cible[1] + Math.sin(e) * r, cible[2] + Math.cos(a) * Math.cos(e) * r];
}
