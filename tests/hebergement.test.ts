/** Le même site, servi à deux endroits : la base et l'adresse suivent. */
import { afterEach, expect, test, vi } from 'vitest';
import { contenu as ecrit } from '../src/contenu.ts';

const heberger = (vercel: string, domaine?: string) => {
  vi.resetModules();
  vi.stubEnv('VERCEL', vercel);
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', domaine);
  return import('../scripts/hebergement.ts');
};

afterEach(() => vi.unstubAllEnvs());

test('GitHub Pages sert le site sous /cv/, à l’adresse écrite dans le contenu', async () => {
  const { base, contenu } = await heberger('');
  expect(base).toBe('/cv/');
  expect(contenu).toEqual(ecrit);
});

test('Vercel le sert à la racine de son domaine de production', async () => {
  const { base, contenu } = await heberger('1', 'exemple.fr');
  expect(base).toBe('/');
  expect(contenu.partage.url).toBe('https://exemple.fr/');
  expect({ ...contenu, partage: ecrit.partage }).toEqual(ecrit);
});
