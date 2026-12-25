// Chargement des fichiers du dossier donnees/

const lire = async (chemin) => {
  const reponse = await fetch(new URL(`../donnees/${chemin}`, import.meta.url));
  if (!reponse.ok) throw new Error(`${chemin} : ${reponse.status}`);
  return reponse;
};

export const json = async (nom) => (await lire(nom)).json();

/** CSV simple, sans guillemets ni virgule dans les champs (vérifié à la construction). */
export async function csv(nom) {
  const [entete, ...lignes] = (await (await lire(nom)).text()).trim().split(/\r?\n/);
  const colonnes = entete.split(",");
  return lignes.map((l) => {
    const valeurs = l.split(",");
    return Object.fromEntries(colonnes.map((c, i) => [c, valeurs[i]]));
  });
}

/** Un fichier binaire, avec son avancement de 0 à 1 si on connaît sa taille. */
export async function octets(adresse, taille = 0, avance = () => {}) {
  const r = await fetch(adresse);
  if (!r.ok) throw new Error(`${adresse} : ${r.status}`);
  if (!taille || !r.body) return new Uint8Array(await r.arrayBuffer());
  const tout = new Uint8Array(taille);
  const lecteur = r.body.getReader();
  let recu = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    tout.set(value, recu);
    recu += value.length;
    avance(recu / taille);
  }
  return tout;
}

let prix = null;
/** Les prix par commune servent à la carte et à la console : un seul téléchargement. */
export const prixCommunes = () => (prix ??= csv("prix_communes.csv"));

export const simplifier = (texte) =>
  texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
