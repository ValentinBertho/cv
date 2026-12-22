/**
 * La séance « 6 × 1000 m au seuil » de la bibliothèque de démonstration de DARI Lab
 * (DemoSeedService.java) : 20 min d'échauffement, 6 × 1000 m avec 90 s de trot, 10 min de retour au calme.
 */
import {
  allureCourse, allureEndurance, allureSeuil, DISTANCES, tempsPourVdot, vdot, vdotArrondi,
} from './vdot.ts';

export interface Bloc {
  genre: 'calme' | 'seuil';
  nom: string;
  /** Début et fin, en secondes depuis le départ. */
  debut: number;
  fin: number;
  /** Allure en secondes par kilomètre. */
  allure: number;
}

export interface Seance {
  vdot: number;
  endurance: number;
  seuil: number;
  blocs: Bloc[];
  duree: number;
  equivalences: { distance: string; temps: number; allure: number }[];
}

const ECHAUFFEMENT = 1200;
const REPETITIONS = 6;
const TROT = 90;
const RETOUR = 600;

/** La séance d'un coureur, à partir de son temps sur 10 km. */
export function calculerSeance(temps10km: number): Seance {
  const niveau = vdotArrondi(10_000, temps10km);
  const brut = vdot(10_000, temps10km);
  const endurance = allureEndurance(niveau);
  const seuil = allureSeuil(niveau);
  const blocs: Bloc[] = [];
  let t = 0;
  const ajouter = (genre: Bloc['genre'], nom: string, duree: number, allure: number) => {
    blocs.push({ genre, nom, debut: t, fin: t + duree, allure });
    t += duree;
  };
  ajouter('calme', 'Échauffement', ECHAUFFEMENT, endurance);
  for (let i = 1; i <= REPETITIONS; i++) {
    ajouter('seuil', `1000 m n° ${i}`, seuil, seuil); // 1000 m au seuil durent l'allure au kilomètre
    if (i < REPETITIONS) ajouter('calme', 'Trot', TROT, endurance);
  }
  ajouter('calme', 'Retour au calme', RETOUR, endurance);
  return {
    vdot: niveau,
    endurance,
    seuil,
    blocs,
    duree: t,
    equivalences: (['5 km', 'Semi-marathon', 'Marathon'] as const).map((d) => ({
      distance: d,
      temps: tempsPourVdot(brut, DISTANCES[d]),
      allure: allureCourse(brut, DISTANCES[d]),
    })),
  };
}

export const TEMPS_DEFAUT = 50 * 60;
export const TEMPS_MIN = 27 * 60;
export const TEMPS_MAX = 90 * 60;
