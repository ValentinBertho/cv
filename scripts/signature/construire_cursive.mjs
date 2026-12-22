/**
 * Extrait d'une police à trait unique les lettres utiles à la signature au clavier.
 *
 *   npm pack hersheytext@2.0.0 && tar xzf hersheytext-2.0.0.tgz
 *   node scripts/signature/construire_cursive.mjs package/svg_fonts/EMSAllure.svg
 *
 * Source : EMS Allure, par Sheldon B. Michaels, d'après Allura (Rob Leuschke, TypeSETit).
 * Licence : SIL Open Font License 1.1.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync(process.argv[2], 'utf8');
const GARDER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzéèêëàâçîïôöùûüÉÈ-\'. ';
const lettres = {};
for (const [, attributs] of svg.matchAll(/<glyph\s([^>]*)\/>/g)) {
  const lire = (nom) => new RegExp(`(?:^|\\s)${nom}="([^"]*)"`).exec(attributs)?.[1];
  const c = lire('unicode')?.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
  if (!c || !GARDER.includes(c)) continue;
  // [chasse, trait, trait…], chaque trait à plat : x, y, x, y… en unités de 5/1000 de cadratin.
  const traits = (lire('d') ?? '').split('M').filter((x) => x.trim())
    .map((x) => x.replaceAll('L', ' ').trim().split(/\s+/).map((v) => Math.round(Number(v) / 5)));
  lettres[c] = [Math.round(Number(lire('horiz-adv-x')) / 5), ...traits];
}
const manque = [...GARDER].filter((c) => !(c in lettres));
writeFileSync(new URL('../../src/client/demos/cursive.json', import.meta.url), JSON.stringify(lettres));
console.log(Object.keys(lettres).length, 'lettres', manque.length ? `(absentes : ${manque.join(' ')})` : '');
