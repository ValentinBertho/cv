/** La signature du visiteur : des traits, en fractions du cadre où il signe. */

export type Trait = [x: number, y: number][];

/** Un geste trop court n'est pas une signature : au moins un trait qui a de la longueur. */
export function estSignature(traits: Trait[]): boolean {
  let longueur = 0;
  for (const trait of traits) {
    for (let i = 1; i < trait.length; i++) {
      longueur += Math.hypot(trait[i]![0] - trait[i - 1]![0], trait[i]![1] - trait[i - 1]![1]);
    }
  }
  return longueur > 0.15;
}

/** Retire les points trop proches : le doigt en envoie plus qu'il n'en faut. */
export function alleger(trait: Trait, ecart = 0.006): Trait {
  const sortie: Trait = [];
  for (const p of trait) {
    const avant = sortie[sortie.length - 1];
    if (!avant || Math.hypot(p[0] - avant[0], p[1] - avant[1]) >= ecart) sortie.push(p);
  }
  const fin = trait[trait.length - 1];
  if (fin && sortie[sortie.length - 1] !== fin) sortie.push(fin);
  return sortie;
}

/** Police à trait unique : pour chaque lettre, sa chasse puis ses traits à plat. */
export type Cursive = Record<string, (number | number[])[]>;

/**
 * Écrit un nom en cursive dans un cadre de proportions `rapport` (largeur / hauteur).
 * La ligne de base tombe sur `base`, la fraction de hauteur où passe le trait.
 */
export function ecrireNom(nom: string, police: Cursive, rapport: number, base: number): Trait[] {
  const traits: Trait[] = [];
  let x = 0;
  for (const c of nom.normalize('NFC')) {
    const lettre = police[c] ?? police[c.normalize('NFD')[0]!];
    if (!lettre) continue;
    const [chasse, ...formes] = lettre as [number, ...number[][]];
    for (const plat of formes) {
      const trait: Trait = [];
      for (let i = 0; i < plat.length; i += 2) trait.push([x + plat[i]!, -plat[i + 1]!]);
      if (trait.length > 1) traits.push(trait);
    }
    x += chasse;
  }
  if (!traits.length) return [];
  const tous = traits.flat();
  const [gauche, droite] = [Math.min(...tous.map((p) => p[0])), Math.max(...tous.map((p) => p[0]))];
  const haut = -Math.min(...tous.map((p) => p[1]));
  // Le nom tient dans 72 % de la largeur et ne dépasse pas le haut du cadre.
  const echelle = Math.min((0.72 * rapport) / Math.max(1, droite - gauche), (base - 0.08) / Math.max(1, haut));
  const depart = (rapport - (droite - gauche) * echelle) / 2;
  return traits.map((trait) =>
    trait.map(([px, py]) => [(depart + (px - gauche) * echelle) / rapport, base + py * echelle]),
  );
}
