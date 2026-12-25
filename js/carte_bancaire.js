// La carte bancaire : une grille de points, un par paiement. Ici, ce qui est dessiné dessus.

export const CARTE = { l: 16, h: 10.09, y: 5.2, coin: 0.62, nx: 301, ny: 190 };
export const PAS = CARTE.l / CARTE.nx;

// les seize caractères du numéro : place de chacun dans la grille
export const NUMERO = Array.from({ length: 16 }, (_, n) => ({ x: 23 + n * 14 + Math.floor(n / 4) * 11, y: 92, l: 13, h: 22 }));

/** Les écritures et la puce, dessinées à raison d'un pixel par point : rouge = texte, vert = puce. */
export function dessinerCarte() {
  const c = document.createElement("canvas");
  c.width = CARTE.nx;
  c.height = CARTE.ny;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#000";
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#f00";
  x.font = '500 17px "Hanken Grotesk"';
  x.fillText("fraud-detection", 23, 33);
  x.font = '500 14px "Hanken Grotesk"';
  x.fillText("56 746 PAIEMENTS", 23, 163);
  x.fillText("09/13", 240, 163);
  // la puce et ses contacts
  x.fillStyle = "#0f0";
  x.beginPath();
  x.roundRect(24, 50, 38, 29, 5);
  x.fill();
  x.strokeStyle = "#000";
  x.lineWidth = 1.4;
  x.beginPath();
  x.roundRect(37, 57, 12, 15, 3);
  for (const [a, b, d, e] of [[24, 60, 37, 60], [24, 69, 37, 69], [49, 60, 62, 60], [49, 69, 62, 69], [43, 50, 43, 57], [43, 72, 43, 79]]) { x.moveTo(a, b); x.lineTo(d, e); }
  x.stroke();
  // le signe du sans contact
  x.strokeStyle = "#f00";
  x.lineWidth = 2;
  for (let k = 0; k < 4; k++) {
    x.beginPath();
    x.arc(68, 64.5, 5 + k * 5, -0.62, 0.62);
    x.stroke();
  }
  const { data } = x.getImageData(0, 0, c.width, c.height);
  const encre = new Uint8Array(CARTE.nx * CARTE.ny * 2);
  for (let i = 0; i < CARTE.nx * CARTE.ny; i++) { encre[i * 2] = data[i * 4]; encre[i * 2 + 1] = data[i * 4 + 1]; }
  return encre;
}

/** Les seize signes du code hexadécimal, côte à côte : le moteur y pioche les chiffres qui défilent. */
export function dessinerSignes() {
  const l = 48, h = 64;
  const c = document.createElement("canvas");
  c.width = l * 16;
  c.height = h;
  const x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.font = '520 54px "Hanken Grotesk"';
  [..."0123456789ABCDEF"].forEach((s, i) => x.fillText(s, (i + 0.5) * l, 51));
  return c;
}

/** Les traits fins des billets et des cartes : des ondes qui se croisent, entre 0 et 1. */
export function guilloche(i, j) {
  const trait = (phase, finesse) => Math.pow(0.5 + 0.5 * Math.cos(phase), finesse);
  // une rosace à neuf pétales, en haut à droite
  const r = Math.hypot(i - 238, j - 62), petale = 5 * Math.sin(Math.atan2(j - 62, i - 238) * 9) * Math.min(r / 40, 1.6);
  const rosace = Math.max(trait(r * 0.62 + petale, 5), trait(r * 0.62 - petale, 5));
  // deux nappes d'ondes partout ailleurs
  const onde = trait((j + 15 * Math.sin(i * 0.021 + 0.6) + 4 * Math.sin(i * 0.062)) * 0.66, 7);
  const fond = trait((j - 11 * Math.sin(i * 0.027 + 2.1) + 3 * Math.sin(i * 0.071 + 1)) * 0.66, 7);
  const pres = 1 / (1 + Math.exp((r - 74) / 5));
  return Math.max(rosace * pres, Math.max(onde, fond * 0.7) * (1 - pres) * 0.72);
}
