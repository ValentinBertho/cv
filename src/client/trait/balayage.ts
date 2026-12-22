/**
 * Diwall : le trait descend le long d'un bord et balaie la liste d'un bord à l'autre,
 * comme une analyse. En bas de la liste il se pose, puis repart de l'autre côté.
 */
import { adoucir, borner, melanger } from '../boucle.ts';
import { arrondir, Polyligne, type Point } from './polyligne.ts';
import { Segment, type Lieux, type Plan } from './segment.ts';

const RAYON = 26;

export class Balayage extends Segment {
  private liste = { haut: 0, bas: 0 };
  private lignes: { e: HTMLElement; y: number }[] = [];
  private bords: [number, number] = [0, 0];
  private descente: Point[] = [];
  private vue = 800;
  private barre = -1;
  private sortieBarre = -1;
  private tranche = -1;

  constructor(hote: HTMLElement) {
    super(hote, (l) => this.preparer(l));
  }

  private preparer(l: Lieux): Plan {
    const liste = l.cadre('[data-changements]');
    const { entree: x0, largeur: W, rail } = l;
    const aGauche = x0 < W / 2;
    const petit = l.etroit ? rail / 2 : rail;
    this.vue = l.vue;
    this.liste = { haut: liste.top, bas: liste.bottom };
    this.bords = aGauche ? [x0, W - petit] : [x0, rail];
    this.lignes = [...this.hote.querySelectorAll<HTMLElement>('.changement')].map((e) => ({ e, y: l.cadre(e).top }));
    this.descente = [[x0, -3], [x0, liste.top]];
    this.barre = this.tranche = -1;
    return { points: this.chemin(liste.bottom, true) };
  }

  /** Le trait quand la barre est à la hauteur `y`, avec ou sans la sortie. */
  private chemin(y: number, sortie: boolean): Point[] {
    const [a, b] = this.bords;
    const bas = this.hauteur + 3;
    const points: Point[] = sortie ? [[a, -3], [a, y], [b, y], [b, bas]] : [[a, -3], [a, y], [b, y]];
    return arrondir(points, RAYON);
  }

  /**
   * Hauteur de la barre pour un stylo à la hauteur `y`. Elle attend sur le filet entre deux
   * éléments et traverse le texte d'un geste : elle ne s'arrête pas dessus.
   */
  private palier(y: number): number {
    const filets = [...this.lignes.map((l) => l.y), this.liste.bas];
    const i = filets.findLastIndex((f) => f <= y);
    if (i < 0 || i === filets.length - 1) return y;
    const [a, b] = [filets[i]!, filets[i + 1]!];
    return melanger(a, b, adoucir(borner(((y - a) / (b - a) - 0.3) / 0.42)));
  }

  override avancer(stylo: number): void {
    const { haut, bas } = this.liste;
    const y = this.palier(stylo);
    for (const { e, y: ligne } of this.lignes) {
      e.toggleAttribute('data-vu', y > ligne + 40);
      e.toggleAttribute('data-barre', Math.abs(y - ligne) < 4);
    }
    if (stylo >= bas) {
      // La barre est posée : la suite est un trait ordinaire.
      if (this.barre !== bas) {
        this.barre = bas;
        const points = this.chemin(bas, true);
        const n = points.length - 1;
        this.poser({ points, ancres: [[0, -2], [n - 1, bas - 1], [n, this.hauteur]] });
      }
      super.avancer(stylo);
      return;
    }
    if (stylo < haut) {
      if (this.barre !== haut) {
        this.barre = haut;
        this.poser({ points: this.descente, ancres: [[0, 0], [1, haut]] });
      }
      super.avancer(stylo);
      return;
    }
    const sortie = Math.min(1, (stylo - haut) / (0.16 * this.vue));
    if (y === this.barre && sortie === this.sortieBarre) return;
    this.barre = y;
    this.sortieBarre = sortie;
    const points = this.chemin(y, false);
    this.poly = new Polyligne(points);
    // Tout ce qui est déjà descendu est posé par tranches ; la barre vit sur sa couche.
    const pas = Math.max(320, this.vue * 0.5);
    const tranche = haut + Math.floor((y - haut) / pas) * pas - RAYON - 4;
    if (tranche !== this.tranche) {
      this.tranche = tranche;
      this.fixer(tranche);
      const [a, b] = this.bords;
      this.cadrer([Math.min(a, b), tranche - 8, Math.max(a, b), tranche + pas + RAYON + 4]);
    }
    const montee = this.poly.longueur - Math.abs(this.bords[1] - this.bords[0]);
    this.animer(montee + (this.poly.longueur - montee) * sortie, tranche + 3);
  }

  override poser(plan: Plan): void {
    this.tranche = -1;
    super.poser(plan);
  }
}
