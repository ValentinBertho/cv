/**
 * Le morceau de trait d'une section.
 *
 * Pour rester fluide sur téléphone, seul le bout en cours est redessiné : il vit dans un
 * petit SVG sur sa propre couche. Tout ce qui est derrière est posé une fois pour toutes.
 */
import { Polyligne, type Ancre, type Point } from './polyligne.ts';

const SVG = 'http://www.w3.org/2000/svg';
const MORCEAU = 420;
const BORD = 14;
/** Le trait dépasse un peu en bas de chaque section : la suivante le recouvre, sans jour. */
export const RACCORD = 3;

export interface Plan {
  points: Point[];
  ancres?: Ancre[];
  /** Coups de stylo détachés du trait, posés quand il atteint le point `apres`. */
  marques?: { traits: (readonly Point[])[]; apres: number };
}

/** Ce qu'une section sait d'elle-même au moment de tracer. */
export interface Lieux {
  /** Abscisse d'arrivée du trait, en pixels. */
  entree: number;
  largeur: number;
  hauteur: number;
  /** Hauteur de la fenêtre. */
  vue: number;
  /** Petit écran : trait vertical dans la marge. */
  etroit: boolean;
  /** Marge de gauche et de droite où passe le trait. */
  rail: number;
  /** Cale une coordonnée sur la grille de l'écran : les bords du trait restent nets. */
  net: (v: number) => number;
  /** Rectangle d'un élément, dans le repère de la section. */
  cadre: (selecteur: string | Element) => DOMRect;
}

export type Dessinateur = (l: Lieux) => Plan;

function creer<T extends SVGElement>(nom: string, parent: Element, classe = ''): T {
  const e = document.createElementNS(SVG, nom) as T;
  if (classe) e.setAttribute('class', classe);
  parent.append(e);
  return e;
}

/** Un tracé et sa gaine, qui le détache du fond comme une route sur une carte. */
class Double {
  readonly svg: SVGSVGElement;
  private readonly gaine: SVGPathElement;
  private readonly ligne: SVGPathElement;

  constructor(parent: Element, classe: string) {
    this.svg = creer('svg', parent, classe);
    this.svg.setAttribute('aria-hidden', 'true');
    this.gaine = creer('path', this.svg, 'gaine');
    this.ligne = creer('path', this.svg, 'ligne');
  }

  tracer(gaine: string, ligne: string): void {
    this.gaine.setAttribute('d', gaine);
    this.ligne.setAttribute('d', ligne);
  }
}

export class Segment {
  /** Position et taille de la section dans la page. */
  haut = 0;
  hauteur = 0;
  /** Abscisse à laquelle le trait arrive de la section précédente. */
  entree = 0;
  protected poly = new Polyligne([]);
  private readonly fixe: Double;
  private readonly vif: Double;
  private readonly point: SVGCircleElement;
  private readonly marques: SVGPathElement;
  private seuilMarques = Infinity;
  /** Début du morceau en cours, ou -1 si tout est à redessiner. */
  private debut = -1;
  private longueur = -1;

  constructor(
    readonly hote: HTMLElement,
    readonly dessiner: Dessinateur,
    conteneur: Element = hote,
  ) {
    this.fixe = new Double(conteneur, 'trait');
    this.vif = new Double(conteneur, 'trait vif');
    this.marques = creer('path', this.fixe.svg, 'ligne');
    this.point = creer('circle', this.vif.svg, 'pointe');
    this.point.setAttribute('r', '7');
  }

  /** Abscisse de sortie, pour la section suivante. */
  get sortie(): number {
    return this.poly.points.at(-1)?.[0] ?? 0;
  }

  set visible(oui: boolean) {
    this.fixe.svg.style.display = oui ? '' : 'none';
    if (!oui) this.vif.svg.style.display = 'none';
    this.debut = this.longueur = -1;
  }

  poser(plan: Plan): void {
    const { points } = plan;
    this.poly = new Polyligne(points, plan.ancres ?? [[0, 0], [points.length - 1, this.hauteur]]);
    const { marques } = plan;
    this.seuilMarques = marques?.traits.length ? this.poly.cumul[marques.apres]! : Infinity;
    this.marques.setAttribute('d', (marques?.traits ?? []).map((t) => 'M' + t.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')).join(''));
    this.debut = this.longueur = -1;
  }

  /** Dessine le trait pour un stylo à la hauteur `y` de la section. */
  avancer(y: number): void {
    const l = this.poly.longueurPour(y);
    if (l === this.longueur) return;
    this.longueur = l;
    this.marques.style.display = l >= this.seuilMarques ? '' : 'none';
    const total = this.poly.longueur;
    const debut = l >= total ? total : Math.floor(l / MORCEAU) * MORCEAU;
    if (debut !== this.debut) {
      this.debut = debut;
      this.fixer(debut);
      this.cadrer(this.poly.cadre(debut - 8, debut + MORCEAU));
    }
    this.animer(l >= total ? 0 : l, debut);
  }

  /** Avance d'elle-même, sans défilement. Renvoie `true` tant que ça bouge. */
  vivre(_delta: number): boolean {
    return false;
  }

  /** La gaine a la couleur du fond de sa section : elle ne déborde pas chez la voisine. */
  private gaine(de: number, a: number): string {
    return this.poly.tracer(de, Math.min(a, this.poly.longueur - RACCORD));
  }

  /** Pose définitivement le trait jusqu'à la longueur `l`. */
  protected fixer(l: number): void {
    this.fixe.tracer(this.gaine(0, l), this.poly.tracer(0, l));
  }

  /** Place la petite couche mobile autour du morceau en cours. */
  protected cadrer([x0, y0, x1, y1]: readonly [number, number, number, number]): void {
    const [x, y] = [Math.floor(x0 - BORD), Math.floor(y0 - BORD)];
    const [w, h] = [Math.ceil(x1 - x + BORD), Math.ceil(y1 - y + BORD)];
    const { svg } = this.vif;
    Object.assign(svg.style, { transform: `translate(${x}px, ${y}px)`, width: `${w}px`, height: `${h}px` });
    svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  }

  /** Dessine le bout vivant entre `debut` et `l`, et la pointe. `l` = 0 : rien ne bouge ici. */
  protected animer(l: number, debut: number): void {
    this.vif.svg.style.display = l > 0 ? '' : 'none';
    if (l <= 0) return;
    this.vif.tracer(this.gaine(debut, l), this.poly.tracer(debut, l));
    const [x, y] = this.poly.pointe(l);
    this.point.setAttribute('cx', x.toFixed(1));
    this.point.setAttribute('cy', y.toFixed(1));
  }
}
