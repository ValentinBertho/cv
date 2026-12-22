/** Le dessin du trait, section par section. Chaque fonction part de l'abscisse d'arrivée. */
import { bandes, calerBande, calerFeuille, feuille, lieux, placer, profil, troncons } from '../../carte/geometrie.ts';
import { borner, melanger } from '../boucle.ts';
import { arrondir, lisser, traversee, trembler, type Ancre, type Point } from './polyligne.ts';
import { RACCORD, type Dessinateur, type Plan } from './segment.ts';

const gps = (points: Point[], graine = 1): Point[] => trembler(lisser(points), 1.3, graine);

/** Assemble des bouts de trait et retient où passe le stylo à chaque jonction. */
class Assemblage {
  readonly points: Point[] = [];
  readonly ancres: Ancre[] = [];

  /** Ajoute des points ; `stylo` est la hauteur du stylo quand la pointe atteint le dernier. */
  puis(points: readonly Point[], stylo?: number): this {
    if (!this.points.length) this.ancres.push([0, points[0]![1]]);
    this.points.push(...points);
    if (stylo !== undefined) {
      const [, avant] = this.ancres[this.ancres.length - 1]!;
      this.ancres.push([this.points.length - 1, Math.max(avant + 1, stylo)]);
    }
    return this;
  }

  get plan(): Plan {
    return { points: this.points, ancres: this.ancres };
  }
}

const texteDe = (e: Element): DOMRect => {
  const r = document.createRange();
  r.selectNodeContents(e);
  return r.getBoundingClientRect();
};

/** Petit écran et mouvement réduit : le départ, puis une bande de carte par trajet. */
export const voyage: Dessinateur = (l) => {
  const { largeur: W, hauteur: H, rail } = l;
  const a = new Assemblage();
  const nom = l.cadre('#nom');
  const mots = document.querySelectorAll('#nom span');
  const droite = Math.max(...[...mots].map((m) => texteDe(m).right));
  const base = nom.bottom + 0.09 * nom.height;
  const fond = l.cadre('.fond-region');
  const s = calerFeuille(W, fond.top + feuille.ploemeurY * W);
  const route = troncons.approche.map((p) => placer(s, p));
  const cote = route[0]!;
  const bord = l.etroit ? W - rail : Math.min(W - rail, droite + 0.06 * W);
  a.puis(
    W >= 1000
      ? traversee(W, Math.min(W - 60, droite), base + 0.08 * nom.height, cote)
      : gps([
          [-14, base], [droite * 0.55, base - 1], [Math.min(droite, bord - 30), base],
          [bord - 6, base + 26], [bord, base + 70], [bord, Math.max(base + 90, cote[1] - 0.24 * W)],
          [cote[0] + 0.2 * W, cote[1] - 0.1 * W], cote,
        ]),
    cote[1],
  );
  const [px, py] = placer(s, lieux.ploemeur);
  a.puis(route.slice(1), py);

  const etapes = [...document.querySelectorAll<HTMLElement>('.etape')];
  if (l.etroit) {
    const premier = l.cadre(etapes[0]!.querySelector('.numero')!);
    a.puis(gps([[px, py], [px - 0.13 * W, py + 26], [rail + 24, py + 62], [rail, py + 116], [rail, premier.top - 10]], 2).slice(1), premier.top);
  }
  bandes.forEach((b, i) => {
    const r = l.cadre(`[data-bande="${b.id}"] svg`);
    const k = r.width / b.largeur;
    const c = calerBande(b);
    const trace = troncons[b.troncon].map((p): Point => {
      const [bx, by] = placer(c, p);
      return [r.left + bx * k, r.top + by * k];
    });
    const debut = trace[0]!;
    const fin = trace[trace.length - 1]!;
    if (l.etroit) {
      a.puis([[rail, r.top - 40]], r.top - 40);
      a.puis(gps([[rail, r.top - 40], [rail + 4, r.top + 4], [debut[0] - 34, debut[1] - 22], debut], i).slice(1), debut[1]);
    } else if (i === 0) {
      const titre = texteDe(document.querySelector('#titre-parcours')!).right;
      const libre = borner(Math.max(debut[0], titre + 44), 0, W - rail);
      const tete = l.cadre('.parcours-tete');
      a.puis(gps([[px, py], [px + 0.12 * W, py + 34], [libre - 0.1 * W, tete.top - 34], [libre, tete.top + 40], [libre, tete.bottom - 20], [debut[0] + 6, debut[1] - 50], debut], 3).slice(1), debut[1]);
    } else {
      const [dx, dy] = a.points[a.points.length - 1]!;
      a.puis(gps([[dx, dy], [dx, dy + 40], [debut[0], debut[1] - 40], debut], i).slice(1), debut[1]);
    }
    a.puis(trace.slice(1), fin[1]);
    if (l.etroit) {
      a.puis(gps([fin, [fin[0] - 30, fin[1] + 24], [rail + 6, r.bottom], [rail, r.bottom + 44]], i + 5).slice(1), r.bottom + 44);
    }
  });
  // Le trait finit au pied du profil, dont le premier point dépasse sur la carte.
  const [fx, fy] = a.points[a.points.length - 1]!;
  const crete = hauteurCrete();
  const pied = H - (1 - profil.points[0]![1]) * crete;
  if (l.etroit) a.puis(gps([[fx, fy], [rail, (fy + pied) / 2], [rail, pied]], 9).slice(1), pied);
  else {
    // Il contourne le texte de la dernière étape par la droite, puis passe entre lui et la crête.
    const dernier = texteDe(etapes[etapes.length - 1]!.querySelector('.cartouche')!);
    const cote = Math.min(W - rail, Math.max(fx, dernier.right + 44));
    const haut = H - crete;
    a.puis(
      gps([
        [fx, fy], [melanger(fx, cote, 0.7), fy + 70], [cote, fy + 170], [cote, Math.max(fy + 190, haut - 170)], [cote - 56, haut - 66],
        [0.56 * W, haut - 30], [0.3 * W, haut - 20], [rail + 50, haut - 6], [rail, pied],
      ], 9).slice(1),
      pied,
    );
  }
  return a.plan;
};

const hauteurCrete = (): number => document.querySelector('[data-crete]')!.getBoundingClientRect().height;

/** Le profil du parcours, d'un bord à l'autre ; puis le trait revient à gauche, sous le texte. */
export const projets: Dessinateur = (l) => {
  const { largeur: W, hauteur: H, rail } = l;
  const r = l.cadre('[data-crete]');
  const crete = profil.points.map(([x, y]): Point => [r.left + x * r.width, r.top + y * r.height]);
  const fin = crete[crete.length - 1]!;
  const droite = fin[0];
  const titre = l.cadre('h2');
  const texte = l.cadre('p');
  const empile = texte.top > titre.bottom;
  const y = empile ? (texte.bottom + H) / 2 : titre.bottom + 40;
  const coude = empile ? 34 : 130;
  return new Assemblage()
    .puis(crete, crete[0]![1] + 0.3 * r.width)
    .puis(gps([fin, [droite, 60], [droite, y - 1.6 * coude], [droite - 0.45 * coude, y - 0.3 * coude], [droite - 1.7 * coude, y + 3], [W * 0.5, y], [rail + coude, y + 4], [rail + 0.1 * coude, y + 0.55 * coude], [rail, y + 1.1 * coude], [rail, Math.max(y + 1.2 * coude, H - 20)], [rail, H + RACCORD]], 4).slice(1), H)
    .plan;
};

/** Le message du diagramme : d'un système à l'autre, outil après outil. */
export const entreprise: Dessinateur = (l) => {
  const { entree: x0, hauteur: H, rail } = l;
  const centre = (e: Element): Point => {
    const r = l.cadre(e);
    return [l.net(r.left + r.width / 2), l.net(r.top + r.height / 2)];
  };
  const noeuds = [...document.querySelectorAll('.noeud')].map(centre);
  const [premier, dernier] = [noeuds[0]!, noeuds[noeuds.length - 1]!];
  const haut = l.cadre('.sequence').top;
  // Grand écran : le trait court sur le filet, sous les noms des systèmes. Sinon il passe sous le titre.
  const noms = document.querySelector<HTMLElement>('.systemes')!.offsetHeight;
  const y = l.net(noms ? haut + noms + 3 : (l.cadre('.entreprise-tete').bottom + haut) / 2);
  // Petit écran et tablette : les lignes de vie sont serrées à gauche, le trait reprend la marge.
  const serre = l.cadre('.outils').width * 0.3 > dernier[0];
  const sortie = serre ? rail : dernier[0];
  const angles: Point[] = [[x0, 0], [x0, y], [premier[0], y], ...noeuds];
  const bas = Math.min(H - 30, dernier[1] + 120);
  if (serre) angles.push([dernier[0], bas], [sortie, bas]);
  angles.push([sortie, H + RACCORD]);
  // Le virage tient dans la marge : il ne passe pas derrière les noms.
  const virage = noms ? rail : 60;
  const points = arrondir(angles, (i) => (i < 3 ? virage : 14));
  // Chaque message part quand son texte arrive au milieu de l'écran.
  const ancres: Ancre[] = [[0, 0]];
  let i = 0;
  for (const [nx, ny] of noeuds) {
    while (i < points.length - 1 && Math.hypot(points[i]![0] - nx, points[i]![1] - ny) > 16) i++;
    ancres.push([i, Math.max(ancres[ancres.length - 1]![1] + 1, ny + (ancres.length % 2 ? -0.03 : 0.09) * l.vue)]);
  }
  ancres.push([points.length - 1, Math.max(H, ancres[ancres.length - 1]![1] + 1)]);
  return { points, ancres };
};

/** Compétences : le trait souligne le titre et reprend la marge de gauche. */
export const competences: Dessinateur = (l) => {
  const { entree: x0, hauteur: H, rail } = l;
  const y = l.net((l.cadre('header').bottom + l.cadre('.index').top) / 2);
  if (Math.abs(x0 - rail) < 2) return { points: gps([[x0, 0], [x0, H / 3], [x0, (2 * H) / 3], [x0, H + RACCORD]]) };
  return { points: arrondir([[x0, 0], [x0, y], [rail, y], [rail, H + RACCORD]], 60) };
};

/** Arrivée : le trait fait le tour de la carte de finisher et se referme. */
export const arrivee: Dessinateur = (l) => {
  const { entree: x0, vue } = l;
  const carte = l.cadre('[data-finisher]');
  const c = { left: l.net(carte.left), right: l.net(carte.right), top: l.net(carte.top), bottom: l.net(carte.bottom) };
  const r = 26;
  const tour = arrondir(
    [[c.left, c.top + r], [c.left, c.bottom], [c.right, c.bottom], [c.right, c.top], [c.left, c.top], [c.left, c.top + r + 1]],
    r,
  );
  const d = Math.min(90, c.top);
  const approche = lisser([[x0, 0], [x0, c.top - 0.9 * d], [melanger(x0, c.left, 0.3), c.top - 0.55 * d], [melanger(x0, c.left, 0.85), c.top - 0.13 * d], [c.left, c.top + r]]);
  const points = [...approche, ...tour.slice(1)];
  return {
    points,
    ancres: [[0, 0], [approche.length - 1, c.top + 0.1 * vue], [points.length - 1, Math.min(c.bottom + 0.06 * vue, l.hauteur - 4)]],
  };
};
