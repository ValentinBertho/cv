/** Fonds de carte et bandes, dessinés au build : ils s'affichent sans JavaScript. */
import {
  bandes, calerBande, chemin, echelle, feuille, lieux, matrice, nord, placer, reperes, troncons,
  type Bande, type Point,
} from '../carte/geometrie.ts';
import region from '../carte/region.json' with { type: 'json' };
import vallee from '../carte/vallee.json' with { type: 'json' };
import type { Lieu } from '../types.ts';
import { html, t } from './outils.ts';

export const COMMUNES: Record<Lieu, string> = {
  ploemeur: 'Ploemeur',
  vannes: 'Vannes',
  chapelle: 'La Chapelle-sur-Erdre',
  nantes: 'Nantes',
};

/** Les deux fonds, définis une fois et réutilisés par toutes les cartes. */
export const definitionsCarte = (): string => html`<svg class="definitions" width="0" height="0" aria-hidden="true"><defs>
<g id="fond-region"><path class="terre" d="${region.terre}"/><path class="courbe" d="${region.courbes}"/><path class="courbe maitresse" d="${region.maitresses}"/><path class="riviere" d="${region.rivieres}"/></g>
<g id="fond-vallee"><path class="courbe" d="${vallee.courbes}"/><path class="courbe maitresse" d="${vallee.maitresses}"/><path class="riviere" d="${vallee.rivieres}"/><path class="plan-eau" d="${vallee.eau}"/></g>
</defs></svg>`;

/** Position dans la feuille, en fraction de la largeur de l'écran, depuis Ploemeur. */
function surFeuille([x, y]: Point): string {
  const gauche = feuille.ploemeurX + (x - lieux.ploemeur[0]) / feuille.largeur;
  const haut = (lieux.ploemeur[1] - y) / feuille.largeur;
  return `--x:${(gauche * 100).toFixed(2)};--y:${(haut * 100).toFixed(2)}`;
}

const VILLES_FEUILLE = [
  'Brest', 'Quimper', 'Lorient', 'Saint-Brieuc', 'Rennes', 'Saint-Malo', 'Redon', 'Saint-Nazaire', 'Pontivy',
];

/** La grande feuille : elle porte le départ et, sur grand écran, tout le parcours. */
export const grandeFeuille = (): string => html`<div class="feuille" aria-hidden="true" data-feuille>
  <svg class="fond fond-region" viewBox="${feuille.cadre.join(' ')}"><use href="#fond-region"/></svg>
  <div class="noms noms-region">
    ${VILLES_FEUILLE.map((v) => `<span class="ville" style="${surFeuille(reperes.region[v]!)}">${t(v)}</span>`)}
    <span class="mer" style="${surFeuille([300, 11200])}">Manche</span>
    <span class="mer" style="${surFeuille([-7200, -11300])}">Océan Atlantique</span>
  </div>
  <svg class="fond fond-vallee" data-vallee><g><use href="#fond-vallee"/></g></svg>
  <div class="noms noms-vallee">
    ${Object.keys(reperes.vallee).map((v) => `<span class="ville" data-repere="${t(v)}">${t(v)}</span>`)}
    <span class="mer" data-repere="Erdre">Erdre</span><span class="mer" data-repere="Loire">Loire</span>
  </div>
</div>
<div class="voie" aria-hidden="true">
  <svg class="trait" data-trait="voyage"><path/></svg>
  <div class="jalons">
    ${(Object.keys(COMMUNES) as Lieu[]).map((l) => `<span class="jalon" data-jalon="${l}"><i></i><b>${t(COMMUNES[l])}</b></span>`)}
  </div>
</div>`;

const rond = (n: number): number => +n.toFixed(1);

/** Une bande de carte orientée dans le sens de la marche. */
export function bande(b: Bande): string {
  const s = calerBande(b);
  const unite = b.fond === 'region' ? region.unite : vallee.unite;
  const barre = b.barre * 100 * echelle(s);
  const angle = nord(s);
  const villes = b.reperes
    .map((nom) => [nom, placer(s, reperes[b.fond][nom]!)] as const)
    .filter(([, [x, y]]) => x > 8 && x < b.largeur - 60 && y > 40 && y < b.hauteur - 40);
  const versA = placer(s, lieux[b.de]);
  const versB = placer(s, lieux[b.vers]);
  return html`<figure class="bande bande-${b.fond}" data-bande="${b.id}">
  <svg viewBox="0 0 ${b.largeur} ${b.hauteur}" role="img" aria-label="${t(
    `Carte orientée dans le sens de la marche, de ${COMMUNES[b.de]} à ${COMMUNES[b.vers]}.`,
  )}">
    <g transform="${matrice(s, unite)}"><use href="#fond-${b.fond}"/></g>
    <path class="trace-fixe" d="${chemin(troncons[b.troncon].map((p) => placer(s, p)))}"/>
    ${villes.map(([nom, [x, y]]) => `<g class="ville-bande"><circle cx="${rond(x)}" cy="${rond(y)}" r="2"/><text x="${rond(x + 6)}" y="${rond(y + 4)}">${t(nom)}</text></g>`)}
    <g class="jalon-bande"><circle cx="${rond(versA[0])}" cy="${rond(versA[1])}" r="7"/><text x="${rond(versA[0] + 14)}" y="${rond(versA[1] + 5)}">${t(COMMUNES[b.de])}</text></g>
    <g class="jalon-bande"><circle cx="${rond(versB[0])}" cy="${rond(versB[1])}" r="7"/><text x="${rond(versB[0] + 14)}" y="${rond(versB[1] + 5)}">${t(COMMUNES[b.vers])}</text></g>
    <g class="boussole" transform="translate(${b.largeur - 34} 40)"><g transform="rotate(${angle.toFixed(1)})"><path d="M0 15V-13M-5 -6L0 -15L5 -6"/></g><text text-anchor="middle" x="${rond(Math.sin((angle * Math.PI) / 180) * 24)}" y="${rond(-Math.cos((angle * Math.PI) / 180) * 24 + 4)}">N</text></g>
    <g class="barre" transform="translate(${rond(b.largeur - 18 - barre)} ${b.hauteur - 18})"><path d="M0 -5V0H${rond(barre)}V-5"/><text x="${rond(barre)}" y="-9" text-anchor="end">${t(`${b.barre} km`)}</text></g>
  </svg>
</figure>`;
}

export const bandeApres = (i: number): string => (bandes[i] ? bande(bandes[i]) : '');
