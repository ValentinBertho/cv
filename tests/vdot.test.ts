import { describe, expect, it } from 'vitest';
import {
  allureCourse, allureEndurance, allureSeuil, formaterAllure, formaterTemps, lireTemps,
  PART_ENDURANCE, PART_SEUIL, tempsPourVdot, vdot, vdotArrondi,
} from '../src/moteur/vdot.ts';
import reference from './vdot-reference.json' with { type: 'json' };

const DISTANCES = [800, 1500, 3000, 5000, 10000, 15000, 21097, 42195];

describe('VdotEngine, comparé à la classe Java d’origine', () => {
  it('garde les mêmes constantes', () => {
    expect(PART_ENDURANCE).toBe(reference.easyPct);
    expect(PART_SEUIL).toBe(reference.thresholdPct);
    expect(reference.cas.length).toBeGreaterThan(100);
  });

  it.each(reference.cas)('10 km en $t s', (cas) => {
    expect(vdot(10000, cas.t)).toBeCloseTo(cas.vdot, 10);
    const v = vdotArrondi(10000, cas.t);
    expect(allureEndurance(v)).toBe(cas.easy);
    expect(allureSeuil(v)).toBe(cas.threshold);
    expect(formaterAllure(allureEndurance(v))).toBe(cas.label);
    DISTANCES.forEach((d, i) => {
      expect(allureCourse(v, d)).toBe(cas.race[i]);
      expect(tempsPourVdot(v, d)).toBeCloseTo(cas.time[i]!, 6);
    });
  });
});

describe('Règles vérifiées aussi par les tests du produit', () => {
  it('5 km en 19:57 donne un VDOT proche de 50', () => {
    expect(Math.abs(vdot(5000, 1197) - 50)).toBeLessThan(1);
  });
  it('à VDOT 50, l’endurance reste dans la fourchette publiée et le seuil autour de 4:15', () => {
    expect(allureEndurance(50)).toBeGreaterThanOrEqual(309);
    expect(allureEndurance(50)).toBeLessThanOrEqual(341);
    expect(Math.abs(allureSeuil(50) - 255)).toBeLessThanOrEqual(5);
  });
});

describe('Saisie du temps', () => {
  it.each([
    ['50', 3000], ['50:30', 3030], ["50'30", 3030], ['50 min', 3000], ['50 min 30 s', 3030],
    ['1:02:10', 3730], [' 45 : 00 ', 2700], ['1h02', 3720], ['1 h', 3600], ['47 12', 2832],
  ])('lit « %s »', (texte, attendu) => {
    expect(lireTemps(texte)).toBe(attendu);
  });
  it.each(['', 'abc', '50:75', '1:2:3:4', '-5'])('refuse « %s »', (texte) => {
    expect(lireTemps(texte)).toBeNull();
  });
  it('écrit les temps longs avec les heures', () => {
    expect(formaterTemps(3000)).toBe('50:00');
    expect(formaterTemps(3600)).toBe('1:00:00');
    expect(formaterTemps(12645)).toBe('3:30:45');
  });
});
