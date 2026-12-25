// Petit message en bas de l'écran, et copie dans le presse papier

import { t } from "./textes.js";

const boite = document.getElementById("message");
let minuteur = 0;

export function dire(texte) {
  boite.textContent = texte;
  boite.classList.add("montre");
  clearTimeout(minuteur);
  minuteur = setTimeout(() => boite.classList.remove("montre"), 2600);
}

export async function copier(texte, confirmation, valeurs) {
  try {
    await navigator.clipboard.writeText(texte);
    dire(t(confirmation, valeurs));
  } catch (e) {
    dire(t("copie-refusee", { texte }));
  }
}
