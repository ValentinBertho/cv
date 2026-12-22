/** Dessine la carte de finisher dans une image, sur l'appareil du visiteur. */
import { chemin, lieux, placer, poser, troncons, type Point } from '../carte/geometrie.ts';
import type { Trait } from '../moteur/signature.ts';

const [L, H] = [1080, 1350];
const CADRE = { x: 54, y: 108, l: 972, h: 1188, r: 64 };
const BAS_CARTE = 668;
/** Mètres par unité du fond de carte de la région. */
const UNITE = 50;

type Chasse = 'expanded' | 'normal' | 'condensed' | 'extra-condensed';

export async function dessiner(hote: HTMLElement, signature: { traits: Trait[]; rapport: number } | null): Promise<HTMLCanvasElement> {
  await Promise.all([700, 780, 600].map((g) => document.fonts.load(`${g} 40px Archivo`)));
  const toile = document.createElement('canvas');
  [toile.width, toile.height] = [L, H];
  const c = toile.getContext('2d')!;
  const lire = (s: string, ou: ParentNode = hote) => ou.querySelector(s)?.textContent?.trim() ?? '';
  const couleur = (nom: string) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  const [papier, encre, encre2, filet, rouge] = ['--papier', '--encre', '--encre-2', '--filet', '--rouge'].map(couleur) as
    [string, string, string, string, string];

  const ecrire = (texte: string, x: number, y: number, taille: number, graisse: number, chasse: Chasse, teinte = encre, droite = false) => {
    c.font = `${graisse} ${taille}px Archivo, sans-serif`;
    if ('fontStretch' in c) c.fontStretch = chasse;
    c.fillStyle = teinte;
    c.textAlign = droite ? 'right' : 'left';
    c.fillText(texte, x, y);
    return c.measureText(texte).width;
  };

  c.fillStyle = papier;
  c.fillRect(0, 0, L, H);

  /* La carte, dans le haut du cadre. */
  c.save();
  c.beginPath();
  c.roundRect(CADRE.x, CADRE.y, CADRE.l, CADRE.h, CADRE.r);
  c.clip();
  c.beginPath();
  c.rect(0, 0, L, BAS_CARTE);
  c.clip();
  c.fillStyle = couleur('--mer');
  c.fillRect(0, 0, L, H);
  const [ouest, est] = [CADRE.x + 112, CADRE.x + CADRE.l - 118];
  const vue = poser(lieux.ploemeur, [ouest, 232], (est - ouest) / (lieux.chapelle[0] - lieux.ploemeur[0]));
  const k = (vue.ar * UNITE) / 10;
  for (const forme of document.querySelectorAll<SVGPathElement>('#fond-region path')) {
    const style = getComputedStyle(forme);
    c.save();
    c.transform(k, 0, 0, k, vue.br, vue.bi);
    const trace = new Path2D(forme.getAttribute('d')!);
    if (style.fill !== 'none') {
      c.fillStyle = style.fill;
      c.fill(trace);
    }
    c.lineWidth = 1.4 / k;
    c.strokeStyle = style.stroke;
    c.stroke(trace);
    c.restore();
  }
  const route = (['approche', 'ploemeurVannes', 'vannesChapelle', 'chapelleNantes'] as const)
    .flatMap((nom) => troncons[nom]).map((p) => placer(vue, p));
  tracer(c, new Path2D(chemin(route)), papier, rouge, 7);
  c.lineWidth = 5;
  for (const p of [lieux.ploemeur, lieux.vannes, lieux.chapelle, lieux.nantes]) rond(c, placer(vue, p), encre, papier);
  c.restore();
  c.fillStyle = couleur('--rive');
  c.fillRect(CADRE.x, BAS_CARTE, CADRE.l, 2);

  /* Le titre, dans l'océan. */
  const [gauche, droite] = [CADRE.x + 48, CADRE.x + CADRE.l - 48];
  ecrire(lire('.finisher-titre'), gauche - 6, 580, 122, 780, 'expanded');
  const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  ecrire(date, gauche, 632, 34, 600, 'normal');

  /* Les mesures. */
  const lignes = [...hote.querySelectorAll('dl > div:not([hidden])')];
  const place = (signature ? 1078 : 1180) - BAS_CARTE - 24;
  const pas = Math.min(118, place / lignes.length);
  lignes.forEach((ligne, i) => {
    const y = BAS_CARTE + 24 + pas * (i + 1);
    c.fillStyle = filet;
    if (i) c.fillRect(gauche, y - pas, droite - gauche, 2);
    ecrire(lire('dt', ligne), gauche, y - pas * 0.28, 36, 500, 'normal');
    ecrire(lire('dd', ligne), droite, y - pas * 0.2, Math.min(92, pas * 0.92), 700, 'extra-condensed', encre, true);
  });

  /* La signature, puis l'auteur du CV. */
  if (signature) {
    const [l, h] = [Math.min(520, 116 * signature.rapport), Math.min(116, 520 / signature.rapport)];
    c.strokeStyle = encre;
    c.lineWidth = 3.5;
    c.lineCap = c.lineJoin = 'round';
    for (const t of signature.traits) {
      c.stroke(new Path2D(chemin(t.map(([x, y]): Point => [L / 2 - l / 2 + x * l, 1092 + y * h]))));
    }
  }
  c.fillStyle = filet;
  c.fillRect(gauche, 1206, droite - gauche, 2);
  ecrire(lire('[data-nom]', document), gauche, 1256, 34, 750, 'expanded');
  const adresse = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href.replace(/^https?:\/\/|\/$/g, '');
  ecrire(adresse, droite, 1256, 32, 500, 'condensed', encre2, true);

  /* Le trait arrive par le haut, fait le tour et se referme. */
  const { x, y, l, h, r } = CADRE;
  tracer(c, new Path2D(
    `M${x} -20V${y + h - r}Q${x} ${y + h} ${x + r} ${y + h}H${x + l - r}Q${x + l} ${y + h} ${x + l} ${y + h - r}`
    + `V${y + r}Q${x + l} ${y} ${x + l - r} ${y}H${x + r}Q${x} ${y} ${x} ${y + r}`,
  ), papier, rouge, 13);
  return toile;
}

function tracer(c: CanvasRenderingContext2D, trace: Path2D, fond: string, teinte: string, epaisseur: number): void {
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = fond;
  c.lineWidth = epaisseur + 7;
  c.stroke(trace);
  c.strokeStyle = teinte;
  c.lineWidth = epaisseur;
  c.stroke(trace);
}

function rond(c: CanvasRenderingContext2D, [x, y]: Point, bord: string, fond: string): void {
  c.beginPath();
  c.arc(x, y, 10, 0, 7);
  c.fillStyle = fond;
  c.fill();
  c.strokeStyle = bord;
  c.stroke();
}

export async function enregistrer(hote: HTMLElement, signature: { traits: Trait[]; rapport: number } | null): Promise<void> {
  const toile = await dessiner(hote, signature);
  const image = await new Promise<Blob | null>((fini) => toile.toBlob(fini, 'image/png'));
  if (!image) return;
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(image);
  lien.download = 'arrivee-valentin-bertho.png';
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 10_000);
}
