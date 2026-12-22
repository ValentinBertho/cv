/** Diwall : le visiteur donne son verdict, puis lit celui de Diwall et sa raison. */
interface Textes {
  diwall: string;
  pareil: string;
  autre: string;
  bilan: string;
  parfait: string;
}

export class DemoDiwall {
  private readonly textes: Textes;
  private readonly reponses = new Map<HTMLElement, boolean>();
  private readonly total: number;

  constructor(private readonly hote: HTMLElement) {
    this.textes = JSON.parse(hote.dataset.textes!) as Textes;
    const lignes = hote.querySelectorAll<HTMLElement>('[data-changement]');
    this.total = lignes.length;
    for (const ligne of lignes) {
      ligne.addEventListener('change', (e) => {
        if (e.target instanceof HTMLInputElement) this.juger(ligne, e.target.value);
      });
    }
  }

  /** Nombre d'accords et de réponses, pour la carte d'arrivée. */
  get accords(): { pareil: number; donnes: number; total: number } {
    return { pareil: [...this.reponses.values()].filter(Boolean).length, donnes: this.reponses.size, total: this.total };
  }

  private juger(ligne: HTMLElement, verdict: string): void {
    const { textes: m } = this;
    const pareil = verdict === ligne.dataset.verdict;
    this.reponses.set(ligne, pareil);
    ligne.dataset.accord = pareil ? 'oui' : 'non';
    ligne.querySelector('details')!.open = true;
    ligne.querySelector('[data-comparaison]')!.textContent = `${m.diwall}. ${pareil ? m.pareil : m.autre}`;
    const { pareil: n, donnes, total } = this.accords;
    if (donnes === total) {
      this.hote.querySelector('[data-bilan]')!.textContent =
        n === total ? m.parfait : m.bilan.replace('{n}', String(n)).replace('{total}', String(total));
    }
  }
}
