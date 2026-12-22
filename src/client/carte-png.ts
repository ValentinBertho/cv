/** Dessine la carte de finisher dans une image, sans passer par un serveur. */
import type { Trait } from '../moteur/signature.ts';

export async function enregistrer(hote: HTMLElement, signature: { traits: Trait[]; rapport: number } | null): Promise<void> {
  void hote;
  void signature;
}
