/**
 * Le trait, comme une suite de points : longueurs, position de la pointe, tracé partiel.
 * Module pur, sans DOM : il est testé dans `tests/polyligne.test.ts`.
 */
export type Point = readonly [number, number];

export class Polyligne {
  readonly points: readonly Point[];
  /** Longueur cumulée à chaque point. */
  readonly cumul: Float64Array;
  /** Effort cumulé : un pixel horizontal coûte moins de défilement qu'un pixel vertical. */
  private readonly effort: Float64Array;

  constructor(points: readonly Point[], poidsHorizontal = 0.4) {
    this.points = points;
    this.cumul = new Float64Array(points.length);
    this.effort = new Float64Array(points.length);
    for (let i = 1; i < points.length; i++) {
      const dx = points[i]![0] - points[i - 1]![0];
      const dy = points[i]![1] - points[i - 1]![1];
      this.cumul[i] = this.cumul[i - 1]! + Math.hypot(dx, dy);
      this.effort[i] = this.effort[i - 1]! + Math.abs(dy) + poidsHorizontal * Math.abs(dx);
    }
  }

  get longueur(): number {
    return this.cumul[this.cumul.length - 1] ?? 0;
  }

  /** Avancement (0 à 1, en défilement) → longueur dessinée. */
  longueurPour(avancement: number): number {
    const e = this.effort;
    const cible = Math.min(1, Math.max(0, avancement)) * (e[e.length - 1] ?? 0);
    const i = chercher(e, cible);
    const pas = e[i + 1]! - e[i]!;
    const t = pas > 0 ? (cible - e[i]!) / pas : 0;
    return this.cumul[i]! + (this.cumul[i + 1]! - this.cumul[i]!) * t || 0;
  }

  /** Position de la pointe après `longueur` pixels de trait. */
  pointe(longueur: number): Point {
    const n = this.points.length;
    if (n < 2) return this.points[0] ?? [0, 0];
    const l = Math.min(this.longueur, Math.max(0, longueur));
    const i = chercher(this.cumul, l);
    const pas = this.cumul[i + 1]! - this.cumul[i]!;
    const t = pas > 0 ? (l - this.cumul[i]!) / pas : 0;
    const a = this.points[i]!;
    const b = this.points[i + 1]!;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  /** Attribut `d` du trait dessiné jusqu'à `longueur`. */
  tracer(longueur = Infinity): string {
    if (longueur <= 0 || this.points.length < 2) return '';
    const l = Math.min(longueur, this.longueur);
    const i = chercher(this.cumul, l);
    let d = '';
    for (let k = 0; k <= i; k++) d += (k ? 'L' : 'M') + ecrire(this.points[k]!);
    return d + 'L' + ecrire(this.pointe(l));
  }
}

const ecrire = (p: Point): string => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`;

/** Indice i tel que t[i] ≤ v < t[i+1], borné à l'avant-dernier point. */
function chercher(t: Float64Array, v: number): number {
  let bas = 0;
  let haut = t.length - 2;
  while (bas < haut) {
    const m = (bas + haut + 1) >> 1;
    if (t[m]! <= v) bas = m;
    else haut = m - 1;
  }
  return Math.max(0, bas);
}

/* ------------------------------------------------------------------ formes */

/** Courbe souple (Catmull-Rom centripète) passant par tous les points. */
export function lisser(points: readonly Point[], pas = 7): Point[] {
  if (points.length < 3) return [...points];
  const sortie: Point[] = [points[0]!];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p0 = points[i - 1] ?? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
    const p3 = points[i + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const d = (a: Point, b: Point) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const t1 = d(p0, p1);
    const t2 = t1 + d(p1, p2);
    const t3 = t2 + d(p2, p3);
    const n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / pas));
    for (let k = 1; k <= n; k++) {
      const t = t1 + ((t2 - t1) * k) / n;
      const m = (a: Point, b: Point, ta: number, tb: number): Point => [
        (a[0] * (tb - t) + b[0] * (t - ta)) / (tb - ta),
        (a[1] * (tb - t) + b[1] * (t - ta)) / (tb - ta),
      ];
      const a1 = m(p0, p1, 0, t1);
      const a2 = m(p1, p2, t1, t2);
      const a3 = m(p2, p3, t2, t3);
      const b1 = m(a1, a2, 0, t2);
      const b2 = m(a2, a3, t1, t3);
      sortie.push(m(b1, b2, t1, t2));
    }
  }
  return sortie;
}

/** Ligne brisée aux angles arrondis. */
export function arrondir(points: readonly Point[], rayon: number): Point[] {
  const sortie: Point[] = [points[0]!];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1]!, points[i]!, points[i + 1]!];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r = Math.min(rayon, la / 2, lc / 2);
    if (r < 0.5) {
      sortie.push(b);
      continue;
    }
    const p: Point = [b[0] + ((a[0] - b[0]) * r) / la, b[1] + ((a[1] - b[1]) * r) / la];
    const q: Point = [b[0] + ((c[0] - b[0]) * r) / lc, b[1] + ((c[1] - b[1]) * r) / lc];
    const n = Math.max(3, Math.round(r / 5));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      sortie.push([
        u * u * p[0] + 2 * u * t * b[0] + t * t * q[0],
        u * u * p[1] + 2 * u * t * b[1] + t * t * q[1],
      ]);
    }
  }
  sortie.push(points[points.length - 1]!);
  return sortie;
}

/** Léger tremblé d'une trace GPS, toujours le même pour un même départ. */
export function trembler(points: readonly Point[], amplitude: number, graine = 1): Point[] {
  const n = points.length;
  return points.map((p, i) => {
    if (i === 0 || i === n - 1) return p;
    const bord = Math.min(1, i / 6, (n - 1 - i) / 6);
    const a = Math.sin(i * 0.61 + graine) + Math.sin(i * 0.27 + graine * 2.3) + 0.6 * Math.sin(i * 1.37 + graine * 0.7);
    const avant = points[i - 1]!;
    const apres = points[i + 1]!;
    const l = Math.hypot(apres[0] - avant[0], apres[1] - avant[1]) || 1;
    const k = (a / 2.6) * amplitude * bord;
    return [p[0] - ((apres[1] - avant[1]) / l) * k, p[1] + ((apres[0] - avant[0]) / l) * k];
  });
}
