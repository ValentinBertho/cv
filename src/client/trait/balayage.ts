/**
 * Diwall : le trait descend le long d'un bord et balaie la liste d'un bord à l'autre,
 * comme une analyse. La barre se pose sur le filet au-dessus d'un élément ; quand le visiteur
 * l'a lu à moitié, elle le traverse d'un geste et se pose au filet suivant. En bas de la liste,
 * le trait repart de l'autre côté.
 */
import { adoucir, amortir, borner, melanger } from '../boucle.ts';
import { arrondir, Polyligne, type Point } from './polyligne.ts';
import { RACCORD, Segment, type Lieux, type Plan } from './segment.ts';

const RAYON = 26;

export class Balayage extends Segment {
  private lignes: HTMLElement[] = [];
  /** Hauteur du filet au-dessus de chaque élément, puis du bas de la liste. */
  private filets: number[] = [0, 0];
  private bords: [number, number] = [0, 0];
  private vue = 800;
  private stylo = 0;
  /** Filet où la barre est posée, ou vers lequel elle descend. */
  private rang = 0;
  private barre = 0;
  private depart = 0;
  private temps = 0;
  /** Le stylo du trait qui repart, une fois la liste balayée. */
  private suite = 0;
  private pose: '' | 'descente' | 'barre' | 'suite' = '';
  private tranche = -1;

  constructor(hote: HTMLElement) {
    super(hote, (l) => this.preparer(l));
  }

  private get sommet(): number {
    return this.filets[0]!;
  }

  private get pied(): number {
    return this.filets[this.filets.length - 1]!;
  }

  private preparer(l: Lieux): Plan {
    const { entree: x0, largeur: W, rail } = l;
    this.vue = l.vue;
    this.bords = x0 < W / 2 ? [x0, W - (l.etroit ? rail / 2 : rail)] : [x0, rail];
    this.lignes = [...this.hote.querySelectorAll<HTMLElement>('.changement')];
    this.filets = [...this.lignes.map((e) => l.cadre(e).top), l.cadre('[data-changements]').bottom];
    // Un verdict déplié a pu déplacer les filets : la barre reste sur le sien.
    this.barre = this.filets[this.rang]!;
    this.suite = Math.max(this.suite, this.pied);
    this.pose = '';
    return { points: this.chemin(this.pied, true) };
  }

  /** Le trait quand la barre est à la hauteur `y`, avec ou sans la sortie. */
  private chemin(y: number, sortie: boolean): Point[] {
    const [a, b] = this.bords;
    const points: Point[] = [[a, -RACCORD], [a, y], [b, y]];
    if (sortie) points.push([b, this.hauteur + RACCORD]);
    return arrondir(points, RAYON);
  }

  override avancer(stylo: number): void {
    this.stylo = stylo;
    const { filets } = this;
    const dernier = filets.length - 1;
    let rang = this.rang;
    while (rang < dernier && stylo > melanger(filets[rang]!, filets[rang + 1]!, 0.5)) rang++;
    if (rang !== this.rang) {
      this.rang = rang;
      this.depart = this.barre;
      this.temps = 0;
    }
    if (stylo > this.hauteur - 40) {
      // Le visiteur est déjà plus loin, ou tout est tracé d'avance.
      this.barre = this.pied;
      this.suite = stylo;
    }
    this.montrer();
  }

  override vivre(delta: number): boolean {
    const but = this.filets[this.rang]!;
    if (this.stylo < this.sommet) return false;
    if (this.barre < but) {
      this.temps += delta;
      const t = this.temps / borner((but - this.depart) * 1.4, 350, 750);
      this.barre = t < 1 ? melanger(this.depart, but, adoucir(t)) : but;
    } else if (this.barre === this.pied && this.suite < this.stylo) {
      const suite = amortir(this.suite, this.stylo, delta, 95);
      this.suite = this.stylo - suite < 0.3 ? this.stylo : suite;
    } else return false;
    this.montrer();
    return true;
  }

  private montrer(): void {
    const { stylo, barre, sommet: haut, pied: bas } = this;
    this.lignes.forEach((e, i) => {
      const y = this.filets[i]!;
      e.toggleAttribute('data-vu', stylo >= haut && barre > y + 40);
      e.toggleAttribute('data-barre', stylo >= haut && Math.abs(barre - y) < 4);
    });
    if (stylo < haut) {
      if (this.pose !== 'descente') {
        this.poser({ points: [[this.bords[0], -RACCORD], [this.bords[0], haut]], ancres: [[0, 0], [1, haut]] });
        this.pose = 'descente';
      }
      super.avancer(stylo);
    } else if (barre >= bas) {
      // La barre est posée : la suite est un trait ordinaire.
      if (this.pose !== 'suite') {
        const points = this.chemin(bas, true);
        const n = points.length - 1;
        this.poser({ points, ancres: [[0, -2], [n - 1, bas - 1], [n, this.hauteur]] });
        this.pose = 'suite';
      }
      super.avancer(this.suite);
    } else this.balayer(borner((stylo - haut) / (0.16 * this.vue)));
  }

  /** Dessine la barre, sortie du bord à la fraction `etendue`. */
  private balayer(etendue: number): void {
    const { barre: y, sommet: haut, vue } = this;
    this.pose = 'barre';
    this.poly = new Polyligne(this.chemin(y, false));
    // Tout ce qui est déjà descendu est posé par tranches ; la barre vit sur sa couche.
    const pas = Math.max(320, vue * 0.5);
    const tranche = haut + Math.floor((y - haut) / pas) * pas - RAYON - 4;
    if (tranche !== this.tranche) {
      this.tranche = tranche;
      this.fixer(tranche);
      const [a, b] = this.bords;
      this.cadrer([Math.min(a, b), tranche - 8, Math.max(a, b), tranche + pas + RAYON + 4]);
    }
    const montee = this.poly.longueur - Math.abs(this.bords[1] - this.bords[0]);
    this.animer(montee + (this.poly.longueur - montee) * etendue, tranche + RACCORD);
  }

  override poser(plan: Plan): void {
    this.tranche = -1;
    this.pose = '';
    super.poser(plan);
  }
}
