// Mon calendrier d'alternance, une lettre par jour ouvré :
// E en entreprise, U à l'université, F férié, S soutenance du mémoire.
// Source : le calendrier officiel du groupe 1 (M1 2026-2027, M2 2027-2028, encore prévisionnel).

export const SEMAINES = `
UUUEE UUUEE UUUEE UUUEE UUEEE UUEEE EEEEE UUEEE UUEEE UUEEE UUEEE UUEEE FUEEE UUEEE EEEEE UUEEE
UUEEE UUEFE UUEEE FUEEE UUEEE UUEEE UUEEE UUEEE UUEEE UUEEE UUEEE EEFEE EEEEE EEEEE EEEEE EEEEE
EEEEE EEEEE EEEEE EEUUU EEUUU EEUUU EEUUU EEUUU EEUUU EEUUU EEEEE FEUUU EEUFU EEUUU EEUUU EEUUU
EEUUU EEUUU EEEEE EEEEE EEUUU EEUUU EEUUU EEUUU EEUUU EEEEE EEEEE EEEEE EEEEE EEEEE EEEEE EEEEE
EEEEE EEEEE EEEEE FEEEE EEEEE FEEEE FEEEE EEEEE EEEFE EEEEE FEEEE EEEEE EEEEE EEEEE EEEEE EEEEF
EEEEE EEEEE EEEEE EEEEE EFEEE EEEEE EEEEE EEESS EEEEE
`.trim().split(/\s+/);

const JOUR = 864e5;
const PREMIER = Date.UTC(2027, 0, 4);
export const dateDe = (semaine, jour = 0) => new Date(PREMIER + (semaine * 7 + jour) * JOUR);
/** La première semaine qui n'a pas encore commencé, pour quelqu'un qui lit la page aujourd'hui. */
export const prochaine = (maintenant = Date.now()) => Math.min(Math.max(Math.ceil((maintenant - PREMIER) / (7 * JOUR)), 0), SEMAINES.length - 1);
/** Nombre de jours en entreprise entre deux semaines. */
export const jours = (de, a = SEMAINES.length) => SEMAINES.slice(de, a).join("").split("E").length - 1;

// L'immeuble : un étage par semaine, une fenêtre par jour
export const IMMEUBLE = { large: 3.36, profond: 2.6, travee: 1.32, etage: 0.36, pied: 0.95 };
export const hauteur = (semaine) => IMMEUBLE.pied + (semaine + 0.5) * IMMEUBLE.etage;
export const placeJour = (semaine, jour) => [(jour - 2) * IMMEUBLE.travee, hauteur(semaine), IMMEUBLE.profond];
/** Le numéro du groupe de points d'un jour. */
export const groupeJour = (semaine, jour) => semaine * 5 + jour + 1;
