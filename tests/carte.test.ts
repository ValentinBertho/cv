import { describe, expect, it } from 'vitest';
import { bandes, calerBande, kilometres, lieux, placer, profil, troncons, type Point } from '../src/carte/geometrie.ts';

const ecart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]) * 10;

describe('Le tracé', () => {
  it('ne se coupe jamais : chaque tronçon part d’où le précédent s’arrête', () => {
    const { approche, ploemeurVannes, vannesChapelle, chapelleNantes, nantesChapelle } = troncons;
    const suite = [approche, ploemeurVannes, vannesChapelle, chapelleNantes, nantesChapelle];
    for (let i = 1; i < suite.length; i++) expect(ecart(suite[i - 1]!.at(-1)!, suite[i]![0]!)).toBeLessThan(15);
  });

  it('passe par les étapes', () => {
    expect(ecart(troncons.ploemeurVannes[0]!, lieux.ploemeur)).toBeLessThan(15);
    expect(ecart(troncons.vannesChapelle[0]!, lieux.vannes)).toBeLessThan(15);
    expect(ecart(troncons.chapelleNantes[0]!, lieux.chapelle)).toBeLessThan(15);
    expect(ecart(troncons.nantesChapelle[0]!, lieux.nantes)).toBeLessThan(15);
  });

  it('affiche la longueur de la trace elle-même', () => {
    const { approche: _, ...parcours } = troncons;
    let metres = 0;
    for (const t of Object.values(parcours)) for (let i = 1; i < t.length; i++) metres += ecart(t[i - 1]!, t[i]!);
    // Le dessin est simplifié : il coupe un peu les virages, jamais plus de 3 %.
    expect(metres / 1000).toBeLessThanOrEqual(kilometres + 0.5);
    expect(metres / 1000).toBeGreaterThan(kilometres * 0.97);
  });

  it('descend dans chaque bande de carte', () => {
    for (const b of bandes) {
      const s = calerBande(b);
      expect(placer(s, lieux[b.de]).map(Math.round)).toEqual([...b.a]);
      expect(placer(s, lieux[b.vers]).map(Math.round)).toEqual([...b.b]);
      expect(b.b[1]).toBeGreaterThan(b.a[1]);
    }
  });
});

describe('Le profil', () => {
  it('tient dans son cadre, du départ à l’arrivée', () => {
    expect(profil.points[0]![0]).toBe(0);
    expect(profil.points.at(-1)![0]).toBe(1);
    for (const [x, y] of profil.points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });

  it('place les étapes dans l’ordre et le point haut au plus haut', () => {
    const { ploemeur, vannes, chapelle, nantes } = profil.jalons;
    const abscisses = [ploemeur, vannes, chapelle, nantes].map(([x]) => x);
    expect(abscisses).toEqual([...abscisses].sort((a, b) => a - b));
    expect(profil.sommet[1]).toBe(Math.min(...profil.points.map(([, y]) => y)));
  });
});
