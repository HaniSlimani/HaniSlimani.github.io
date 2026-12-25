// Ctrl+K : aller n'importe où dans le site, y compris à un film ou à une commune

import { PROJETS } from "./contenus.js";
import { allerVers } from "./defiler.js";
import { simplifier } from "./donnees.js";
import { langue } from "./textes.js";

export function demarrerPalette({ communes, films, actions }) {
  const boite = document.getElementById("palette");
  const champ = document.getElementById("saisie-palette");
  const liste = document.getElementById("liste-palette");
  let choix = [];
  let active = 0;

  // un outil s'ouvre sur son écran entier, pas au ras de son panneau
  const aller = (id) => () => {
    const el = document.getElementById(id);
    allerVers(el.closest(".ecran") && el.classList.contains("panneau") ? el.closest(".ecran") : el);
  };
  const commandes = () => {
    const i = langue === "en" ? 1 : 0;
    const genre = [["Section", "Projet", "Code", "Action", "Commune", "Film"], ["Section", "Project", "Code", "Action", "Town", "Film"]][i];
    return [
      ...PROJETS.filter((p) => p.ancre).map((p) => ({ nom: p.nom[i], genre: genre[1], faire: aller(p.ancre) })),
      { nom: ["Compétences", "Skills"][i], genre: genre[0], faire: aller("competences") },
      { nom: ["Parcours", "Background"][i], genre: genre[0], faire: aller("parcours") },
      { nom: ["Langues", "Languages"][i], genre: genre[0], faire: aller("langues") },
      { nom: ["Rythme d'alternance", "Apprenticeship schedule"][i], genre: genre[0], faire: aller("rythme") },
      { nom: "Contact", genre: genre[0], faire: aller("contact") },
      { nom: ["Copier mon adresse mail", "Copy my email address"][i], genre: genre[3], faire: actions.copierAdresse },
      { nom: ["Read this site in English", "Lire ce site en français"][i], genre: genre[3], faire: actions.langue },
      { nom: ["L'essentiel en 30 secondes", "The essentials in 30 seconds"][i], genre: genre[3], faire: actions.bref },
      ...PROJETS.filter((p) => p.depot).map((p) => ({ nom: p.depot, genre: genre[2], faire: () => { location.href = `https://github.com/HaniSlimani/${p.depot}`; } })),
    ].map((c) => ({ ...c, genres: genre }));
  };

  function montrer() {
    liste.replaceChildren(...choix.map((c, i) => {
      const li = document.createElement("li");
      li.id = `commande-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === active));
      const nom = document.createElement("span");
      nom.textContent = c.nom;
      const genre = document.createElement("span");
      genre.textContent = c.genre;
      li.append(nom, genre);
      li.addEventListener("pointermove", () => {
        if (active === i) return;
        active = i;
        marquer();
      });
      li.addEventListener("click", () => lancer(i));
      return li;
    }));
    marquer();
  }
  function marquer() {
    [...liste.children].forEach((li, i) => li.setAttribute("aria-selected", String(i === active)));
    if (choix.length) champ.setAttribute("aria-activedescendant", `commande-${active}`);
    else champ.removeAttribute("aria-activedescendant");
    liste.children[active]?.scrollIntoView({ block: "nearest" });
  }
  function lancer(i) {
    const c = choix[i];
    if (!c) return;
    boite.close();
    // la fermeture rend le focus à la page, ce qui arrêterait le défilement
    setTimeout(c.faire, 50);
  }
  function filtrer() {
    const cle = simplifier(champ.value);
    const toutes = commandes();
    choix = cle ? toutes.filter((c) => simplifier(c.nom).includes(cle)) : toutes;
    if (champ.value.trim().length > 1) {
      const { genres } = toutes[0];
      choix.push(...(films()?.chercher(champ.value, 5) ?? []).map((f) => ({ nom: f.titre, genre: genres[5], faire: () => { aller("demo-films")(); films().prendre(f.i); } })));
      choix.push(...(communes()?.chercher(champ.value, 5) ?? []).map((c) => ({ nom: c.nom, genre: genres[4], faire: () => communes().allerA(c.code) })));
      // « pour ENGIE » : un lien qui ouvre le site sur le nom d'une entreprise
      const nom = champ.value.trim().match(/^(?:pour|for)\s+(.{2,24})$/i)?.[1];
      if (nom) choix.unshift({ nom: [`Copier un lien qui s'ouvre sur « ${nom} »`, `Copy a link that opens on “${nom}”`][langue === "en" ? 1 : 0], genre: genres[3], faire: () => actions.lienPour(nom) });
    }
    active = 0;
    montrer();
  }

  if (/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelector("#bouton-palette kbd").textContent = "⌘ K";

  function ouvrir() {
    if (boite.open) return;
    champ.value = "";
    filtrer();
    boite.showModal();
  }
  document.getElementById("bouton-palette").addEventListener("click", ouvrir);
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (boite.open) boite.close();
      else ouvrir();
    }
  });
  boite.addEventListener("click", (e) => {
    if (e.target === boite) boite.close();
  });
  champ.addEventListener("input", filtrer);
  champ.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!choix.length) return;
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + choix.length) % choix.length;
      marquer();
    } else if (e.key === "Enter") {
      e.preventDefault();
      lancer(active);
    }
  });
}
