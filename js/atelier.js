// Fabrique les scènes à part, pour que l'image ne saccade pas pendant ce temps.

import { codeActuel, lireCommunes, lireRues } from "./communes.js";
import * as S from "./scenes.js";
import * as P from "./scenes_parcours.js";

export const FABRIQUES = {
  films: ({ films, vecteurs }) => S.sceneFilms(films, vecteurs),
  paiements: (d) => S.sceneCarte(d),
  ville({ topo, lignes, rues }) {
    // toutes les ventes comptent pour la lumière ; la teinte suit le prix moyen pondéré par les ventes
    const communes = lireCommunes(topo);
    const par = new Map(communes.map((c) => [c.code, Object.assign(c, { ventes: 0, prix: 0 })]));
    for (const l of lignes) {
      const c = par.get(codeActuel(l.code));
      if (!c) continue;
      c.ventes += Number(l.nb_ventes);
      c.prix += Number(l.nb_ventes) * Number(l.prix_m2);
    }
    for (const c of communes) if (c.ventes) c.prix /= c.ventes;
    return S.sceneVille(communes, lireRues(rues));
  },
  terre: ({ bits, pays, noms }) => S.sceneTerre(bits, pays, noms),
  pre: () => S.scenePre(),
  parcours: ({ etapes }) => S.sceneParcours(etapes),
  arbre: () => P.sceneArbre(),
  parole: (d) => P.sceneParole(d),
  immeuble: (d) => P.sceneImmeuble(d),
  aube: () => S.sceneAube(),
};

if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data: { id, nom, donnees } }) => {
    try {
      const s = FABRIQUES[nom](donnees);
      self.postMessage({ id, s }, [s.pos.buffer, s.col.buffer, s.grp.buffer]);
    } catch (e) {
      self.postMessage({ id, erreur: String(e.stack || e) });
    }
  };
}
