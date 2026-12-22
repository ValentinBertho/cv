/** Mesure la visite, dans le navigateur et nulle part ailleurs. */

/** Un pixel CSS vaut 1/96 de pouce. */
const METRES_PAR_PIXEL = 0.0254 / 96;
/** Une étape compte si on s'y arrête un peu. */
const ARRET = 900;

export class Visite {
  metres = 0;
  /** Temps passé avec la page visible, en millisecondes. */
  temps = 0;
  readonly vues = new Set<string>();
  readonly etapes: HTMLElement[];
  private dernier = window.scrollY;
  private arrets = new Map<HTMLElement, number>();

  constructor() {
    this.etapes = [...document.querySelectorAll<HTMLElement>('[data-etape]')];
  }

  defiler(): void {
    this.metres += Math.abs(window.scrollY - this.dernier) * METRES_PAR_PIXEL;
    this.dernier = window.scrollY;
  }

  /** À appeler régulièrement : compte le temps et repère l'étape sous les yeux. */
  battre(duree: number): void {
    if (document.visibilityState !== 'visible') return;
    this.temps += duree;
    const milieu = window.innerHeight * 0.5;
    for (const e of this.etapes) {
      if (this.vues.has(e.id)) continue;
      const r = e.getBoundingClientRect();
      if (r.top > milieu || r.bottom < milieu) continue;
      const total = (this.arrets.get(e) ?? 0) + duree;
      this.arrets.set(e, total);
      if (total >= ARRET) this.vues.add(e.id);
    }
  }
}

/** « 12,4 m », « 1,02 km ». */
export function ecrireDistance(metres: number): string {
  const n = (v: number, d: number) => v.toFixed(d).replace('.', ',');
  if (metres >= 1000) return `${n(metres / 1000, 2)} km`;
  return `${n(metres, metres < 100 ? 1 : 0)} m`;
}

/** « 3 min 07 s ». */
export function ecrireDuree(ms: number): string {
  const s = Math.floor(ms / 1000);
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)];
  const deux = (v: number) => String(v).padStart(2, '0');
  if (h) return `${h} h ${deux(m)} min`;
  return m ? `${m} min ${deux(s % 60)} s` : `${s} s`;
}
