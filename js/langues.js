// Mes langues : un bonjour s'écrit dans le ciel, et ses points s'envolent vers le suivant

import { LANGUES } from "./contenus.js";
import { dessinerTrace, lettres, places } from "./scenes.js";
import { langue, selonLangue } from "./textes.js";

const DUREE = 5.5; // secondes par langue, tant que personne n'a choisi

/** Ce dont la scène a besoin pour écrire un mot : quelques milliers de places prises dans ses lettres. */
function mesurer({ trace, bonjour, teinte }) {
  const m = trace ? places(dessinerTrace(trace)) : lettres(bonjour, { graisse: 430 });
  return { dedans: Int16Array.from(m.dedans), bords: Int16Array.from(m.bords), boite: [m.g, m.d, m.h, m.b], teinte };
}

export function demarrerLangues(monde) {
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let active = 0, temps = 0, choisi = false, voix = 0;
  const boutons = LANGUES.map((l, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.setProperty("--teinte", `rgb(${l.teinte.map((v) => Math.round(255 * Math.pow(v, 1 / 2.2))).join(" ")})`);
    b.append(document.createElement("b"), document.createElement("span"), document.createElement("small"));
    b.lastChild.textContent = l.bonjour;
    b.lastChild.lang = l.code;
    b.addEventListener("click", () => { choisi = true; dire(n); });
    document.getElementById("liste-langues").append(b);
    return b;
  });
  selonLangue(() => boutons.forEach((b, n) => {
    const i = langue === "en" ? 1 : 0;
    b.children[0].textContent = LANGUES[n].nom[i];
    b.children[1].textContent = LANGUES[n].niveau[i];
  }));
  function dire(n) {
    temps = 0;
    active = n;
    boutons.forEach((b, k) => { b.setAttribute("aria-pressed", String(k === n)); b.style.setProperty("--part", 0); });
    if (!monde?.scenes[`parole-${n}`]) return;
    monde.changer("langues", `parole-${n}`);
    voix = 1;
  }
  dire(0);
  if (!monde) return;

  monde.quandScene("langues", () => { voix = 1; });
  monde.surImage((dt) => {
    if (monde.scene() !== "langues") return;
    // la voix retombe après chaque mot
    if (voix > 0) {
      voix = Math.max(voix - dt / 3.2, 0);
      monde.allumer("langues", (g) => (g === 1 ? [1, 1.12 + 1.5 * Math.sin(Math.PI * Math.min((1 - voix) * 1.15, 1)) * voix] : null));
    }
    if (choisi || calme.matches || !monde.scenes[`parole-${LANGUES.length - 1}`]) return;
    temps += dt;
    boutons[active].style.setProperty("--part", Math.min(temps / DUREE, 1).toFixed(3));
    if (temps > DUREE) dire((active + 1) % LANGUES.length);
  });
}

/** Prépare les quatre mots l'un après l'autre ; le premier suffit pour montrer la scène. */
export async function chargerLangues(monde) {
  for (const [n, l] of LANGUES.entries()) {
    await monde.charger(`parole-${n}`, () => mesurer(l), "parole");
    if (!n) monde.changer("langues", "parole-0");
  }
}
