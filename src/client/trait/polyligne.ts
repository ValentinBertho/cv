/**
 * Le trait, comme une suite de points : longueurs, position de la pointe, tracé partiel.
 * Module pur, sans DOM : il est testé dans `tests/polyligne.test.ts`.
 */
import type { Point } from '../../carte/geometrie.ts';

export type { Point };

/** [indice du point, hauteur du stylo] : à cette hauteur, la pointe passe par ce point. */
export type Ancre = readonly [number, number];

/** Un pixel horizontal demande moins de défilement qu'un pixel vertical. */
const POIDS_HORIZONTAL = 0.4;

export class Polyligne {
  readonly points: readonly Point[];
  /** Longueur cumulée à chaque point. */
  readonly cumul: Float64Array;
  /** Hauteur du stylo à laquelle la pointe passe par chaque point. */
  private readonly stylo: Float64Array;

  constructor(points: readonly Point[], ancres: readonly Ancre[] = []) {
    const n = points.length;
    this.points = points;
    this.cumul = new Float64Array(n);
    this.stylo = new Float64Array(n);
    const effort = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      const dx = points[i]![0] - points[i - 1]![0];
      const dy = points[i]![1] - points[i - 1]![1];
      this.cumul[i] = this.cumul[i - 1]! + Math.hypot(dx, dy);
      effort[i] = effort[i - 1]! + Math.abs(dy) + POIDS_HORIZONTAL * Math.abs(dx);
    }
    if (!ancres.length) {
      this.stylo.set(effort);
      return;
    }
    for (let k = 0; k < ancres.length - 1; k++) {
      const [i0, y0] = ancres[k]!;
      const [i1, y1] = ancres[k + 1]!;
      const e = effort[i1]! - effort[i0]!;
      for (let i = i0; i <= i1; i++) {
        this.stylo[i] = e > 0 ? y0 + ((y1 - y0) * (effort[i]! - effort[i0]!)) / e : y1;
      }
    }
  }

  get longueur(): number {
    return this.cumul[this.cumul.length - 1] ?? 0;
  }

  /** Longueur dessinée quand le stylo est à la hauteur `y`. */
  longueurPour(y: number): number {
    const n = this.stylo.length;
    if (n < 2 || y <= this.stylo[0]!) return 0;
    if (y >= this.stylo[n - 1]!) return this.longueur;
    const i = chercher(this.stylo, y);
    const pas = this.stylo[i + 1]! - this.stylo[i]!;
    const t = pas > 0 ? (y - this.stylo[i]!) / pas : 1;
    return this.cumul[i]! + (this.cumul[i + 1]! - this.cumul[i]!) * t;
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

  /** Attribut `d` du trait entre deux longueurs. */
  tracer(de = 0, a = Infinity): string {
    const fin = Math.min(a, this.longueur);
    const debut = Math.max(0, de);
    if (fin <= debut || this.points.length < 2) return '';
    let d = 'M' + ecrire(this.pointe(debut));
    const dernier = chercher(this.cumul, fin);
    for (let k = chercher(this.cumul, debut) + 1; k <= dernier; k++) d += 'L' + ecrire(this.points[k]!);
    return d + 'L' + ecrire(this.pointe(fin));
  }

  /** Rectangle occupé par le trait entre deux longueurs : [gauche, haut, droite, bas]. */
  cadre(de: number, a: number): [number, number, number, number] {
    const extremes = [this.pointe(de), this.pointe(a)];
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    const voir = ([x, y]: Point) => {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    };
    extremes.forEach(voir);
    const dernier = chercher(this.cumul, Math.min(a, this.longueur));
    for (let k = chercher(this.cumul, Math.max(0, de)) + 1; k <= dernier; k++) voir(this.points[k]!);
    return [x0, y0, x1, y1];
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

/** Grand écran : du nom à la baie de Saint-Brieuc, par la Manche. */
export function traversee(largeur: number, droite: number, base: number, cote: Point): Point[] {
  const chute = cote[1] - base;
  const entre = (a: number, b: number, t: number) => a + (b - a) * t;
  return trembler(
    lisser([
      [-14, base], [droite * 0.5, base - 2], [droite - 0.05 * largeur, base],
      [entre(droite, largeur, 0.18), base + 0.12 * chute], [entre(cote[0], droite, 0.62), base + 0.36 * chute],
      [cote[0] + 0.045 * largeur, base + 0.6 * chute], [cote[0] + 0.02 * largeur, base + 0.85 * chute], cote,
    ]),
    1.3,
  );
}

/** Ligne brisée aux angles arrondis. Le rayon peut dépendre du sommet. */
export function arrondir(points: readonly Point[], rayon: number | ((i: number) => number)): Point[] {
  const sortie: Point[] = [points[0]!];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1]!, points[i]!, points[i + 1]!];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r = Math.min(typeof rayon === 'number' ? rayon : rayon(i), la / 2, lc / 2);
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
