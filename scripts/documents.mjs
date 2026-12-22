/**
 * Après `vite build` : imprime le CV en PDF, dessine l'image de partage et les icônes.
 * Tout vient de `src/contenu.ts`. Un Chrome, un Chromium ou un Edge installé suffit.
 * Vercel n'en a pas : `vercel.json` y installe `@sparticuz/chromium`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { rendrePapier } from '../src/rendu/papier.ts';
import { PARTAGE, rendrePartage } from '../src/rendu/partage.ts';
import { contenu } from './hebergement.ts';

const racine = new URL('..', import.meta.url);
const sortie = new URL('dist/', racine);
const lire = (chemin) => readFileSync(new URL(chemin, racine));
const donnees = (chemin, type) => `data:${type};base64,${lire(chemin).toString('base64')}`;

async function embarque() {
  const { default: paquet } = await import('@sparticuz/chromium');
  return { executablePath: await paquet.executablePath(), args: paquet.args };
}

async function ouvrir() {
  const chemin = [process.env.CHROMIUM, '/opt/pw-browsers/chromium'].find((c) => c && existsSync(c));
  const essais = [...(chemin ? [{ executablePath: chemin }] : []), { channel: 'chrome' }, { channel: 'msedge' }, { channel: 'chromium' }, embarque];
  for (const essai of essais) {
    try {
      return await chromium.launch(typeof essai === 'function' ? await essai() : essai);
    } catch {
      /* navigateur suivant */
    }
  }
  throw new Error('Aucun navigateur trouvé pour imprimer le PDF. Installez Chrome, ou donnez son chemin dans la variable CHROMIUM.');
}

/** Un fichier .ico qui contient une seule image PNG de 32 pixels. */
function ico(png) {
  const tete = Buffer.alloc(22);
  tete.writeUInt16LE(1, 2);
  tete.writeUInt16LE(1, 4);
  tete.set([32, 32, 0, 0, 1, 0, 32, 0], 6);
  tete.writeUInt32LE(png.length, 14);
  tete.writeUInt32LE(22, 18);
  return Buffer.concat([tete, png]);
}

const navigateur = await ouvrir();
try {
  const page = await navigateur.newPage();
  const poser = async (html) => {
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
  };

  await poser(rendrePapier(contenu, {
    texte: donnees('src/polices/ArchivoPdf-Texte.ttf', 'font/ttf'),
    fort: donnees('src/polices/ArchivoPdf-Fort.ttf', 'font/ttf'),
    titre: donnees('src/polices/ArchivoPdf-Titre.ttf', 'font/ttf'),
  }));
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)?.length ?? 0;
  if (pages > 2) throw new Error(`Le CV fait ${pages} pages : il doit tenir en deux. Raccourcissez un texte de src/contenu.ts.`);
  writeFileSync(new URL('CV.pdf', sortie), pdf);

  await page.setViewportSize({ width: PARTAGE.largeur, height: PARTAGE.hauteur });
  await poser(rendrePartage(contenu, donnees('src/polices/archivo.woff2', 'font/woff2')));
  writeFileSync(new URL('partage.png', sortie), await page.screenshot());

  const icone = async (cote, marge, fond) => {
    await page.setViewportSize({ width: cote, height: cote });
    await poser(`<style>*{margin:0}body{background:${fond}}img{display:block;padding:${marge}px;width:${cote}px;height:${cote}px;box-sizing:border-box}</style><img src="${donnees('public/favicon.svg', 'image/svg+xml')}">`);
    return page.screenshot({ omitBackground: true });
  };
  writeFileSync(new URL('favicon.ico', sortie), ico(await icone(32, 0, 'transparent')));
  writeFileSync(new URL('apple-touch-icon.png', sortie), await icone(180, 30, '#f1f4f2'));
  console.log(`CV.pdf (${pages} page${pages > 1 ? 's' : ''}, ${Math.round(pdf.length / 1024)} Ko), partage.png, favicon.ico, apple-touch-icon.png`);
} finally {
  await navigateur.close();
}
