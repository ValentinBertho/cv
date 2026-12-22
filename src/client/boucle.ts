/** Une seule boucle d'animation, qui dort dès que plus rien ne bouge. */

/** Renvoie `true` tant qu'il reste quelque chose à animer. */
type Tache = (temps: number, delta: number) => boolean | void;

const taches = new Set<Tache>();
let demande = 0;
let dernier = 0;

function pas(temps: number): void {
  demande = 0;
  const delta = dernier ? Math.min(64, temps - dernier) : 16;
  dernier = temps;
  let encore = false;
  for (const tache of taches) if (tache(temps, delta)) encore = true;
  if (encore) reveiller();
  else dernier = 0;
}

export function reveiller(): void {
  if (!demande) demande = requestAnimationFrame(pas);
}

export function aChaqueImage(tache: Tache): () => void {
  taches.add(tache);
  reveiller();
  return () => taches.delete(tache);
}

/** Rapproche `valeur` de `cible` sans dépendre de la fréquence d'affichage. */
export function amortir(valeur: number, cible: number, delta: number, tau = 90): number {
  const v = valeur + (cible - valeur) * (1 - Math.exp(-delta / tau));
  return Math.abs(cible - v) < 0.0004 ? cible : v;
}

export const borner = (v: number, min = 0, max = 1): number => Math.min(max, Math.max(min, v));
export const melanger = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Départ et arrivée en douceur. */
export const adoucir = (t: number): number => t * t * (3 - 2 * t);
