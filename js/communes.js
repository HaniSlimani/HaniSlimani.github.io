// Les communes d'Île-de-France : leurs contours (TopoJSON, Lambert 93) et leurs prix.

const X0 = 652300, Y0 = 6862300;      // le centre de Paris
export const KM = 1.15;               // 1 km sur le terrain = 1,15 dans la scène

/** Pierrefitte-sur-Seine a rejoint Saint-Denis en 2025 : ses ventes de 2024 aussi. */
export const codeActuel = (code) => (code === "93059" ? "93066" : code);

export function aire(p) {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return s / 2;
}

const nomCourt = (nom) => nom.replace(" Arrondissement", "").replace(/^Paris /, "Paris\u00a0");

export function lireCommunes(topo) {
  const { scale: [kx, ky], translate: [tx, ty] } = topo.transform;
  const arcs = topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [((x * kx + tx - X0) / 1000) * KM, (-(y * ky + ty - Y0) / 1000) * KM];
    });
  });
  const objet = Object.values(topo.objects)[0];
  return objet.geometries.map((g, id) => {
    const polygones = (g.type === "Polygon" ? [g.arcs] : g.arcs).map((anneaux) => anneaux.map((indices) => {
      const points = [];
      for (const i of indices) {
        const arc = i < 0 ? [...arcs[~i]].reverse() : arcs[i];
        points.push(...(points.length ? arc.slice(1) : arc));
      }
      points.pop();
      return points;
    }));
    const [grand] = [...polygones].sort((a, b) => Math.abs(aire(b[0])) - Math.abs(aire(a[0])));
    let cx = 0, cz = 0, total = 0;
    for (let i = 0, p = grand[0], j = p.length - 1; i < p.length; j = i++) {
      const f = p[j][0] * p[i][1] - p[i][0] * p[j][1];
      cx += (p[j][0] + p[i][0]) * f;
      cz += (p[j][1] + p[i][1]) * f;
      total += f;
    }
    return {
      id, code: g.properties.code, nom: nomCourt(g.properties.nom), polygones,
      centre: [cx / (3 * total), cz / (3 * total)],
      rayon: Math.sqrt(polygones.reduce((s, q) => s + Math.abs(aire(q[0])), 0) / Math.PI),
    };
  });
}

/** rues.bin (voir construction/rues.py) : chaque rue est un trait [x1, z1, x2, z2] dans la scène. */
export function lireRues(bits) {
  const b = new Uint8Array(bits).buffer;
  const [paris, axes, seine] = new Uint32Array(b, 0, 3);
  const n = paris + axes + seine;
  const brut = new Int16Array(b, 12, n * 4), grande = new Uint8Array(b, 12 + n * 8, n);
  const traits = Float32Array.from(brut, (v, i) => v * 0.0025 * KM * (i & 1 ? -1 : 1));
  return { traits, grande, paris, axes, seine };
}

/** Un quadrillage pour retrouver vite la commune d'un point. */
export function chercheur(communes, pas = 2) {
  const cases = new Map();
  for (const c of communes) {
    const xs = [], zs = [];
    for (const p of c.polygones) for (const [x, z] of p[0]) { xs.push(x); zs.push(z); }
    const [a, b, d, e] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map((v) => Math.floor(v / pas));
    for (let i = a; i <= b; i++) for (let j = d; j <= e; j++) cases.set(`${i} ${j}`, [...(cases.get(`${i} ${j}`) ?? []), c]);
  }
  return (x, z) => (cases.get(`${Math.floor(x / pas)} ${Math.floor(z / pas)}`) ?? []).find((c) => c.polygones.some((p) => dedans(p, x, z))) ?? null;
}

/** Le tour de la commune en 64 traits au plus, à la forme attendue par le moteur. */
export function contour(commune, max = 64) {
  const anneaux = commune.polygones.map((p) => p[0]).sort((a, b) => Math.abs(aire(b)) - Math.abs(aire(a)));
  const points = anneaux[0];
  const pas = Math.max(1, Math.ceil(points.length / max));
  const garde = points.filter((_, i) => i % pas === 0);
  const mettre = ([x, z]) => [x, 0.02, z];
  return garde.map((a, i) => {
    const b = garde[(i + 1) % garde.length];
    return { debut: mettre(a), milieu: mettre([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), fin: mettre(b), phase: 9, vitesse: 0, couleur: [1, 0.93, 0.80], eclat: Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.42, epaisseur: 0.013 };
  });
}

/** Un point est-il dans la commune ? (nombre de bords traversés) */
export function dedans(polygone, x, z) {
  let ok = false;
  for (const anneau of polygone) {
    for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
      const [xi, zi] = anneau[i], [xj, zj] = anneau[j];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ok = !ok;
    }
  }
  return ok;
}
