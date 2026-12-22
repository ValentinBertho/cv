/** Mon Petit Atelier : le trait est la ligne où l'on signe, puis la signature elle-même. */
import { numeros, totaux, type Totaux } from '../../moteur/devis.ts';
import { alleger, ecrireNom, estSignature, separer, type Cursive, type Trait } from '../../moteur/signature.ts';
import { arrondir, lisser, type Ancre, type Point } from '../trait/polyligne.ts';
import { RACCORD, type Dessinateur } from '../trait/segment.ts';

type Etat = 'devis' | 'ordre' | 'facture';

interface Textes {
  consigne: string;
  client: string;
  accord: string;
  refus: string;
  signer: string;
  signe: string;
  facturer: string;
  recommencer: string;
  ordre: string;
  facture: string;
  documents: Record<Etat, string>;
  etats: { aSigner: string; signe: string; aVenir: string; enCours: string; termine: string; emise: string };
  /** Total HT du devis, puis de l'ordre de réparation. */
  ht: [number, number];
}

/** Hauteur de la ligne de signature dans le cadre. */
const LIGNE = 0.7;

export class DemoAtelier {
  traits: Trait[] = [];
  private etat: Etat = 'devis';
  private enCours: Trait | null = null;
  private debutGeste = 0;
  private readonly textes: Textes;
  private readonly pad: HTMLElement;
  private readonly nom: HTMLInputElement;
  private readonly erreur: HTMLElement;
  private readonly aujourdhui = new Date();

  constructor(
    private readonly hote: HTMLElement,
    private readonly redessiner: (utilise: boolean) => void,
    private readonly sansMouvement: () => boolean,
  ) {
    this.textes = JSON.parse(hote.dataset.textes!) as Textes;
    this.pad = this.un('[data-pad]');
    this.nom = this.un<HTMLInputElement>('#nom-signature');
    this.erreur = this.un('[data-erreur]');
    this.un('[data-numero]').textContent = numeros(this.aujourdhui).devis;

    this.pad.addEventListener('pointerdown', (e) => this.commencer(e));
    this.pad.addEventListener('pointermove', (e) => this.continuer(e));
    this.pad.addEventListener('pointerup', (e) => this.finir(e));
    this.pad.addEventListener('pointercancel', () => this.annuler());
    this.un('[data-effacer]').addEventListener('click', () => this.effacer());
    this.un('[data-commandes]').addEventListener('submit', (e) => {
      e.preventDefault();
      void this.agir();
    });
  }

  private un<T extends HTMLElement>(s: string): T {
    return this.hote.querySelector<T>(s)!;
  }

  /** La signature, si le devis est accepté : la carte d'arrivée la reprend. */
  get signature(): { traits: Trait[]; rapport: number } | null {
    if (this.etat === 'devis') return null;
    return { traits: this.traits, rapport: this.pad.clientWidth / this.pad.clientHeight };
  }

  /* ------------------------------------------------------------- au doigt */

  private position(e: PointerEvent): [number, number] {
    const r = this.pad.getBoundingClientRect();
    return [
      Math.min(0.99, Math.max(0.01, (e.clientX - r.left) / r.width)),
      Math.min(0.98, Math.max(0.02, (e.clientY - r.top) / r.height)),
    ];
  }

  private commencer(e: PointerEvent): void {
    if (this.etat !== 'devis' || e.button > 0 || !e.isPrimary) return;
    e.preventDefault();
    this.pad.setPointerCapture(e.pointerId);
    this.enCours = [this.position(e)];
    this.traits.push(this.enCours);
    this.debutGeste = e.timeStamp;
    this.erreur.textContent = '';
  }

  private continuer(e: PointerEvent): void {
    if (!this.enCours) return;
    const suite = e.getCoalescedEvents?.() ?? [];
    for (const p of suite.length ? suite : [e]) this.enCours.push(this.position(p));
    this.redessiner(true);
  }

  private finir(e: PointerEvent): void {
    const trait = this.enCours;
    if (!trait) return;
    this.enCours = null;
    const [a, b] = [trait[0]!, trait[trait.length - 1]!];
    const { width, height } = this.pad.getBoundingClientRect();
    const [dx, dy] = [(b[0] - a[0]) * width, (b[1] - a[1]) * height];
    // Un grand geste vertical et rapide sur un cadre vide : le visiteur voulait défiler.
    const defile = e.pointerType === 'touch' && this.traits.length === 1
      && Math.abs(dy) > 70 && Math.abs(dy) > 4 * Math.abs(dx) && e.timeStamp - this.debutGeste < 350;
    if (defile) {
      this.traits = [];
      this.redessiner(true);
      window.scrollBy({ top: -3 * dy, behavior: 'smooth' });
      return;
    }
    this.traits[this.traits.length - 1] = alleger(trait);
    if (trait.length < 3) this.traits.pop();
    this.redessiner(true);
  }

  private annuler(): void {
    if (this.enCours) this.traits.pop();
    this.enCours = null;
    this.redessiner(true);
  }

  private effacer(): void {
    this.traits = [];
    this.nom.value = '';
    this.erreur.textContent = '';
    this.redessiner(true);
  }

  /* ------------------------------------------------------------ au clavier */

  private async signerAuClavier(nom: string): Promise<void> {
    const police = (await import('./cursive.json')).default as unknown as Cursive;
    const { clientWidth: w, clientHeight: h } = this.pad;
    const complet = ecrireNom(nom, police, w / h, LIGNE);
    if (this.sansMouvement() || !complet.length) {
      this.traits = complet;
      this.redessiner(true);
      return;
    }
    const total = complet.reduce((n, t) => n + t.length, 0);
    const duree = Math.min(1100, 350 + total * 3);
    await new Promise<void>((fini) => {
      let depart = 0;
      const pas = (temps: number) => {
        depart ||= temps;
        let reste = Math.ceil(total * Math.min(1, (temps - depart) / duree));
        const vers = reste === total;
        this.traits = [];
        for (const t of complet) {
          if (reste < 2) break;
          this.traits.push(t.slice(0, reste));
          reste -= t.length;
        }
        this.redessiner(true);
        if (vers) fini();
        else requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    });
  }

  /* --------------------------------------------- devis → ordre → facture */

  private async agir(): Promise<void> {
    const { textes: m } = this;
    if (this.etat === 'facture') return this.recommencer();
    if (this.etat === 'ordre') return this.passer('facture', m.facture, m.recommencer);
    const nom = this.nom.value.trim();
    if (!estSignature(this.traits) && nom) await this.signerAuClavier(nom);
    if (!estSignature(this.traits)) {
      this.erreur.textContent = m.refus;
      this.nom.focus({ preventScroll: true });
      return;
    }
    this.passer('ordre', m.ordre, m.facturer);
  }

  private passer(etat: Etat, consigne: string, action: string): void {
    const { textes: m, hote } = this;
    this.etat = etat;
    hote.dataset.etat = etat;
    this.erreur.textContent = '';
    this.un('[data-consigne]').textContent = consigne;
    this.un('[data-action]').textContent = action;
    this.un('[data-type]').textContent = m.documents[etat];
    const n = numeros(this.aujourdhui);
    this.un('[data-numero]').textContent = n[etat];
    const date = this.aujourdhui.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    this.un('[data-accord]').textContent = etat === 'devis' ? m.accord : m.signe.replace('{date}', date);
    this.un('[data-deja]').hidden = etat === 'devis';

    const t: Totaux = totaux([{ libelle: '', type: 'Pièce', ht: m.ht[etat === 'devis' ? 0 : 1] }]);
    const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
    for (const cle of ['ht', 'tva', 'ttc'] as const) this.un(`[data-${cle}]`).textContent = euro.format(t[cle]);

    const mots: Record<Etat, Record<Etat, string>> = {
      devis: { devis: m.etats.aSigner, ordre: m.etats.aVenir, facture: m.etats.aVenir },
      ordre: { devis: m.etats.signe, ordre: m.etats.enCours, facture: m.etats.aVenir },
      facture: { devis: m.etats.signe, ordre: m.etats.termine, facture: m.etats.emise },
    };
    for (const li of hote.querySelectorAll<HTMLElement>('[data-pour]')) {
      const pour = li.dataset.pour as Etat;
      li.querySelector('span')!.textContent = mots[etat][pour];
      if (pour === etat) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
      li.toggleAttribute('data-fait', mots[etat][pour] !== m.etats.aVenir && pour !== etat);
    }
    const actif = document.activeElement;
    for (const e of hote.querySelectorAll<HTMLElement>('.clavier, [data-effacer]')) {
      e.hidden = etat !== 'devis';
      // Le champ disparaît une fois le devis signé : au clavier, on reprend sur l'étape suivante.
      if (e.hidden && e.contains(actif)) this.un('[data-action]').focus({ preventScroll: true });
    }
    this.redessiner(true);
  }

  private recommencer(): void {
    this.traits = [];
    this.nom.value = '';
    this.passer('devis', this.textes.consigne, this.textes.signer);
  }

  /* --------------------------------------------------------------- le trait */

  readonly dessiner: Dessinateur = (l) => {
    const { entree, largeur: W, hauteur: H, rail } = l;
    const pad = l.cadre(this.pad);
    const y = l.net(pad.top + LIGNE * pad.height);
    // Grand écran : le trait arrive de la droite. Petit écran : de la gauche.
    const versGauche = entree > W / 2;
    const sortie = versGauche ? rail : l.net(W - rail / (l.etroit ? 2 : 1));

    let ligne: Point[] = [[pad.left, y], [pad.right, y]];
    const { lies: traits, marques } = separer(this.traits);
    const vers = ([px, py]: [number, number]): Point => [pad.left + px * pad.width, pad.top + py * pad.height];
    if (traits.length) {
      ligne = [[pad.left, y]];
      const premier = vers(traits[0]![0]!);
      const dernier = vers(traits[traits.length - 1]!.at(-1)!);
      ligne.push(...joindre([Math.max(pad.left + 4, premier[0] - 46), y], premier));
      traits.forEach((t, i) => {
        const points = t.map(vers);
        if (i) ligne.push(...joindre(ligne[ligne.length - 1]!, points[0]!).slice(1));
        ligne.push(...lisser(points, 4));
      });
      ligne.push(...joindre(dernier, [Math.min(pad.right - 4, dernier[0] + 46), y]).slice(1), [pad.right, y]);
    }
    if (versGauche) ligne.reverse();

    const avant = arrondir([[entree, 0], [entree, y], ligne[0]!], 56);
    const apres = arrondir([ligne[ligne.length - 1]!, [sortie, y], [sortie, H + RACCORD]], 56);
    const points = [...avant, ...ligne.slice(1, -1), ...apres];
    const [i, j] = [avant.length - 1, points.length - apres.length];
    const ancres: Ancre[] = [[0, 0], [i, y - 0.05 * l.vue], [j, y + 0.12 * l.vue], [points.length - 1, H]];
    return { points, ancres, marques: { traits: marques.map((m) => lisser(m.map(vers), 4)), apres: j } };
  };
}

/** Raccord souple entre la ligne et la signature, ou entre deux traits du stylo. */
function joindre(a: Point, b: Point): Point[] {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8));
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const u = t * t * (3 - 2 * t);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * u] as const;
  });
}
