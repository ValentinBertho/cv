/**
 * Extrait d'une police à trait unique les lettres utiles à la signature au clavier, et les
 * met dans l'ordre d'une écriture liée : le corps d'un seul trait, puis les accents et les barres.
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

/**
 * Traits qui forment le corps de la lettre, dans l'ordre d'écriture (1 = premier de la police,
 * négatif = à rebours). Les autres sont posés après. Par défaut, le premier trait.
 */
const CORPS = {
  F: [2], H: [3], K: [-1, 3], L: [1, 2, 3], P: [2], Q: [1, 2], R: [2], V: [1, 2], W: [1, 2], X: [1, 2],
  k: [1, 2, 3], o: [1, 2], ô: [1, 2], ö: [1, 2], s: [1, 2], v: [1, 2], ç: [2],
};

const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Enchaîne deux traits : le stylo revient sur ses pas jusqu'au départ du second. */
function enchainer(a, b) {
  const depart = b[0];
  const fin = a[a.length - 1];
  let i = a.length - 1;
  for (let k = a.length - 1; k >= 0; k--) if (loin(a[k], depart) < loin(a[i], depart)) i = k;
  const retour = loin(fin, depart) > 12 && loin(a[i], depart) < 0.6 * loin(fin, depart) ? a.slice(i, -1).reverse() : [];
  return [...a, ...retour, ...b];
}

const lettres = {};
for (const [, attributs] of svg.matchAll(/<glyph\s([^>]*)\/>/g)) {
  const lire = (nom) => new RegExp(`(?:^|\\s)${nom}="([^"]*)"`).exec(attributs)?.[1];
  const c = lire('unicode')?.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
  if (!c || !GARDER.includes(c)) continue;
  const traits = (lire('d') ?? '').split('M').filter((x) => x.trim()).map((x) => {
    // Certains nombres sont collés (« 9.4-107 ») : on lit les nombres, pas les espaces.
    const n = (x.match(/-?\d+(?:\.\d+)?/g) ?? []).map((v) => Math.round(Number(v) / 5));
    return Array.from({ length: n.length >> 1 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
  }).filter((x) => x.length > 1);
  const ordre = CORPS[c] ?? (traits.length ? [1] : []);
  const corps = ordre
    .map((k) => (k < 0 ? [...traits[-k - 1]].reverse() : traits[k - 1]))
    .reduce((a, b) => (a.length ? enchainer(a, b) : b), []);
  // Un corps qui finit loin à gauche de son départ se trace dans l'autre sens.
  if (corps.length && corps.at(-1)[0] < corps[0][0] - 20) corps.reverse();
  const signes = traits.filter((_, k) => !ordre.some((o) => Math.abs(o) === k + 1));
  const uniques = [...new Map(signes.map((s) => [String(s), s])).values()];
  // [chasse, corps, signe, signe…], chaque trait à plat : x, y, x, y… en unités de 5/1000 de cadratin.
  lettres[c] = [Math.round(Number(lire('horiz-adv-x')) / 5), ...(corps.length ? [corps.flat()] : []), ...uniques.map((s) => s.flat())];
}
const manque = [...GARDER].filter((c) => !(c in lettres));
writeFileSync(new URL('../../src/client/demos/cursive.json', import.meta.url), JSON.stringify(lettres));
console.log(Object.keys(lettres).length, 'lettres', manque.length ? `(absentes : ${manque.join(' ')})` : '');
