// Le peu de géométrie dont la caméra a besoin (matrices en colonnes, comme WebGL)

export const melange = (a, b, t) => a + (b - a) * t;
export const borne = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
export const douce = (x) => { const t = borne(x); return t * t * (3 - 2 * t); };
export const melange3 = (a, b, t) => [melange(a[0], b[0], t), melange(a[1], b[1], t), melange(a[2], b[2], t)];

const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norme = (a) => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function perspective(champ, rapport, pres = 0.05, loin = 400) {
  const f = 1 / Math.tan(champ / 2);
  const m = new Float32Array(16);
  m[0] = f / rapport;
  m[5] = f;
  m[10] = (loin + pres) / (pres - loin);
  m[11] = -1;
  m[14] = (2 * loin * pres) / (pres - loin);
  return m;
}

/** Vue depuis `oeil` vers `cible` ; repere = axes de la caméra dans le monde. */
export function regarder(oeil, cible) {
  const z = norme(moins(oeil, cible));
  const x = norme(croix([0, 1, 0], z));
  const y = croix(z, x);
  const vue = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -point(x, oeil), -point(y, oeil), -point(z, oeil), 1]);
  return { vue, repere: new Float32Array([...x, ...y, ...z]) };
}

/** Rotation du globe : amène une longitude et une latitude face à l'axe z. */
export function tourner(lon, lat) {
  const [c, s, k, r] = [Math.cos(lon), Math.sin(lon), Math.cos(lat), Math.sin(lat)];
  return new Float32Array([c, -r * s, k * s, 0, k, r, -s, -r * c, k * c]);
}

export function projeter(vue, proj, p, decalage = [0, 0]) {
  const v = [0, 1, 2, 3].map((i) => vue[i] * p[0] + vue[4 + i] * p[1] + vue[8 + i] * p[2] + vue[12 + i]);
  const w = -v[2];
  return [(proj[0] * v[0]) / w + decalage[0], (proj[5] * v[1]) / w + decalage[1], w];
}

/** Hasard reproductible : le même site pour tout le monde. */
export function hasard(graine = 7) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const cloche = (h) => Math.sqrt(-2 * Math.log(h() + 1e-9)) * Math.cos(6.28318 * h());
