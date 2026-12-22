/** Garde-fous : ce que le site et le PDF ne doivent jamais montrer, et les liens qui doivent mener quelque part. */
import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { contenu } from '../src/contenu.ts';
import { rendreCorps, rendreMeta } from '../src/rendu/page.ts';
import { rendrePapier } from '../src/rendu/papier.ts';
import { indexTechnos } from '../src/rendu/suite.ts';
import { TECHNOS, type Techno } from '../src/types.ts';

/** Ce qu'une expression trouve, en liste : un échec montre le fautif, pas toute la page. */
const trouver = (html: string, motif: RegExp) => html.match(new RegExp(motif.source, motif.flags.replace('g', '') + 'g')) ?? [];

const page = rendreMeta(contenu) + rendreCorps(contenu);
const papier = rendrePapier(contenu, { texte: '', fort: '', titre: '' });
/** Le texte seul : les chiffres des tracés SVG ne comptent pas. */
const texte = (html: string) =>
  html.replace(/<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/[\u00a0\u202f]/g, ' ');

describe.each([['le site', page], ['le PDF', papier]])('%s', (_, html) => {
  test('ne montre ni téléphone, ni code postal', () => {
    expect(trouver(texte(html), /(?:\+33|\b0)[ .]?[1-9](?:[ .-]?\d{2}){4}\b/)).toEqual([]);
    expect(trouver(html, /tel:[^"]*/)).toEqual([]);
    expect(trouver(texte(html), /\b\d{5}\b/)).toEqual([]);
  });

  test('ne mène pas au dépôt Pennylane', () => {
    expect(trouver(html, /pennylane/i)).toEqual([]);
  });

  test('évite les mots creux', () => {
    expect(trouver(texte(html), /passionné|robuste|scalable|solutions? innovante/i)).toEqual([]);
  });

  test('donne l’e-mail et LinkedIn', () => {
    expect(html).toContain(`mailto:${contenu.identite.courriel}`);
    expect(html).toContain(contenu.identite.linkedin);
  });
});

test('chaque lien interne mène à un élément de la page', () => {
  const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const liens = [...page.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]!);
  expect(liens.length).toBeGreaterThan(50);
  expect([...new Set(liens)].filter((l) => !ids.has(l))).toEqual([]);
});

test('aucun identifiant en double', () => {
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

test('chaque capture existe dans ses deux tailles', () => {
  for (const { capture } of [contenu.dari, contenu.atelier, contenu.diwall]) {
    for (const suffixe of ['', '-780']) expect(existsSync(`public/captures/${capture.fichier}${suffixe}.webp`)).toBe(true);
  }
});

test('chaque techno mène à au moins un projet, et a sa place dans le PDF', () => {
  const montrees = indexTechnos(contenu).map((x) => x.techno);
  expect(montrees.sort()).toEqual((Object.keys(TECHNOS) as Techno[]).sort());
  const rangees = contenu.competences.familles.flatMap((f) => f.technos);
  expect([...rangees].sort()).toEqual((Object.keys(TECHNOS) as Techno[]).sort());
});

test('chaque chiffre affiché dit où le vérifier', () => {
  for (const p of [contenu.dari, contenu.atelier, contenu.diwall]) {
    for (const c of p.chiffres) expect(c.preuve).toMatch(/2026|classes/);
  }
});
