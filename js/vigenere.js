// Vigenère, version 3 de mon programme Python : pour chaque longueur de clé, on
// décale chaque colonne de lettres jusqu'à ce qu'elle ressemble le plus au français.

import { nombre, selonLangue, t } from "./textes.js";

// fréquences des lettres en français, reprises de cryptanalyse_vigenere.py
const FRANCAIS = [
  0.09213, 0.01035, 0.03018, 0.03754, 0.17175, 0.01094, 0.01062, 0.01072, 0.07507, 0.00383, 0.00007, 0.06137, 0.0265,
  0.07031, 0.04914, 0.0237, 0.01016, 0.06609, 0.07817, 0.07374, 0.06356, 0.01645, 0.00001, 0.00407, 0.0023, 0.00123,
];
const TEXTE = "Une clé de cinq lettres se répète tout le long du message. Une lettre sur cinq subit donc le même décalage. "
  + "En découpant le texte en cinq colonnes, chaque colonne garde la forme du français : beaucoup de E, peu de W. "
  + "Il suffit d'essayer toutes les longueurs et tous les décalages, puis de garder ce qui ressemble le plus à notre langue. "
  + "Plus le message est long, plus la réponse est sûre.";

export const lettres = (texte) =>
  [...texte.normalize("NFD").toUpperCase().replace(/Œ/g, "OE").replace(/[^A-Z]/g, "")].map((l) => l.charCodeAt(0) - 65);
const enTexte = (l) => l.map((x) => String.fromCharCode(65 + x)).join("");
export const chiffrer = (clair, cle) => clair.map((x, i) => (x + cle[i % cle.length]) % 26);

function correlation(a, b) {
  const ma = a.reduce((s, x) => s + x, 0) / a.length;
  const mb = b.reduce((s, x) => s + x, 0) / b.length;
  let haut = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    haut += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? haut / Math.sqrt(da * db) : 0;
}

export function casser(chiffre) {
  const essais = [];
  for (let longueur = 1; longueur <= 20; longueur++) {
    const cle = [];
    let score = 0;
    for (let i = 0; i < longueur; i++) {
      const compte = new Array(26).fill(0);
      let n = 0;
      for (let j = i; j < chiffre.length; j += longueur) {
        compte[chiffre[j]] += 1;
        n += 1;
      }
      let meilleur = [-1, 0];
      for (let d = 0; d < 26; d++) {
        const c = n ? correlation(FRANCAIS.map((_, j) => compte[(j + d) % 26] / n), FRANCAIS) : 0;
        if (c > meilleur[0]) meilleur = [c, d];
      }
      score += meilleur[0];
      cle.push(meilleur[1]);
    }
    essais.push({ longueur, cle, score: score / longueur });
  }
  return essais;
}

export function demarrerVigenere(monde) {
  const clair = document.getElementById("clair");
  const cle = document.getElementById("cle");
  const sortie = document.getElementById("cryptogramme");
  const barres = document.getElementById("longueurs");
  const conclusion = document.getElementById("cle-trouvee");

  const colonnes = Array.from({ length: 20 }, (_, i) => {
    const d = document.createElement("div");
    d.innerHTML = `<i></i><span>${i + 1}</span>`;
    barres.append(d);
    return d;
  });

  // le mot en points ne se redessine que quand on le voit
  let trouvee = "";
  let ecrite = "";
  let minuteur = 0;
  function allumer(vite = false) {
    if (!monde || trouvee === ecrite) return;
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      if (trouvee === ecrite) return;
      ecrite = trouvee;
      monde.ecrire("cle", trouvee.slice(0, 20));
    }, vite ? 0 : 350);
  }
  monde?.quandScene("cle", () => allumer(true));

  function calculer() {
    const l = lettres(clair.value);
    const secret = lettres(cle.value);
    const chiffre = secret.length ? chiffrer(l, secret) : l;
    sortie.textContent = enTexte(chiffre).replace(/(.{5})/g, "$1 ");
    const essais = casser(chiffre);
    const gagnant = essais.reduce((a, b) => (b.score > a.score ? b : a));
    colonnes.forEach((d, i) => {
      const { score, longueur } = essais[i];
      d.firstChild.style.height = `${Math.max(score, 0) * 82}%`;
      d.classList.toggle("gagne", essais[i] === gagnant);
      d.title = `${longueur} : ${nombre(score, 2)}`;
    });
    const juste = enTexte(chiffrer(chiffre, gagnant.cle.map((x) => (26 - x) % 26))) === enTexte(l) && l.length > 0;
    trouvee = enTexte(gagnant.cle);
    conclusion.innerHTML = t(juste ? "cle-trouvee" : "cle-fausse", { cle: trouvee });
    allumer();
  }

  clair.value = TEXTE;
  let attente = 0;
  const bientot = () => {
    clearTimeout(attente);
    attente = setTimeout(calculer, 120);
  };
  clair.addEventListener("input", bientot);
  cle.addEventListener("input", bientot);
  selonLangue(calculer);
}
