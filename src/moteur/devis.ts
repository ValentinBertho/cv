/** Totaux et numéros des documents, comme dans Mon Petit Atelier. */
import type { LigneDevis } from '../types.ts';

export const TVA = 0.2;

const centimes = (n: number): number => Math.round(n * 100) / 100;

export interface Totaux {
  ht: number;
  tva: number;
  ttc: number;
}

export function totaux(lignes: LigneDevis[]): Totaux {
  const ht = centimes(lignes.reduce((s, l) => s + l.ht, 0));
  const tva = centimes(ht * TVA);
  return { ht, tva, ttc: centimes(ht + tva) };
}

const deux = (n: number): string => String(n).padStart(2, '0');

/** DEV-20261222-0001, OR-20261222-0001, FA-202612-0001. */
export function numeros(date: Date): { devis: string; ordre: string; facture: string } {
  const mois = `${date.getFullYear()}${deux(date.getMonth() + 1)}`;
  const jour = mois + deux(date.getDate());
  return { devis: `DEV-${jour}-0001`, ordre: `OR-${jour}-0001`, facture: `FA-${mois}-0001` };
}
