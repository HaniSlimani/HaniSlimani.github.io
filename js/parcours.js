// Le parcours : les études et les emplois, en étoiles

import { ETAPES_CIEL } from "./contenus.js";
import { etapes } from "./monde.js";
import { selonLangue } from "./textes.js";

function liens() {
  const places = etapes();
  return ETAPES_CIEL.flatMap((e, n) => e.vers.map((v, k) => {
    const [a, b] = [places[n], places[v]];
    const discret = e.emploi || ETAPES_CIEL[v].emploi;
    return { debut: a.slice(0, 3), milieu: [0, 1, 2].map((c) => (a[c] + b[c]) / 2), fin: b.slice(0, 3), couleur: discret ? [0.62, 0.78, 1] : [1, 0.82, 0.52], eclat: discret ? 0.5 : 0.95, phase: n * 0.23 + k * 0.4, vitesse: 0.16, epaisseur: discret ? 0.034 : 0.05 };
  }));
}

export function demarrerParcours(monde, pour) {
  let i = 0;
  // la même chose en texte, pour un lecteur d'écran ou un appareil sans 3D
  selonLangue((langue) => {
    i = langue === "en" ? 1 : 0;
    document.getElementById("etapes-ecrites").replaceChildren(...ETAPES_CIEL.map((e) => {
      const li = document.createElement("li");
      li.innerHTML = `<b>${e.quand[i]}</b> ${e.quoi[i]} <small>${e.plus[i]}</small>`;
      if (e.emploi) li.className = "emploi";
      return li;
    }));
  });
  if (!monde) return;
  const nommer = () => monde.etiqueter("parcours", ETAPES_CIEL.map((e, n) => ({
    p: etapes()[n].slice(0, 3), classe: `etape${e.libre ? " libre" : e.emploi ? " emploi" : ""}`, dx: 18, dy: 30, toujours: true,
    html: `<b>${e.quand[i]}</b>${e.quoi[i]}<small>${e.libre && pour ? `${pour}${i ? "?" : " ?"}` : e.plus[i]}</small>`,
  })));
  selonLangue(nommer);
  monde.quandScene("parcours", () => {
    nommer();
    monde.tendre("parcours", liens());
  });
}
