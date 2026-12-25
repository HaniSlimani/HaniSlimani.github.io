// Loups et moutons : les règles de Pred_Prey.py, mon projet de licence en Python.
// Une grille, quatre voisins par case, un tour pour les moutons puis un pour les loups.

import { nombre, selonLangue, t } from "./textes.js";

const VIDE = 0;
const MOUTON = 1;
const LOUP = -1;
const OBSTACLE = -2;
// mêmes proportions que la grille d'origine : 250 moutons, 50 loups et 50 obstacles sur 45 × 55
const PART = { mouton: 250 / 2475, loup: 50 / 2475, obstacle: 50 / 2475 };

export function creerMonde(lignes, colonnes, hasard = Math.random) {
  const cases = new Int8Array(lignes * colonnes);
  let moutons = [];
  let loups = [];
  const entier = (n) => Math.floor(hasard() * n);

  function voisines(c, pourLoup) {
    const l = Math.floor(c / colonnes);
    const k = c % colonnes;
    const libre = (v) => (pourLoup ? cases[v] >= 0 : cases[v] === VIDE); // un loup peut aller sur un mouton
    const r = [];
    if (l > 0 && libre(c - colonnes)) r.push(c - colonnes);
    if (k > 0 && libre(c - 1)) r.push(c - 1);
    if (l < lignes - 1 && libre(c + colonnes)) r.push(c + colonnes);
    if (k < colonnes - 1 && libre(c + 1)) r.push(c + 1);
    return r;
  }
  const auHasard = (liste) => liste[entier(liste.length)];

  function semer(regles) {
    cases.fill(VIDE);
    moutons = [];
    loups = [];
    const poser = (nb, valeur, fn) => {
      for (let n = Math.round(nb * cases.length); n > 0;) {
        const c = entier(cases.length);
        if (cases[c] !== VIDE) continue;
        cases[c] = valeur;
        fn?.(c);
        n -= 1;
      }
    };
    poser(PART.mouton, MOUTON, (c) => moutons.push({ c, age: entier(regles.mouton) }));
    poser(PART.loup, LOUP, (c) => loups.push({ c, age: entier(regles.loup), faim: entier(regles.faim) }));
    poser(PART.obstacle, OBSTACLE);
  }

  function avancer({ mouton, loup, faim }) {
    const nes = [];
    for (const m of moutons) {
      const v = voisines(m.c, false);
      if (!v.length) {
        if (m.age < mouton - 1) m.age += 1;
        continue;
      }
      cases[m.c] = VIDE;
      m.c = auHasard(v);
      cases[m.c] = MOUTON;
      if (m.age >= mouton - 1) {
        const place = voisines(m.c, false);
        if (place.length) {
          const c = auHasard(place);
          cases[c] = MOUTON;
          nes.push({ c, age: 0 });
          m.age = 0;
        }
      } else m.age += 1;
    }
    moutons.push(...nes);

    const manges = new Set();
    const louveteaux = [];
    const morts = new Set();
    for (const l of loups) {
      const v = voisines(l.c, true);
      let repas = false;
      if (v.length) {
        const c = auHasard(v);
        if (cases[c] === MOUTON) {
          repas = true;
          manges.add(c);
        }
        cases[l.c] = VIDE;
        l.c = c;
        cases[c] = LOUP;
        if (l.age >= loup - 1) {
          const place = voisines(l.c, true);
          if (place.length) {
            const n = auHasard(place);
            // dans la version Python, ce mouton restait dans la liste : corrigé ici
            if (cases[n] === MOUTON) manges.add(n);
            cases[n] = LOUP;
            louveteaux.push({ c: n, age: 0, faim: l.faim });
            l.age = 0;
          }
        } else l.age += 1;
      } else if (l.age < loup - 1) l.age += 1;

      if (repas) l.faim = 0;
      else if (l.faim >= faim - 1) {
        cases[l.c] = VIDE;
        morts.add(l);
      } else l.faim += 1;
    }
    if (manges.size) moutons = moutons.filter((m) => !manges.has(m.c));
    loups = loups.filter((l) => !morts.has(l)).concat(louveteaux);
  }

  return { cases, semer, avancer, compte: () => [moutons.length, loups.length] };
}

export function demarrerLoups(monde) {
  const el = (id) => document.getElementById(id);
  const courbe = el("courbe-loups");
  const bouton = el("marche");
  const etat = el("etat-loups");
  const reglages = { mouton: el("regle-mouton"), loup: el("regle-loup"), faim: el("regle-faim") };
  const regles = () => Object.fromEntries(Object.entries(reglages).map(([k, r]) => [k, Number(r.value)]));
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUREE = 320; // tours visibles sur la courbe
  const ENCRE = { mouton: "#fff4df", loup: "#ff5b3d", texte: "#eef3fa" };

  const COTE = monde?.pre.l ?? 80;
  const pre = creerMonde(COTE, COTE);
  let histoire = [];
  let tour = 0;
  let enMarche = !calme;
  let horloge = 0;

  // la prairie affichée suit la grille en douceur : une bête ne saute pas d'une case à l'autre
  const vu = new Float32Array(COTE * COTE * 2);
  const image = new Uint8Array(COTE * COTE * 4);
  function peindre(dt) {
    const vite = 1 - Math.exp(-dt * 11);
    for (let c = 0; c < pre.cases.length; c++) {
      const v = pre.cases[c];
      vu[c * 2] += ((v === MOUTON ? 1 : 0) - vu[c * 2]) * vite;
      vu[c * 2 + 1] += ((v === LOUP ? 1 : 0) - vu[c * 2 + 1]) * vite;
      image[c * 4] = vu[c * 2] * 255;
      image[c * 4 + 1] = vu[c * 2 + 1] * 255;
      image[c * 4 + 2] = v === OBSTACLE ? 255 : 0;
      image[c * 4 + 3] = 255;
    }
    monde?.pre.envoyer(image);
  }

  function recommencer(avance = 0) {
    pre.semer(regles());
    histoire = [pre.compte()];
    tour = 0;
    for (let i = 0; i < avance; i++) pas();
    dessiner();
  }
  function pas() {
    pre.avancer(regles());
    tour += 1;
    histoire.push(pre.compte());
    if (histoire.length > DUREE) histoire.shift();
  }

  function dessiner() {
    const l = courbe.parentElement.clientWidth - 2 * parseFloat(getComputedStyle(courbe.parentElement).paddingLeft);
    if (!(l > 0) || !histoire.length) return;
    const h = 116;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    courbe.width = Math.round(l * dpr);
    courbe.height = Math.round(h * dpr);
    courbe.style.height = `${h}px`;
    const y = courbe.getContext("2d");
    y.setTransform(dpr, 0, 0, dpr, 0, 0);
    const max = Math.max(...histoire.flat(), 10);
    const droite = l - 118;
    const tracer = (k, teinte, nom) => {
      y.strokeStyle = teinte;
      y.lineWidth = 2;
      y.lineJoin = "round";
      y.beginPath();
      histoire.forEach((p, i) => {
        const px = (i / (DUREE - 1)) * droite;
        const py = h - 6 - (p[k] / max) * (h - 16);
        if (i) y.lineTo(px, py);
        else y.moveTo(px, py);
      });
      y.stroke();
      return [((histoire.length - 1) / (DUREE - 1)) * droite, h - 6 - (histoire.at(-1)[k] / max) * (h - 16), teinte, `${nom} ${nombre(histoire.at(-1)[k])}`];
    };
    const bouts = [tracer(0, ENCRE.mouton, t("moutons")), tracer(1, ENCRE.loup, t("loups"))];
    // les deux noms au bout des courbes, sans se chevaucher
    const [a, b] = bouts;
    if (Math.abs(a[1] - b[1]) < 18) {
      const milieu = Math.min(Math.max((a[1] + b[1]) / 2, 12), h - 12);
      const sens = a[1] <= b[1] ? 1 : -1;
      a[1] = milieu - sens * 9;
      b[1] = milieu + sens * 9;
    }
    for (const [px, py, teinte, texte] of bouts) {
      y.fillStyle = teinte;
      y.beginPath();
      y.arc(px + 9, py, 4.5, 0, 6.29);
      y.fill();
      y.fillStyle = ENCRE.texte;
      y.font = '500 13.5px "Hanken Grotesk", sans-serif';
      y.textBaseline = "middle";
      y.fillText(texte, px + 20, Math.min(Math.max(py, 8), h - 8) + 1);
    }
    const [m, loups] = histoire.at(-1);
    etat.textContent = t(!loups ? "plus-de-loups" : !m ? "plus-de-moutons" : "tour", { n: nombre(tour) });
  }

  const nommer = () => {
    bouton.dataset.t = enMarche ? "pause" : "lancer";
    bouton.textContent = t(bouton.dataset.t);
  };
  function battre(dt, visible) {
    if (visible && enMarche) {
      horloge += dt;
      if (horloge > 0.13) {
        horloge = 0;
        if (histoire.at(-1)[1]) pas();
        else { enMarche = false; nommer(); }
        dessiner();
      }
    }
    if (visible) peindre(dt);
  }
  bouton.addEventListener("click", () => {
    if (!enMarche && !histoire.at(-1)[1]) recommencer();
    enMarche = !enMarche;
    nommer();
  });
  el("semer").addEventListener("click", () => {
    recommencer();
    enMarche = true;
    nommer();
  });
  for (const [k, r] of Object.entries(reglages)) {
    const ecrire = () => { el(`valeur-${k}`).textContent = t(r.value === "1" ? "un-tour" : "tours", { n: r.value }); };
    r.addEventListener("input", ecrire);
    selonLangue(ecrire);
  }
  recommencer(60);
  peindre(9);
  if (monde) monde.surImage((dt, a, b) => battre(dt, a === "pre" || b === "pre"));
  else setInterval(() => battre(0.14, true), 140);
  new ResizeObserver(dessiner).observe(courbe.parentElement);
  document.fonts?.ready.then(dessiner);
  selonLangue(() => {
    nommer();
    dessiner();
  });
}
