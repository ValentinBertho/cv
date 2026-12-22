/**
 * Grand écran : la feuille de carte reste en place et le défilement fait avancer le trait,
 * du nom jusqu'à Nantes, avec un changement d'échelle à La Chapelle-sur-Erdre.
 */
import {
  calerFeuille, eaux, echelle, lieux, matrice, placer, poser, profil, reperes, troncons, UNITE_VALLEE,
  type NomTroncon, type Point, type Similitude,
} from '../../carte/geometrie.ts';
import type { Lieu } from '../../types.ts';
import { adoucir, amortir, borner, melanger } from '../boucle.ts';
import { lisser, traversee, trembler } from './polyligne.ts';

/** Les tronçons du voyage, dans l'ordre. Le premier et le dernier sont libres. */
const ROUTES: NomTroncon[] = ['approche', 'ploemeurVannes', 'vannesChapelle', 'chapelleNantes', 'nantesChapelle'];
const [LIBRE, PLOEMEUR, VANNES, OLEAP, NANTES, MISMO, SORTIE] = [0.86, 2, 3, 4, 5, 6, 7] as const;
const ORDRE: Record<Lieu, number> = { ploemeur: PLOEMEUR, vannes: VANNES, chapelle: OLEAP, nantes: NANTES };
/** Côté où écrire le nom d'une étape sur la carte de Bretagne, à l'écart du trait. */
const COTES: Record<Lieu, string> = { ploemeur: 'bas', vannes: 'haut', chapelle: 'gauche', nantes: 'droite' };
const DUREE_DEPART = 1700;

/** Une suite de points et ses longueurs, à projeter selon la vue. */
interface Troncon {
  points: readonly Point[];
  cumul: number[];
}
const mesurer = (points: readonly Point[]): Troncon => {
  const cumul = [0];
  for (let i = 1; i < points.length; i++) {
    cumul.push(cumul[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  }
  return { points, cumul };
};
const routes = ROUTES.map((nom) => mesurer(troncons[nom]));
const TERRAIN: Similitude = { ar: 1, ai: 0, br: 0, bi: 0 };

const ecrire = (n: number): string => String(Math.round(n * 10) / 10);

/** Tracé d'un tronçon jusqu'à la fraction `f`, et position de son bout. */
function projeter({ points, cumul }: Troncon, s: Similitude | null, f: number): { d: string; bout: Point } {
  const vers = (p: Point): Point => (s ? placer(s, p) : p);
  const cible = f * cumul[cumul.length - 1]!;
  let d = '';
  for (let i = 0; i < points.length; i++) {
    if (cumul[i]! > cible) {
      const t = (cible - cumul[i - 1]!) / (cumul[i]! - cumul[i - 1]!);
      const [a, b] = [points[i - 1]!, points[i]!];
      const bout = vers([melanger(a[0], b[0], t), melanger(a[1], b[1], t)]);
      return { d: `${d}L${ecrire(bout[0])} ${ecrire(bout[1])}`, bout };
    }
    const [x, y] = vers(points[i]!);
    d += `L${ecrire(x)} ${ecrire(y)}`;
  }
  return { d, bout: vers(points[points.length - 1]!) };
}

/** Interpolation linéaire par morceaux dans une liste de couples croissants. */
function lire(table: readonly (readonly [number, number])[], x: number): number {
  if (x <= table[0]![0]) return table[0]![1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i]!;
    if (x < x1) {
      const [x0, y0] = table[i - 1]!;
      return melanger(y0, y1, (x - x0) / (x1 - x0));
    }
  }
  return table[table.length - 1]![1];
}

export class Scene {
  /** Abscisse à laquelle le trait quitte la feuille : le pied du profil des 198 km. */
  sortie = 0;
  /** Hauteur de ce point au-dessus du bas de la feuille. */
  private pied = 0;
  private W = 0;
  private H = 0;
  private region: Similitude = TERRAIN;
  private vallee: Similitude = TERRAIN;
  private hautRegion = 0;
  private libre: Troncon = mesurer([[0, 0], [1, 1]]);
  private etapes: [number, number][] = [[0, 0]];
  private zoom: [number, number] = [0, 1];
  private defilement = -1;
  private age = 0;
  private atteint = 0;
  private vue = -1;
  /** La vallée est déjà peinte, mais invisible : elle apparaîtra sans à-coup. */
  private prete = false;
  private fini: string[] = [];
  private readonly $ = {} as Record<
    'region' | 'nomsRegion' | 'papier' | 'vallee' | 'nomsVallee' | 'barre' | 'svg', HTMLElement
  > & { gaine: Element; ligne: Element; pointe: Element; jalons: HTMLElement[]; villes: HTMLElement[]; cartes: HTMLElement[] };

  constructor(private readonly hote: HTMLElement) {
    const un = (s: string) => hote.querySelector<HTMLElement>(s)!;
    const svg = un('[data-trait="voyage"]');
    svg.innerHTML = '<path class="gaine"/><path class="ligne"/><circle class="pointe" r="8"/>';
    this.$ = {
      region: un('.fond-region'), nomsRegion: un('.noms-region'), papier: un('.papier'),
      vallee: un('.fond-vallee'), nomsVallee: un('.noms-vallee'), barre: un('[data-barre]'), svg,
      gaine: svg.children[0]!, ligne: svg.children[1]!, pointe: svg.children[2]!,
      jalons: [...hote.querySelectorAll<HTMLElement>('[data-jalon]')],
      villes: [...hote.querySelectorAll<HTMLElement>('[data-repere]')],
      cartes: [...hote.querySelectorAll<HTMLElement>('.cartouche')],
    };
  }

  mesurer(): void {
    const { $, hote } = this;
    const W = (this.W = hote.clientWidth);
    const H = (this.H = window.innerHeight);
    const haut = hote.getBoundingClientRect().top + window.scrollY;
    this.region = calerFeuille(W, 1.3 * H);
    // Échelle de la vallée : La Chapelle et Nantes tiennent dans la hauteur, sans sortir des données.
    const metresParPixel = Math.min(9070 / (0.46 * H), 19500 / (0.62 * W));
    this.vallee = poser(lieux.chapelle, [0.62 * W, 1.24 * H], 10 / metresParPixel);
    this.hautRegion = $.region.offsetTop;
    const crete = document.querySelector('[data-crete]')!.getBoundingClientRect();
    this.sortie = crete.left;
    this.pied = (1 - profil.points[0]![1]) * crete.height;

    // Du nom à la baie de Saint-Brieuc, par la Manche.
    const nom = hote.querySelector('#nom')!.getBoundingClientRect();
    const texte = document.createRange();
    texte.selectNodeContents(hote.querySelector('#nom')!);
    const droite = Math.min(W - 60, texte.getBoundingClientRect().right);
    const base = nom.bottom + window.scrollY - haut + 0.17 * nom.height;
    this.libre = mesurer(traversee(W, droite, base, placer(this.region, troncons.approche[0]!)));

    // Le défilement auquel chaque étape est lue : sa carte de texte est au milieu de l'écran.
    const lecture = $.cartes.map((c) => {
      const r = c.getBoundingClientRect();
      return r.top + r.height / 2 + window.scrollY - haut - 0.52 * H;
    });
    const pause = 0.17 * H;
    const [s1, s2, s3, s4, s5] = lecture as [number, number, number, number, number];
    this.zoom = [s3 + 0.02 * H, s3 + 0.62 * H];
    this.etapes = [
      [0, LIBRE], [0.1 * H, 1], [Math.min(1.02 * H, s1 - pause), PLOEMEUR],
      [s1 + pause, PLOEMEUR], [s2 - pause, VANNES],
      [s2 + pause, VANNES], [s3 - pause, OLEAP],
      [s3 + 0.5 * H, OLEAP], [s4 - pause, NANTES],
      [s4 + pause, NANTES], [s5 - pause, MISMO],
      [s5 + pause, MISMO], [hote.offsetHeight - this.pied - 0.66 * H, SORTIE],
    ];

    const cadre = `0 0 ${W} ${H}`;
    $.vallee.setAttribute('viewBox', cadre);
    $.vallee.querySelector('g')!.setAttribute('transform', matrice({ ...this.vallee, bi: this.vallee.bi - H }, UNITE_VALLEE));
    this.vue = -1;
    this.defilement = -1;
    if (!this.prete) {
      const auCalme = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1200));
      auCalme(() => {
        this.prete = true;
        if (this.vue <= 0) this.cacherVallee();
      });
    }
  }

  private cacherVallee(): void {
    const { style } = this.$.vallee;
    style.visibility = this.prete ? 'visible' : 'hidden';
    style.opacity = '0.001';
    style.transform = '';
  }

  /** Dessine l'image courante. Renvoie `true` si le mouvement n'est pas fini. */
  avancer(defilement: number, delta: number): boolean {
    const avant = this.defilement;
    this.defilement = avant < 0 ? defilement : amortir(avant, defilement, delta, 95);
    this.age = defilement > this.H * 0.5 ? DUREE_DEPART : Math.min(DUREE_DEPART, this.age + delta);
    const s = this.defilement;
    const zoom = adoucir(borner((s - this.zoom[0]) / (this.zoom[1] - this.zoom[0])));
    const ici = lire(this.etapes, s) * adoucir(this.age / DUREE_DEPART);
    if (s === avant && ici === this.atteint && zoom === this.vue) return false;
    this.atteint = Math.max(this.atteint, ici);
    const c = this.camera(zoom);
    if (zoom !== this.vue) {
      this.vue = zoom;
      this.fini = [];
      this.poserFonds(zoom, c);
    }
    this.tracer(c, ici);
    for (const j of this.$.jalons) {
      const lieu = j.dataset.jalon as Lieu;
      j.toggleAttribute('data-visible', this.atteint >= ORDRE[lieu] - 0.02 && (lieu !== 'nantes' || zoom > 0.7));
      const present = Math.abs(ici - ORDRE[lieu]) < 0.004 || (lieu === 'chapelle' && Math.abs(ici - MISMO) < 0.004);
      j.toggleAttribute('data-ici', present);
    }
    return this.defilement !== defilement || this.age < DUREE_DEPART;
  }

  private camera(t: number): Similitude {
    const a = echelle(this.region) * (echelle(this.vallee) / echelle(this.region)) ** t;
    const de = placer(this.region, lieux.chapelle);
    const vers = placer(this.vallee, lieux.chapelle);
    return poser(lieux.chapelle, [melanger(de[0], vers[0], t), melanger(de[1], vers[1], t)], a);
  }

  private poserFonds(t: number, c: Similitude): void {
    const { $, H, W } = this;
    const [x, y] = placer(c, lieux.chapelle);
    const depuis = (base: Similitude, haut: number): string => {
      const k = echelle(c) / echelle(base);
      const [x0, y0] = placer(base, lieux.chapelle);
      return `translate(${x - k * x0}px, ${y - haut - k * (y0 - haut)}px) scale(${k})`;
    };
    const fondu = borner((t - 0.34) / 0.44);
    $.region.style.transform = t ? depuis(this.region, this.hautRegion) : '';
    $.region.style.visibility = fondu < 1 ? '' : 'hidden';
    $.nomsRegion.style.opacity = String(borner(1 - t * 9));
    $.papier.style.opacity = String(fondu);
    $.nomsVallee.style.visibility = fondu > 0 ? 'visible' : 'hidden';
    if (fondu > 0) {
      $.vallee.style.visibility = 'visible';
      $.vallee.style.opacity = String(borner((t - 0.46) / 0.4, 0.001));
      $.vallee.style.transform = depuis(this.vallee, H);
    } else this.cacherVallee();
    $.nomsVallee.style.opacity = String(borner((t - 0.8) * 5));
    if (t > 0.75) {
      for (const v of $.villes) {
        const [vx, vy] = placer(c, (reperes.vallee[v.dataset.repere!] ?? eaux[v.dataset.repere!])!);
        v.style.transform = `translate(${vx}px, ${vy}px) translate(-2px, -50%)`;
        v.style.visibility = vx < W * 0.36 || vx > W - 90 || vy > 2 * H - 30 || vy < H + 60 ? 'hidden' : '';
      }
    }
    for (const j of $.jalons) {
      const [jx, jy] = placer(c, lieux[j.dataset.jalon as Lieu]);
      j.style.transform = `translate(${jx}px, ${jy}px)`;
      j.dataset.cote = t > 0.5 ? 'droite' : COTES[j.dataset.jalon as Lieu];
    }
    // Barre d'échelle : la plus longue des longueurs rondes qui tient dans 15 % de la largeur.
    const parKilometre = 100 * echelle(c);
    const km = [50, 20, 10, 5, 2, 1].find((n) => n * parKilometre < 0.15 * W) ?? 1;
    $.barre.textContent = `${km}\u00a0km`;
    $.barre.style.width = `${km * parKilometre}px`;
    $.barre.style.transform = `translateX(${0.4 * W}px)`;
  }

  private tracer(c: Similitude, ici: number): void {
    const { H } = this;
    const total = this.atteint;
    let d = '';
    let bout: Point = [0, 0];
    for (let i = 0; i < SORTIE && total > i; i++) {
      const troncon = this.troncon(i, c);
      const s = i > 0 && i < MISMO ? c : null;
      const f = borner(total - i);
      if (f === 1 && i <= ici && ici < i + 1) bout = projeter(troncon, s, ici - i).bout;
      if (f === 1) d += this.fini[i] ??= projeter(troncon, s, 1).d;
      else {
        const p = projeter(troncon, s, f);
        d += p.d;
        if (ici >= i) bout = p.bout;
      }
      if (f < 1) break;
    }
    if (ici >= SORTIE) bout = [-40, 2 * H];
    d = d && 'M' + d.slice(1);
    this.$.gaine.setAttribute('d', d);
    this.$.ligne.setAttribute('d', d);
    this.$.pointe.setAttribute('cx', ecrire(bout[0]));
    this.$.pointe.setAttribute('cy', ecrire(bout[1]));
  }

  /** Le tronçon n° i. Le dernier part de La Chapelle et rejoint le pied du profil, en bas à gauche. */
  private troncon(i: number, c: Similitude): Troncon {
    if (i === 0) return this.libre;
    if (i <= routes.length) return routes[i - 1]!;
    const { W, H, sortie } = this;
    const [x, y] = placer(c, lieux.chapelle);
    const bas = 2 * H - this.pied;
    return mesurer(
      trembler(
        lisser([
          [x, y], [x - 0.05 * W, y + 0.02 * H], [x - 0.14 * W, y + 0.08 * H], [x - 0.25 * W, y + 0.22 * H],
          [x - 0.36 * W, melanger(y, bas, 0.55)], [x - 0.48 * W, melanger(y, bas, 0.78)], [sortie + 0.03 * W, bas - 0.08 * H], [sortie, bas],
        ]),
        1.3,
      ),
    );
  }
}
