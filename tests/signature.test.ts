import { describe, expect, test } from 'vitest';
import cursive from '../src/client/demos/cursive.json' with { type: 'json' };
import { alleger, ecrireNom, estSignature, separer, type Cursive, type Trait } from '../src/moteur/signature.ts';

const police = cursive as unknown as Cursive;

describe('au clavier', () => {
  test.each(['Léa Martin', 'Jean-François Lefèvre', 'Zoé', 'O’Connor', 'Žofia Müller'])('« %s » donne une signature dans le cadre', (nom) => {
    const traits = ecrireNom(nom, police, 3, 0.7);
    expect(estSignature(traits)).toBe(true);
    for (const [x, y] of traits.flat()) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });

  test('le corps du nom vient avant les accents et les barres', () => {
    const { lies, marques } = separer(ecrireNom('Léa Martin', police, 3, 0.7));
    expect(lies.length).toBe(9); // L é a M a r t i n
    expect(marques.length).toBe(3); // l'accent, la barre du t, le point du i
  });

  test('un nom sans lettre connue n’est pas une signature', () => {
    expect(ecrireNom('李', police, 3, 0.7)).toEqual([]);
  });
});

describe('au doigt', () => {
  const vague: Trait = Array.from({ length: 40 }, (_, i) => [0.2 + i * 0.01, 0.5 + 0.1 * Math.sin(i / 3)]);

  test('un point ou un frôlement ne suffit pas', () => {
    expect(estSignature([])).toBe(false);
    expect(estSignature([[[0.5, 0.5], [0.51, 0.5]]])).toBe(false);
    expect(estSignature([vague])).toBe(true);
  });

  test('un trait allégé garde ses deux bouts', () => {
    const court = alleger(vague, 0.05);
    expect(court.length).toBeLessThan(vague.length);
    expect(court[0]).toBe(vague[0]);
    expect(court.at(-1)).toBe(vague.at(-1));
  });
});
