/** DARI Lab : le trait est la courbe d'allure de la séance, calculée pour le visiteur. */
import { calculerSeance, TEMPS_DEFAUT, TEMPS_MAX, TEMPS_MIN, type Seance } from '../../moteur/seance.ts';
import { formaterAllure, formaterTemps, lireTemps } from '../../moteur/vdot.ts';
import { amortir, borner } from '../boucle.ts';
import { arrondir, type Ancre, type Point } from '../trait/polyligne.ts';
import { RACCORD, type Dessinateur } from '../trait/segment.ts';

interface Textes {
  refus: string;
  echauffement: string;
  repetition: string;
  retour: string;
  endurance: string;
  seuil: string;
}

const REPERES = [150, 180, 210, 240, 270, 300, 330, 360, 390, 420, 450, 480, 540, 600, 660, 720, 780];
const MINUTES = [10, 20, 30, 40, 50, 60, 70, 80, 90];

export class DemoDari {
  /** Temps choisi, et temps dessiné : le second rattrape le premier. */
  private temps = TEMPS_DEFAUT;
  private dessine = TEMPS_DEFAUT;
  private touche = false;
  private readonly saisie: HTMLInputElement;
  private readonly curseur: HTMLInputElement;
  private readonly aide: HTMLElement;
  private readonly consigne: string;
  private readonly textes: Textes;
  private readonly aire: HTMLElement;
  private readonly fonds: { calme: Element; seuil: Element };
  private readonly etiquettes = new Map<string, HTMLElement>();

  constructor(
    private readonly hote: HTMLElement,
    private readonly redessiner: (utilise: boolean) => void,
  ) {
    const un = <T extends HTMLElement>(s: string) => hote.querySelector<T>(s)!;
    this.textes = JSON.parse(hote.dataset.textes!) as Textes;
    this.saisie = un<HTMLInputElement>('#chrono');
    this.curseur = un<HTMLInputElement>('[name="curseur"]');
    this.aide = un('[data-aide]');
    this.consigne = this.aide.textContent!;
    this.aire = un('[data-aire]');
    this.aire.innerHTML = '<svg aria-hidden="true"><path class="calme"/><path class="seuil"/></svg>';
    this.fonds = { calme: this.aire.querySelector('.calme')!, seuil: this.aire.querySelector('.seuil')! };

    this.curseur.addEventListener('input', () => this.choisir(Number(this.curseur.value), 'curseur'));
    this.saisie.addEventListener('input', () => {
      const s = lireTemps(this.saisie.value);
      if (s !== null && s >= TEMPS_MIN && s <= TEMPS_MAX) this.choisir(s, 'saisie');
    });
    this.saisie.addEventListener('focus', () => this.saisie.select());
    this.saisie.addEventListener('change', () => this.valider());
    this.saisie.addEventListener('keydown', (e) => {
      const pas = { ArrowUp: 15, ArrowDown: -15 }[e.key];
      if (!pas) return;
      e.preventDefault();
      this.choisir(this.temps + pas, 'pas');
    });
    un('form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.valider();
    });
    for (const b of hote.querySelectorAll<HTMLElement>('[data-pas]')) {
      b.addEventListener('click', () => this.choisir(this.temps + Number(b.dataset.pas), 'pas'));
    }
  }

  /** Le temps du visiteur, s'il l'a donné : la carte d'arrivée le reprend. */
  get reponse(): { temps: number; vdot: number } | null {
    return this.touche ? { temps: this.temps, vdot: calculerSeance(this.temps).vdot } : null;
  }

  private valider(): void {
    const s = lireTemps(this.saisie.value);
    const bon = s !== null && s >= TEMPS_MIN && s <= TEMPS_MAX;
    this.aide.toggleAttribute('data-refus', !bon);
    this.aide.textContent = bon ? this.consigne : this.textes.refus;
    this.saisie.setAttribute('aria-invalid', String(!bon));
    if (bon) this.choisir(s, 'pas');
  }

  private choisir(secondes: number, origine: 'curseur' | 'saisie' | 'pas'): void {
    this.temps = borner(Math.round(secondes), TEMPS_MIN, TEMPS_MAX);
    this.touche = true;
    const texte = formaterTemps(this.temps);
    if (origine !== 'saisie') this.saisie.value = texte;
    if (origine !== 'curseur') this.curseur.value = String(this.temps);
    this.curseur.setAttribute('aria-valuetext', texte);
    this.saisie.toggleAttribute('data-long', this.temps >= 3600);
    if (this.aide.hasAttribute('data-refus')) {
      this.aide.removeAttribute('data-refus');
      this.aide.textContent = this.consigne;
      this.saisie.removeAttribute('aria-invalid');
    }
    const s = calculerSeance(this.temps);
    const ecrire = (selecteur: string, valeur: string) => {
      this.hote.querySelector(selecteur)!.textContent = valeur;
    };
    ecrire('[data-vdot]', s.vdot.toFixed(1).replace('.', ','));
    ecrire('[data-endurance]', formaterAllure(s.endurance));
    ecrire('[data-seuil]', formaterAllure(s.seuil));
    this.hote.querySelectorAll('[data-equivalence]').forEach((e, i) => {
      e.textContent = formaterTemps(s.equivalences[i]!.temps);
    });
    this.redessiner(true);
  }

  /** Une image d'animation. Renvoie `true` tant que la courbe bouge. */
  avancer(delta: number, sansMouvement: boolean): boolean {
    if (this.dessine === this.temps) return false;
    const suivant = sansMouvement ? this.temps : amortir(this.dessine, this.temps, delta, 70);
    this.dessine = Math.abs(suivant - this.temps) < 0.4 ? this.temps : suivant;
    this.redessiner(false);
    return this.dessine !== this.temps;
  }

  private etiquette(cle: string, classe: string, contenu: string, x: number, y: number, visible = true): void {
    let e = this.etiquettes.get(cle);
    if (!e) {
      e = document.createElement('span');
      e.className = classe;
      e.setAttribute('aria-hidden', 'true');
      this.aire.append(e);
      this.etiquettes.set(cle, e);
    }
    if (e.dataset.c !== contenu) {
      e.dataset.c = contenu;
      e.innerHTML = contenu;
    }
    e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    e.hidden = !visible;
  }

  /** Le trait dans la section, et le fond du graphique avec lui. */
  readonly dessiner: Dessinateur = (l) => {
    const s = calculerSeance(this.dessine);
    const aire = l.cadre(this.aire);
    return l.etroit ? this.vertical(l, s, aire) : this.horizontal(l, s, aire);
  };

  /** Position d'une allure sur une échelle logarithmique qui suit en partie le coureur. */
  private echelle(s: Seance, amplitude: number): (allure: number) => number {
    const milieu = Math.sqrt(s.endurance * s.seuil);
    const decalage = 0.55 * Math.tanh(Math.log(332 / milieu) / 0.6);
    const parLog = amplitude / Math.log(s.endurance / s.seuil);
    return (allure) => parLog * Math.log(milieu / allure) + decalage * amplitude;
  }

  private horizontal: (l: Parameters<Dessinateur>[0], s: Seance, aire: DOMRect) => ReturnType<Dessinateur> = (l, s, aire) => {
    const { entree, largeur: W, hauteur: H, rail } = l;
    const marge = l.cadre('.produit-tete').left;
    const [h, sol] = [aire.height, aire.height - 34];
    const hauteurDe = this.echelle(s, h * 0.4);
    const Y = (allure: number) => h * 0.5 - hauteurDe(allure);
    const X = (t: number) => marge + (t / s.duree) * (W - 2 * marge);

    const pente = 4;
    const courbe: Point[] = [];
    let calme = '';
    let seuil = '';
    s.blocs.forEach((b, i) => {
      const [x0, x1, y] = [X(b.debut), X(b.fin), Y(b.allure)];
      const [bord0, bord1] = [i ? x0 + pente : x0, i < s.blocs.length - 1 ? x1 - pente : x1];
      courbe.push([bord0, aire.top + y], [bord1, aire.top + y]);
      const rect = `M${x0.toFixed(1)} ${sol}V${y.toFixed(1)}H${x1.toFixed(1)}V${sol}Z`;
      if (b.genre === 'seuil') seuil += rect;
      else calme += rect;
    });
    this.fonds.calme.setAttribute('d', calme);
    this.fonds.seuil.setAttribute('d', seuil);

    const { textes: m } = this;
    const [e, th] = [Y(s.endurance), Y(s.seuil)];
    const premier = s.blocs[1]!;
    const large = X(premier.fin) - X(premier.debut);
    this.etiquette('endurance', 'etiquette', `${m.endurance} <b>${formaterAllure(s.endurance)}</b> /km`, X(0) + 14, e - 32);
    this.etiquette('seuil', 'etiquette', `${m.seuil} <b>${formaterAllure(s.seuil)}</b> /km`, X(premier.debut) + 2, th - 32);
    this.etiquette('echauffement', 'etiquette', `${m.echauffement} <b>20 min</b>`, X(0) + 14, sol - 32);
    this.etiquette('retour', 'etiquette', `${m.retour} <b>10 min</b>`, X(s.blocs.at(-1)!.debut) + 12, sol - 32, W > 900);
    s.blocs.filter((b) => b.genre === 'seuil').forEach((b, i) => {
      this.etiquette(`r${i}`, 'etiquette', large > 74 ? m.repetition : String(i + 1), X(b.debut) + 9, sol - 32);
    });
    for (const t of MINUTES) {
      this.etiquette(`t${t}`, 'repere', `${t} min`, X(t * 60) - 14, sol + 10, t * 60 < s.duree - 60);
    }
    for (const a of REPERES) {
      const y = Y(a);
      const libre = y > 14 && y < sol - 60 && Math.abs(y - e) > 14;
      this.etiquette(`a${a}`, 'repere allure-repere', formaterAllure(a), X(s.duree) - 30, y - 6, libre);
    }

    const y0 = aire.top + e;
    const sortie = W - rail;
    const debut: Point[] = [[entree, 0], [entree, y0]];
    const fin: Point[] = [[sortie, y0], [sortie, H + RACCORD]];
    const points = arrondir([...debut, ...courbe, ...fin], (i) => (i === 1 || i === 2 + courbe.length ? 44 : 13));
    return { points, ancres: this.ancres(points, aire, H, (p) => p[0], X(0) + 30, X(s.duree) - 30) };
  };

  private vertical: (l: Parameters<Dessinateur>[0], s: Seance, aire: DOMRect) => ReturnType<Dessinateur> = (l, s, aire) => {
    const { entree, largeur: W, hauteur: H, rail } = l;
    const marge = l.cadre('.produit-tete').left;
    const position = this.echelle(s, W * 0.26);
    const X = (allure: number) => W * 0.56 + position(allure);
    const Y = (t: number) => (t / s.duree) * aire.height;

    const courbe: Point[] = [];
    let calme = '';
    let seuil = '';
    s.blocs.forEach((b, i) => {
      const [y0, y1, x] = [Y(b.debut), Y(b.fin), X(b.allure)];
      courbe.push([x, aire.top + y0 + (i ? 2 : 0)], [x, aire.top + y1 - (i < s.blocs.length - 1 ? 2 : 0)]);
      const rect = `M${marge} ${y0.toFixed(1)}H${x.toFixed(1)}V${y1.toFixed(1)}H${marge}Z`;
      if (b.genre === 'seuil') seuil += rect;
      else calme += rect;
    });
    this.fonds.calme.setAttribute('d', calme);
    this.fonds.seuil.setAttribute('d', seuil);

    const { textes: m } = this;
    const dernier = s.blocs.at(-1)!;
    this.etiquette('echauffement', 'etiquette', `${m.echauffement}<br><b>20 min</b>`, marge + 12, Y(600) - 20);
    this.etiquette('endurance', 'etiquette', `${m.endurance}<br><b>${formaterAllure(s.endurance)}</b> /km`, X(s.endurance) + 14, Y(600) - 20);
    s.blocs.filter((b) => b.genre === 'seuil').forEach((b, i) => {
      this.etiquette(`r${i}`, 'etiquette', `${m.repetition}`, marge + 12, Y((b.debut + b.fin) / 2) - 10);
    });
    this.etiquette('seuil', 'etiquette', `${m.seuil}<br><b>${formaterAllure(s.seuil)}</b> /km`, X(s.seuil) + 14, Y(s.blocs[1]!.debut) + 2);
    this.etiquette('retour', 'etiquette', `${m.retour}<br><b>10 min</b>`, marge + 12, Y((dernier.debut + dernier.fin) / 2) - 20);

    const x0 = X(s.endurance);
    const points = arrondir(
      [[entree, 0], [entree, aire.top - 26], [x0, aire.top - 26], ...courbe, [x0, aire.bottom + 26], [rail, aire.bottom + 26], [rail, H + RACCORD]],
      (i) => (i === 1 || i === 2 || i >= courbe.length + 3 ? 22 : 9),
    );
    return { points, ancres: this.ancres(points, aire, H, (p) => p[1], aire.top, aire.bottom) };
  };

  /** Cale la vitesse du trait : la courbe se dessine pendant qu'elle traverse l'écran. */
  private ancres(points: Point[], aire: DOMRect, H: number, axe: (p: Point) => number, de: number, a: number): Ancre[] {
    const entree = points.findIndex((p) => p[1] >= aire.top - 30);
    const debut = Math.max(entree + 1, points.findIndex((p, i) => i > entree && axe(p) >= de));
    let fin = points.length - 2;
    while (fin > debut && !(axe(points[fin]!) <= a && points[fin]![1] < aire.bottom + 40)) fin--;
    return [
      [0, 0],
      [Math.max(1, entree), aire.top],
      [debut, aire.top + 0.18 * aire.height],
      [fin, aire.top + 0.95 * aire.height],
      [points.length - 1, H],
    ];
  }
}
