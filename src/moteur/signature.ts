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

/** Un trait qui repart en arrière est un accent, une barre ou un paraphe : on le pose à part. */
export function separer(traits: Trait[], recul = 0.08): { lies: Trait[]; marques: Trait[] } {
  const lies: Trait[] = [];
  const marques: Trait[] = [];
  let fin = -Infinity;
  for (const trait of traits) {
    if (trait.length < 2) continue;
    if (trait[0]![0] > fin - recul) {
      lies.push(trait);
      fin = trait[trait.length - 1]![0];
    } else {
      marques.push(trait);
    }
  }
  return { lies, marques };
}

/** Police à trait unique : pour chaque lettre, sa chasse, son corps, puis ses signes, à plat. */
export type Cursive = Record<string, (number | number[])[]>;

/**
 * Écrit un nom en cursive dans un cadre de proportions `rapport` (largeur / hauteur).
 * La ligne de base tombe sur `base`, la fraction de hauteur où passe le trait.
 * Comme à la main : le corps des lettres d'abord, puis les accents, les points et les barres.
 */
export function ecrireNom(nom: string, police: Cursive, rapport: number, base: number): Trait[] {
  const corps: Trait[] = [];
  const signes: Trait[] = [];
  let x = 0;
  for (const c of nom.normalize('NFC')) {
    const lettre = police[c] ?? police[c.normalize('NFD')[0]!];
    if (!lettre) continue;
    const [chasse, ...formes] = lettre as [number, ...number[][]];
    const dessins = formes.map((plat) => {
      const trait: Trait = [];
      for (let i = 0; i < plat.length; i += 2) trait.push([x + plat[i]!, -plat[i + 1]!]);
      return trait;
    }).filter((trait) => trait.length > 1);
    corps.push(...dessins.slice(0, 1));
    signes.push(...dessins.slice(1));
    x += chasse;
  }
  const traits = [...corps, ...signes];
  if (!traits.length) return [];
  const tous = traits.flat();
  const [gauche, droite] = [Math.min(...tous.map((p) => p[0])), Math.max(...tous.map((p) => p[0]))];
  const haut = -Math.min(...tous.map((p) => p[1]));
  // Le nom tient dans 80 % de la largeur et ne dépasse pas le haut du cadre.
  const echelle = Math.min((0.8 * rapport) / Math.max(1, droite - gauche), (base - 0.08) / Math.max(1, haut));
  const depart = (rapport - (droite - gauche) * echelle) / 2;
  return traits.map((trait) =>
    trait.map(([px, py]) => [(depart + (px - gauche) * echelle) / rapport, base + py * echelle]),
  );
}
