/**
 * Où le site est servi : Vercel le met à la racine de son domaine, GitHub Pages sous /cv/.
 * L'adresse écrite dans le PDF, l'image de partage et les données structurées suit.
 */
import { contenu as ecrit } from '../src/contenu.ts';

const { VERCEL, VERCEL_PROJECT_PRODUCTION_URL: domaine = 'cv-pi-black.vercel.app' } = process.env;

export const base = VERCEL ? '/' : '/cv/';
export const contenu = VERCEL ? { ...ecrit, partage: { ...ecrit.partage, url: `https://${domaine}/` } } : ecrit;
