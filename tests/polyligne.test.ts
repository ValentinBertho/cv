import { describe, expect, it } from 'vitest';
import { arrondir, lisser, Polyligne, trembler, type Point } from '../src/client/trait/polyligne.ts';

const equerre: Point[] = [[0, 0], [0, 100], [200, 100], [200, 300]];

describe('Polyligne', () => {
  it('mesure la longueur et place la pointe', () => {
    const p = new Polyligne(equerre);
    expect(p.longueur).toBe(500);
    expect(p.pointe(0)).toEqual([0, 0]);
    expect(p.pointe(150)).toEqual([50, 100]);
    expect(p.pointe(9999)).toEqual([200, 300]);
  });

  it('ne recule jamais quand le stylo descend', () => {
    const p = new Polyligne(equerre, [[0, 0], [1, 80], [2, 160], [3, 300]]);
    let avant = -1;
    for (let y = -20; y <= 320; y += 3) {
      const l = p.longueurPour(y);
      expect(l).toBeGreaterThanOrEqual(avant);
      avant = l;
    }
    expect(p.longueurPour(80)).toBeCloseTo(100);
    expect(p.longueurPour(160)).toBeCloseTo(300);
    expect(p.longueurPour(300)).toBe(500);
  });

  it('trace un extrait qui commence et finit au bon endroit', () => {
    const p = new Polyligne(equerre);
    expect(p.tracer(50, 150)).toBe('M0 50L0 100L50 100');
    expect(p.tracer(0, 0)).toBe('');
    expect(p.tracer()).toBe('M0 0L0 100L200 100L200 300');
  });

  it('donne le cadre d’un extrait', () => {
    expect(new Polyligne(equerre).cadre(50, 400)).toEqual([0, 50, 200, 200]);
  });
});

describe('Formes', () => {
  it('garde les extrémités', () => {
    for (const f of [arrondir(equerre, 20), lisser(equerre), trembler(lisser(equerre), 2)]) {
      expect(f[0]).toEqual([0, 0]);
      expect(f.at(-1)![0]).toBeCloseTo(200);
      expect(f.at(-1)![1]).toBeCloseTo(300);
      expect(f.every((p) => p.every(Number.isFinite))).toBe(true);
    }
  });
});
