/** La carte de finisher : tout ce que le visiteur a fait ici, calculé sur son appareil. */
import { formaterTemps } from '../moteur/vdot.ts';
import type { Trait } from '../moteur/signature.ts';
import type { DemoAtelier } from './demos/atelier.ts';
import type { DemoDari } from './demos/dari.ts';
import type { DemoDiwall } from './demos/diwall.ts';
import { ecrireDistance, ecrireDuree, type Visite } from './visite.ts';

export class Arrivee {
  private signature: Trait[] | null = null;
  private readonly cadreSignature: HTMLElement;

  constructor(
    private readonly hote: HTMLElement,
    private readonly visite: Visite,
    private readonly demos: { dari: DemoDari; atelier: DemoAtelier; diwall: DemoDiwall },
  ) {
    this.cadreSignature = hote.querySelector('[data-signature]')!;
    hote.querySelector('[data-garder]')!.addEventListener('click', async () => {
      this.ecrire();
      const { enregistrer } = await import('./carte-png.ts');
      await enregistrer(this.hote, this.demos.atelier.signature);
    });
  }

  ecrire(): void {
    const { visite, demos } = this;
    this.mesure('temps', ecrireDuree(visite.temps));
    this.mesure('distance', ecrireDistance(visite.metres));
    this.mesure('etapes', `${visite.vues.size} sur ${visite.etapes.length}`);
    const dix = demos.dari.reponse;
    this.mesure('dix', dix && formaterTemps(dix.temps));
    const { pareil, donnes } = demos.diwall.accords;
    this.mesure('verdicts', donnes ? `${pareil} sur ${donnes}` : null);
    const s = demos.atelier.signature;
    if ((s?.traits ?? null) !== this.signature) {
      this.signature = s?.traits ?? null;
      this.cadreSignature.innerHTML = s ? dessinerSignature(s.traits, s.rapport) : '';
    }
  }

  private mesure(cle: string, valeur: string | null): void {
    const e = this.hote.querySelector<HTMLElement>(`[data-mesure="${cle}"]`)!;
    if (valeur !== null && e.textContent !== valeur) e.textContent = valeur;
    e.parentElement!.hidden = valeur === null;
  }
}

function dessinerSignature(traits: Trait[], rapport: number): string {
  const d = traits
    .map((t) => t.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * rapport * 100).toFixed(1)} ${(y * 100).toFixed(1)}`).join(''))
    .join('');
  return `<svg viewBox="0 0 ${(rapport * 100).toFixed(0)} 100" aria-hidden="true"><path d="${d}"/></svg>`;
}
