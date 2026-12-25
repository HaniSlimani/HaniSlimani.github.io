// Un champ de recherche avec propositions, utilisable au clavier, à la souris
// et avec un lecteur d'écran. Sert pour les communes et pour les films.

/**
 * chercher(texte) → résultats ; ecrire(resultat) → [texte, précision] ; valider(resultat)
 */
export function brancherRecherche({ champ, liste, chercher, ecrire, valider }) {
  let trouves = [];
  let active = -1;

  function montrer() {
    liste.hidden = !trouves.length;
    champ.setAttribute("aria-expanded", String(!liste.hidden));
    liste.replaceChildren(...trouves.map((r, i) => {
      const li = document.createElement("li");
      li.id = `${liste.id}-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === active));
      li.append(...ecrire(r).map((texte) => {
        const s = document.createElement("span");
        s.textContent = texte;
        return s;
      }));
      li.addEventListener("pointerdown", (e) => {
        e.preventDefault(); // sinon le champ perd le focus avant le choix
        prendre(i);
      });
      return li;
    }));
    if (active >= 0) champ.setAttribute("aria-activedescendant", `${liste.id}-${active}`);
    else champ.removeAttribute("aria-activedescendant");
  }
  function fermer() {
    trouves = [];
    active = -1;
    montrer();
  }
  function prendre(i) {
    const r = trouves[i];
    if (r === undefined) return;
    fermer();
    valider(r);
  }

  champ.addEventListener("input", () => {
    trouves = chercher(champ.value);
    active = trouves.length ? 0 : -1;
    montrer();
  });
  champ.addEventListener("focus", () => champ.select());
  champ.addEventListener("blur", fermer);
  champ.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!trouves.length) return;
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + trouves.length) % trouves.length;
      montrer();
    } else if (e.key === "Enter" && trouves.length) {
      e.preventDefault();
      prendre(active);
    } else if (e.key === "Escape") {
      fermer();
    }
  });
}
