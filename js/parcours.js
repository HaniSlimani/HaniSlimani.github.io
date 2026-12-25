// La frise, les semaines, le tableau des outils et la liste des projets de licence

import { COLONNES, ETAPES_CIEL, FRISE, INDEX, OUTILS, SEMAINES } from "./contenus.js";
import { etapes } from "./monde.js";
import { selonLangue } from "./textes.js";

const JOURS = [["L", "M", "M", "J", "V"], ["M", "T", "W", "T", "F"]];
const LIEUX = [["université", "entreprise"], ["university", "company"]];
const liens = () => etapes().slice(1).map((b, n) => {
  const a = etapes()[n];
  return { debut: a.slice(0, 3), milieu: [0, 1, 2].map((k) => (a[k] + b[k]) / 2), fin: b.slice(0, 3), couleur: [1, 0.82, 0.52], eclat: 0.9, phase: n * 0.3, vitesse: 0.16, epaisseur: 0.045 };
});
const creer = (balise, classe, texte) => {
  const el = document.createElement(balise);
  if (classe) el.className = classe;
  if (texte !== undefined) el.textContent = texte;
  return el;
};

export function demarrerParcours(monde) {
  const frise = document.getElementById("frise");
  const semaines = document.getElementById("semaines");
  const matrice = document.getElementById("matrice");
  const index = document.getElementById("index");

  let nommer = () => {};
  selonLangue((langue) => {
    const i = langue === "en" ? 1 : 0;

    const annees = creer("div", "rang annees");
    const reglure = creer("div", "piste");
    [[0, 2023], [4, 2024], [16, 2025], [28, 2026], [40, 2027], [52, 2028]].forEach(([mois, annee]) => {
      const s = creer("span", "", annee);
      s.style.setProperty("--de", mois);
      reglure.append(s);
    });
    annees.append(creer("div"), reglure);
    frise.replaceChildren(annees, ...FRISE.map((f) => {
      const rang = creer("div", "rang");
      const quoi = creer("div", "quoi");
      quoi.append(creer("b", "", f.nom[i]), creer("small", "", f.ou[i]));
      const piste = creer("div", "piste");
      const duree = creer("div", `duree ${f.classe ?? ""}`, f.dans?.[i] ?? "");
      duree.style.setProperty("--de", f.de);
      duree.style.setProperty("--a", f.a);
      piste.append(duree);
      rang.append(quoi, piste);
      return rang;
    }));

    semaines.replaceChildren(...SEMAINES.map((s) => {
      const div = creer("div", "semaine");
      const jours = creer("div", "jours");
      s.jours.forEach((e, k) => {
        const c = creer("span", `case${e ? " entreprise" : ""}`, JOURS[i][k]);
        c.title = LIEUX[i][e];
        jours.append(c);
      });
      div.append(creer("span", "", s.quand[i]), jours);
      return div;
    }));

    const tete = creer("tr");
    tete.append(creer("td"), ...COLONNES.map((c) => {
      const th = creer("th", "", c[i]);
      th.scope = "col";
      return th;
    }));
    const thead = creer("thead");
    thead.append(tete);
    const corps = creer("tbody");
    corps.append(...OUTILS.map((o) => {
      const tr = creer("tr");
      const th = creer("th", "", o.nom[i]);
      th.scope = "row";
      tr.append(th, ...o.ou.map((oui) => {
        const td = creer("td");
        if (oui) td.append(creer("i"), creer("span", "invisible", i ? "yes" : "oui"));
        return td;
      }));
      return tr;
    }));
    matrice.replaceChildren(thead, corps);

    nommer = () => monde?.etiqueter("parcours", ETAPES_CIEL.map((e, n) => ({
      p: etapes()[n].slice(0, 3), classe: `etape${n === ETAPES_CIEL.length - 1 ? " libre" : ""}`, dx: 16, dy: 34, toujours: true, poses: ["parcours"],
      html: `<b>${e.quand[i]}</b>${e.quoi[i]}`,
    })));
    nommer();

    index.replaceChildren(...INDEX.filter((p) => !p.ancre).map((p) => {
      const li = creer("li");
      const a = creer(p.depot ? "a" : "div");
      if (p.depot) a.href = `https://github.com/HaniSlimani/${p.depot}`;
      a.append(creer("b", "", p.titre[i]), creer("span", "", p.texte[i]), creer("span", "", p.outils));
      li.append(a);
      return li;
    }));
  });
  monde?.quandScene("parcours", () => {
    nommer();
    monde.tendre("parcours", liens());
  });
}
