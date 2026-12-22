/**
 * La ligne entière : une suite de sections, un seul stylo.
 *
 * Le stylo est une hauteur dans la page, aux deux tiers de l'écran. Il descend avec le
 * défilement et ne remonte jamais : ce qui est tracé reste tracé.
 */
import { adoucir, amortir, borner, reveiller } from '../boucle.ts';
import type { Scene } from './scene.ts';
import type { Lieux, Segment } from './segment.ts';

const STYLO = 0.66;
const DUREE_DEPART = 1500;

export class Ligne {
  private stylo = 0;
  private cible = 0;
  private age = 0;
  private pret = false;

  /**
   * @param segments les sections, de haut en bas ; la première est le voyage
   * @param scene la grande feuille, qui remplace la première section sur grand écran
   */
  constructor(
    private readonly segments: Segment[],
    private readonly scene: Scene,
    private readonly mode: { scene: boolean; immobile: boolean; etroit: boolean },
  ) {}

  /** Relit la mise en page et redessine tout. */
  mesurer(): void {
    const { segments, scene, mode } = this;
    const avant = segments.map((s) => [s.haut, s.hauteur] as const);
    segments[0]!.visible = !mode.scene;
    if (mode.scene) scene.mesurer();
    let entree = 0;
    segments.forEach((s, i) => {
      const r = s.hote.getBoundingClientRect();
      s.haut = r.top + window.scrollY;
      s.hauteur = r.height;
      if (i === 0 && mode.scene) {
        entree = scene.sortie;
        return;
      }
      s.entree = entree;
      s.poser(s.dessiner(this.lieux(s)));
      entree = s.sortie;
    });
    // Si le contenu au-dessus a changé de hauteur, le stylo garde sa place dans sa section.
    if (this.pret) this.stylo = replacer(this.stylo, avant, segments);
    this.pret = true;
    this.viser();
    if (mode.immobile) this.stylo = Infinity;
    this.dessiner();
    reveiller();
  }

  /** Redessine une seule section, quand une démo la transforme. */
  refaire(s: Segment): void {
    s.poser(s.dessiner(this.lieux(s)));
    s.avancer(this.stylo - s.haut);
  }

  private lieux(s: Segment): Lieux {
    const r = s.hote.getBoundingClientRect();
    // Un trait d'épaisseur impaire se pose au milieu d'un pixel, un trait pair entre deux.
    const demi = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--trait')) % 2) / 2;
    const net = (v: number) => Math.round(v - demi) + demi;
    return {
      entree: s.entree,
      largeur: r.width,
      hauteur: r.height,
      vue: window.innerHeight,
      etroit: this.mode.etroit,
      rail: net(parseFloat(getComputedStyle(this.segments[1]!.hote).paddingLeft) / 2),
      net,
      cadre: (e) => {
        const x = (typeof e === 'string' ? s.hote.querySelector(e)! : e).getBoundingClientRect();
        return new DOMRect(x.left - r.left, x.top - r.top, x.width, x.height);
      },
    };
  }

  /** Amène le stylo au moins jusqu'à cette hauteur de la page : le visiteur se sert du trait. */
  forcer(y: number): void {
    this.cible = Math.max(this.cible, y);
    reveiller();
  }

  viser(): void {
    const H = window.innerHeight;
    const reste = document.documentElement.scrollHeight - H - window.scrollY;
    // Dans le dernier écran, le stylo descend jusqu'au bas de la page.
    const part = STYLO + (1 - STYLO) * adoucir(borner(1 - reste / (0.8 * H)));
    this.cible = Math.max(this.cible, window.scrollY + part * H);
  }

  /** Une image. Renvoie `true` tant que le trait avance. */
  avancer(delta: number): boolean {
    const { mode, scene } = this;
    if (mode.immobile || !this.pret) return false;
    let encore = mode.scene && scene.avancer(window.scrollY, delta);
    if (this.stylo !== this.cible) {
      this.age += delta;
      const depart = this.age < DUREE_DEPART && window.scrollY < 10;
      const suivant = amortir(this.stylo, this.cible, delta, depart ? 420 : 95);
      this.stylo = Math.abs(this.cible - suivant) < 0.3 ? this.cible : suivant;
      this.dessiner();
      encore ||= this.stylo !== this.cible;
    }
    for (const s of this.segments) if (s.vivre(delta)) encore = true;
    return encore;
  }

  private dessiner(): void {
    this.segments.forEach((s, i) => {
      if (i || !this.mode.scene) s.avancer(this.stylo - s.haut);
    });
  }
}

function replacer(stylo: number, avant: (readonly [number, number])[], apres: Segment[]): number {
  for (let i = avant.length - 1; i >= 0; i--) {
    const [haut, hauteur] = avant[i]!;
    if (stylo >= haut && hauteur > 0) return apres[i]!.haut + ((stylo - haut) / hauteur) * apres[i]!.hauteur;
  }
  return stylo;
}
