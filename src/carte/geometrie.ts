/**
 * Géométrie de la carte, partagée entre le build (HTML) et le navigateur (trait).
 *
 * Les points sont en décamètres : x vers l'est, y vers le nord. À l'écran, y descend :
 * on travaille donc sur (x, -y), vu comme un nombre complexe, et une carte tournée ou
 * agrandie est une simple similitude z → αz + β.
 */
import type { Lieu } from '../types.ts';
import trace from './trace.json' with { type: 'json' };

export type Point = readonly [number, number];

export type NomTroncon = keyof typeof trace.points;

/** Déplie une suite de différences entières en points. */
function deplier(plat: number[]): Point[] {
  const points: Point[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < plat.length; i += 2) {
    x += plat[i]!;
    y += plat[i + 1]!;
    points.push([x, y]);
  }
  return points;
}

export const troncons = Object.fromEntries(
  Object.entries(trace.points).map(([nom, plat]) => [nom, deplier(plat)]),
) as Record<NomTroncon, Point[]>;

export const lieux = trace.lieux as unknown as Record<Lieu, Point>;

export const reperes = trace.reperes as unknown as Record<'region' | 'vallee', Record<string, Point>>;

/** Où écrire le nom des eaux. */
export const eaux: Record<string, Point> = {
  Manche: [300, 11200],
  'Océan Atlantique': [-3000, -9300],
  Erdre: [9640, -7960],
  Loire: [9080, -8800],
};

/** Mètres par unité du fond de la vallée. */
export const UNITE_VALLEE = 10;

/** Longueur du parcours, de Ploemeur à la dernière étape, par les vraies routes. */
export const kilometres = Math.round(
  trace.km.ploemeurVannes + trace.km.vannesChapelle + trace.km.chapelleNantes + trace.km.nantesChapelle,
);

/* ------------------------------------------------------------------ profil */

const { altitudes, pas, haut } = trace.profil;
const longueurProfil = (altitudes.length - 1) * pas;
/** Altitude du haut du dessin, en mètres. */
const SOMMET = 80;

/** Point du profil au kilomètre `km` : fraction de la longueur, puis fraction de la hauteur en partant du haut. */
const surProfil = (km: number): Point => [km / longueurProfil, 1 - altitudes[Math.round(km / pas)]! / SOMMET];

/** Le profil altimétrique du parcours, dans un carré de côté 1. */
export const profil = {
  points: altitudes.map((_, i) => surProfil(i * pas)),
  /** Point haut, en mètres, et sa place. */
  haut,
  sommet: surProfil(altitudes.indexOf(Math.max(...altitudes)) * pas),
  /** Où passent les étapes. */
  jalons: {
    ploemeur: surProfil(0),
    vannes: surProfil(trace.km.ploemeurVannes),
    chapelle: surProfil(trace.km.ploemeurVannes + trace.km.vannesChapelle),
    nantes: surProfil(trace.km.ploemeurVannes + trace.km.vannesChapelle + trace.km.chapelleNantes),
  } satisfies Record<Lieu, Point>,
};

/** z → αz + β, avec α = (ar, ai) et β = (br, bi). */
export interface Similitude {
  ar: number;
  ai: number;
  br: number;
  bi: number;
}

/** Similitude qui envoie deux points du terrain sur deux points de l'écran. */
export function caler(a: Point, b: Point, versA: Point, versB: Point): Similitude {
  const dx = b[0] - a[0];
  const dy = -(b[1] - a[1]);
  const ex = versB[0] - versA[0];
  const ey = versB[1] - versA[1];
  const n = dx * dx + dy * dy;
  const ar = (ex * dx + ey * dy) / n;
  const ai = (ey * dx - ex * dy) / n;
  return {
    ar,
    ai,
    br: versA[0] - (ar * a[0] - ai * -a[1]),
    bi: versA[1] - (ai * a[0] + ar * -a[1]),
  };
}

/** Similitude sans rotation : nord en haut, `echelle` en pixels par décamètre. */
export function poser(p: Point, vers: Point, echelle: number): Similitude {
  return { ar: echelle, ai: 0, br: vers[0] - echelle * p[0], bi: vers[1] + echelle * p[1] };
}

export function placer(s: Similitude, p: Point): Point {
  const y = -p[1];
  return [s.ar * p[0] - s.ai * y + s.br, s.ai * p[0] + s.ar * y + s.bi];
}

/** Pixels par décamètre. */
export const echelle = (s: Similitude): number => Math.hypot(s.ar, s.ai);

/** Angle du nord, en degrés dans le sens horaire (0 : nord en haut). */
export const nord = (s: Similitude): number => (Math.atan2(s.ai, s.ar) * 180) / Math.PI;

/** Transformation SVG d'un fond de carte dont l'unité vaut `unite` mètres. */
export function matrice(s: Similitude, unite: number): string {
  const k = unite / 10;
  const n = (v: number) => +v.toFixed(5);
  return `matrix(${n(s.ar * k)} ${n(s.ai * k)} ${n(-s.ai * k)} ${n(s.ar * k)} ${n(s.br)} ${n(s.bi)})`;
}

/** Tracé SVG d'une ligne brisée. */
export function chemin(points: Point[], decimales = 1): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${+x.toFixed(decimales)} ${+y.toFixed(decimales)}`).join('');
}

/* ------------------------------------------------------------------ feuille */

/**
 * La grande feuille : toute la Bretagne sur la largeur de l'écran.
 * Ploemeur est à 40 % de la largeur, La Chapelle-sur-Erdre à 92,5 %.
 */
const PLOEMEUR_X = 0.4;
const CHAPELLE_X = 0.925;
const NORD_FEUILLE = 20500; // décamètres au nord du 48e parallèle
const SUD_FEUILLE = -17500;
const largeur = (lieux.chapelle[0] - lieux.ploemeur[0]) / (CHAPELLE_X - PLOEMEUR_X);

export const feuille = {
  /** Largeur couverte, en décamètres. */
  largeur,
  ploemeurX: PLOEMEUR_X,
  /** Cadre du fond de carte, dans son unité de 50 m. */
  cadre: [
    (lieux.ploemeur[0] - PLOEMEUR_X * largeur) / 5,
    -NORD_FEUILLE / 5,
    largeur / 5,
    (NORD_FEUILLE - SUD_FEUILLE) / 5,
  ].map((v) => +v.toFixed(1)) as [number, number, number, number],
  /** Hauteur de Ploemeur dans la feuille, en fraction de la largeur de l'écran. */
  ploemeurY: (NORD_FEUILLE - lieux.ploemeur[1]) / largeur,
};

/** Place la feuille pour un écran large de `w`, Ploemeur à la hauteur `y`. */
export const calerFeuille = (w: number, y: number): Similitude =>
  poser(lieux.ploemeur, [PLOEMEUR_X * w, y], w / largeur);

/* ------------------------------------------------------------------- bandes */

/**
 * Sur petit écran, une bande par trajet, orientée dans le sens de la marche :
 * on tient sa carte comme en randonnée, et le trait descend toujours.
 */
export interface Bande {
  id: string;
  de: Lieu;
  vers: Lieu;
  troncon: NomTroncon;
  fond: 'region' | 'vallee';
  largeur: number;
  hauteur: number;
  /** Position du départ et de l'arrivée dans la bande. */
  a: Point;
  b: Point;
  /** Longueur de la barre d'échelle, en kilomètres. */
  barre: number;
  reperes: string[];
  /** Repères traversés par le trait : le côté où écrire leur nom. */
  cotes?: Record<string, 'gauche' | 'droite'>;
}

export const bandes: Bande[] = [
  {
    id: 'ploemeur-vannes', de: 'ploemeur', vers: 'vannes', troncon: 'ploemeurVannes', fond: 'region',
    largeur: 390, hauteur: 420, a: [150, 64], b: [226, 356], barre: 10,
    reperes: ['Lorient', 'Auray'], cotes: { Lorient: 'droite', Auray: 'gauche' },
  },
  {
    id: 'vannes-chapelle', de: 'vannes', vers: 'chapelle', troncon: 'vannesChapelle', fond: 'region',
    largeur: 390, hauteur: 520, a: [186, 60], b: [150, 460], barre: 20,
    reperes: ['Redon', 'Saint-Nazaire'],
  },
  {
    id: 'chapelle-nantes', de: 'chapelle', vers: 'nantes', troncon: 'chapelleNantes', fond: 'vallee',
    largeur: 390, hauteur: 470, a: [176, 64], b: [176, 406], barre: 2,
    reperes: ['Orvault', 'Carquefou'],
  },
  {
    id: 'nantes-chapelle', de: 'nantes', vers: 'chapelle', troncon: 'nantesChapelle', fond: 'vallee',
    largeur: 390, hauteur: 470, a: [160, 64], b: [160, 406], barre: 2,
    reperes: ['Orvault', 'Carquefou'],
  },
];

export const calerBande = (b: Bande): Similitude => caler(lieux[b.de], lieux[b.vers], b.a, b.b);
