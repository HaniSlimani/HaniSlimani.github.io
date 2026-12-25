// all-MiniLM-L6-v2 dans la page, le même modèle que ZHFlix, compressé en 8 bits.
// Il transforme une phrase en 384 nombres. Rien ne part sur un serveur.

import { octets } from "./donnees.js";

const DOSSIER = new URL("../vendor/minilm/", import.meta.url).href;
const MOTEUR = new URL("../vendor/ort/", import.meta.url).href;
const LONGUEUR_MAX = 256;

/** Découpe une phrase comme BERT : minuscules, sans accents, puis morceaux de mots connus. */
export function decouper(texte, vocabulaire) {
  const propre = texte.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase();
  const mots = propre.match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? [];
  const jetons = [];
  for (const mot of mots) {
    const morceaux = [];
    let debut = 0;
    while (debut < mot.length) {
      let fin = mot.length;
      let id;
      while (fin > debut) {
        id = vocabulaire.get((debut ? "##" : "") + mot.slice(debut, fin));
        if (id !== undefined) break;
        fin -= 1;
      }
      if (id === undefined) break; // morceau inconnu : tout le mot devient [UNK]
      morceaux.push(id);
      debut = fin;
    }
    jetons.push(...(debut === mot.length ? morceaux : [vocabulaire.get("[UNK]")]));
  }
  return [vocabulaire.get("[CLS]"), ...jetons.slice(0, LONGUEUR_MAX - 2), vocabulaire.get("[SEP]")];
}

let pret = null;
export function chargerModele(avance = () => {}) {
  pret ??= (async () => {
    const [ort, mots, poids] = await Promise.all([
      import("../vendor/ort/ort.wasm.min.mjs"),
      fetch(`${DOSSIER}vocabulaire.txt`).then((r) => r.text()),
      octets(`${DOSSIER}model.onnx`, 22928619, avance),
    ]);
    ort.env.wasm.wasmPaths = MOTEUR;
    ort.env.wasm.numThreads = 1;
    const session = await ort.InferenceSession.create(poids, { executionProviders: ["wasm"] });
    return { ort, session, vocabulaire: new Map(mots.split("\n").map((m, i) => [m, i])) };
  })();
  pret.catch(() => { pret = null; }); // en cas de coupure, on pourra réessayer
  return pret;
}

/** Vecteur d'une phrase : moyenne des jetons, ramenée à une longueur de 1. */
export async function vecteur(phrase) {
  const { ort, session, vocabulaire } = await chargerModele();
  const ids = decouper(phrase, vocabulaire);
  const tenseur = (valeurs) => new ort.Tensor("int64", BigInt64Array.from(valeurs, BigInt), [1, ids.length]);
  const { last_hidden_state: sortie } = await session.run({
    input_ids: tenseur(ids),
    attention_mask: tenseur(ids.map(() => 1)),
    token_type_ids: tenseur(ids.map(() => 0)),
  });
  const v = new Float32Array(384);
  for (let i = 0; i < sortie.data.length; i++) v[i % 384] += sortie.data[i];
  const norme = Math.hypot(...v);
  return v.map((x) => x / norme);
}
