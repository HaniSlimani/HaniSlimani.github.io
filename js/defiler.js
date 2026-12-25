// Les démonstrations se chargent pendant qu'on défile : la page peut changer de
// hauteur en route. On vérifie donc l'arrivée, et on corrige si besoin.

const position = (el) => {
  if (!el) return 0;
  const marge = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const y = el.getBoundingClientRect().top + window.scrollY - marge;
  return Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
};

/** Surveille un défilement déjà lancé vers el (null = le haut de la page). */
export function surveiller(el, essais = 4) {
  if (!("onscrollend" in window)) return;
  const fin = new AbortController();
  const options = { signal: fin.signal, passive: true };
  // si le visiteur reprend la main, on le laisse faire
  for (const geste of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(geste, () => fin.abort(), options);
  window.addEventListener("scrollend", () => {
    if (Math.abs(window.scrollY - position(el)) < 4 || essais <= 0) {
      fin.abort();
      return;
    }
    essais -= 1;
    window.scrollTo({ top: position(el) });
  }, options);
}

export function allerVers(el) {
  window.scrollTo({ top: position(el) });
  surveiller(el);
}
