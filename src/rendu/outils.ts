/** Petits outils de rendu : échappement, typographie française, dates. */
import { TECHNOS, type Mois, type Techno } from '../types.ts';

const NBSP = '\u00a0';
const FINE = '\u202f';

/** Échappe un texte pour l'insérer dans du HTML. */
export function echapper(texte: string): string {
  return texte.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

/** Pose les espaces insécables du français. */
export function typographier(texte: string): string {
  return texte
    .replace(/'/g, '’')
    .replace(/« /g, `«${NBSP}`)
    .replace(/ »/g, `${NBSP}»`)
    .replace(/(\p{L})-(moi|vous|la|les)(?![\p{L}-])/gu, '$1-\u2060$2')
    .replace(/ :/g, `${NBSP}:`)
    .replace(/ ([;?!])/g, `${FINE}$1`)
    .replace(/(\d) (\d{3})(?!\d)/g, `$1${FINE}$2`)
    .replace(/(\d) (?=(?:km|m|s|min|h|Mo|Ko|%|€|ans)(?![\p{L}]))/gu, `$1${NBSP}`)
    .replace(/(^|\s)(À|à|a|y|et|ou|où) (?=\S)/gu, `$1$2${NBSP}`)
    .replace(/(^|\s)(de|en|sur) (?=\d)/gu, `$1$2${NBSP}`);
}

/** Texte prêt pour le HTML : typographié puis échappé. */
export const t = (texte: string): string => echapper(typographier(texte));

/** Textes d'une démo, passés au navigateur dans un attribut `data-textes`. */
export const textes = (objet: object): string => t(JSON.stringify(objet));

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function mois(m: Mois): string {
  const [annee, numero] = m.split('-').map(Number) as [number, number];
  return `${MOIS[numero - 1]}${NBSP}${annee}`;
}

export function periode(debut: Mois, fin: Mois | null): string {
  return fin ? `${mois(debut)} – ${mois(fin)}` : `depuis ${mois(debut)}`;
}

export function annees(debut: Mois, fin: Mois | null): string {
  const a = debut.slice(0, 4);
  return fin ? `${a} – ${fin.slice(0, 4)}` : `depuis ${a}`;
}

const euro = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** « 117,60 € », avec une espace insécable. */
export const prix = (n: number): string => `${euro.format(n).replace(/\s/g, FINE)}${NBSP}€`;

export const nomsTechnos = (pile: Techno[], autres: string[] = []): string[] => [
  ...pile.map((k) => TECHNOS[k]),
  ...autres,
];

/** Assemble un gabarit ; les tableaux sont joints, les valeurs vides ignorées. */
export function html(morceaux: TemplateStringsArray, ...valeurs: unknown[]): string {
  return morceaux.reduce((sortie, morceau, i) => {
    const v = valeurs[i];
    const texte = Array.isArray(v) ? v.join('') : v === null || v === undefined || v === false ? '' : String(v);
    return sortie + morceau + texte;
  }, '');
}
