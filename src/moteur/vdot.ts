/**
 * Portage du VdotEngine de DARI Lab (com.coachrun.engine.VdotEngine, Java) en TypeScript.
 *
 * Même formules, mêmes bornes, même nombre d'itérations que l'original : le test
 * `tests/vdot.test.ts` compare chaque résultat à une référence produite par la
 * classe Java compilée telle quelle (voir `scripts/vdot/`).
 *
 * Modèle de Jack Daniels : le VDOT est un VO2max effectif déduit d'une performance.
 */

/** Part du VDOT tenue en endurance fondamentale. */
export const PART_ENDURANCE = 0.68;
/** Part du VDOT tenue au seuil. */
export const PART_SEUIL = 0.88;

/** Distances du produit, en mètres. */
export const DISTANCES = {
  '5 km': 5000,
  '10 km': 10000,
  'Semi-marathon': 21097,
  Marathon: 42195,
} as const;

/** Demande en oxygène (ml/kg/min) d'une vitesse de course en m/min. */
const vo2ALaVitesse = (v: number): number => -4.6 + 0.182258 * v + 0.000104 * v * v;

function coeur(metres: number, secondes: number): number {
  const vo2 = vo2ALaVitesse(metres / (secondes / 60));
  const minutes = secondes / 60;
  const part =
    0.8 + 0.1894393 * Math.exp(-0.012778 * minutes) + 0.2989558 * Math.exp(-0.1932605 * minutes);
  return vo2 / part;
}

/** Cent pas de dichotomie, comme l'original. */
function dichotomie(bas: number, haut: number, monter: (milieu: number) => boolean): number {
  for (let i = 0; i < 100; i++) {
    const milieu = (bas + haut) / 2;
    if (monter(milieu)) bas = milieu;
    else haut = milieu;
  }
  return (bas + haut) / 2;
}

/** VDOT déduit d'une performance. */
export const vdot = (metres: number, secondes: number): number => coeur(metres, secondes);

/** Temps, en secondes, pour couvrir une distance à un VDOT donné. */
export const tempsPourVdot = (cible: number, metres: number): number =>
  dichotomie(1, 100_000, (s) => coeur(metres, s) > cible);

/** Allure de course équivalente, en secondes par kilomètre. */
export const allureCourse = (cible: number, metres: number): number =>
  Math.round(tempsPourVdot(cible, metres) / (metres / 1000));

/** Allure d'entraînement tenue à une part du VDOT, en secondes par kilomètre. */
export const allureEntrainement = (cible: number, part: number): number =>
  Math.round(60_000 / dichotomie(1, 1000, (v) => vo2ALaVitesse(v) < cible * part));

export const allureEndurance = (cible: number): number => allureEntrainement(cible, PART_ENDURANCE);
export const allureSeuil = (cible: number): number => allureEntrainement(cible, PART_SEUIL);

/** Le produit arrondit le VDOT au centième avant d'en tirer les allures. */
export const vdotArrondi = (metres: number, secondes: number): number =>
  Math.round(vdot(metres, secondes) * 100) / 100;

/** « 4:07 », comme PaceUtil.formatPace. */
export function formaterAllure(secondesParKm: number): string {
  if (secondesParKm <= 0) return '—';
  return `${Math.floor(secondesParKm / 60)}:${String(secondesParKm % 60).padStart(2, '0')}`;
}

/** « 50:00 » ou « 1:43:51 ». */
export function formaterTemps(secondes: number): string {
  const s = Math.round(secondes);
  const h = Math.floor(s / 3600);
  const reste = formaterAllure(s % 3600 || 0);
  if (!h) return s % 3600 ? reste : '0:00';
  return `${h}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Lit « 50 », « 50:30 », « 50 min 30 », « 1:02:10 » ou « 1h02 ». Renvoie des secondes, ou `null`. */
export function lireTemps(texte: string): number | null {
  const x = texte.trim().toLowerCase();
  const m =
    /^(\d{1,2})\s*h\s*(?:(\d{1,2})\s*(?:(?:min|mn|:|'|’)?\s*(\d{1,2})?\s*(?:s|")?)?)?$/.exec(x) ??
    /^(\d{1,2}):(\d{1,2}):(\d{1,2})$/.exec(x) ??
    /^()(\d{1,3})(?:\s*(?::|'|’|min|mn|\s)\s*(?:(\d{1,2})\s*(?:s|")?)?)?$/.exec(x);
  if (!m) return null;
  const [heures, minutes, secondes] = [m[1], m[2], m[3]].map((v) => Number(v || 0)) as [number, number, number];
  if (secondes > 59 || (m[1] && minutes > 59)) return null;
  return heures * 3600 + minutes * 60 + secondes;
}
