/** Fonds de carte et bandes, dessinés au build : ils s'affichent sans JavaScript. */
import {
  bandes, calerBande, chemin, eaux, echelle, feuille, kilometres, lieux, matrice, nord, placer, profil, reperes, troncons,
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

/** Étendue des données de la vallée, en unités de 10 m. */
const cadreVallee = 'x="7440" y="7012" width="4000" height="2300"';

/** Les deux fonds, définis une fois et réutilisés par toutes les cartes. */
export const definitionsCarte = (): string => html`<svg class="definitions" width="0" height="0" aria-hidden="true"><defs>
<g id="fond-region"><path class="terre" d="${region.terre}"/><path class="courbe" d="${region.courbes}"/><path class="courbe maitresse" d="${region.maitresses}"/><path class="riviere" d="${region.rivieres}"/></g>
<g id="fond-vallee"><path class="courbe" d="${vallee.courbes}"/><path class="courbe maitresse" d="${vallee.maitresses}"/><path class="riviere" d="${vallee.rivieres}"/><path class="plan-eau" d="${vallee.eau}"/></g>
<linearGradient id="bord-x"><stop offset="0" stop-color="#000"/><stop offset=".09" stop-color="#fff"/><stop offset=".91" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<linearGradient id="bord-y" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".1" stop-color="#fff"/><stop offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="bord" maskUnits="userSpaceOnUse" ${cadreVallee}><rect ${cadreVallee} fill="url(#bord-y)"/></mask>
<mask id="bords" maskUnits="userSpaceOnUse" ${cadreVallee}><rect ${cadreVallee} fill="url(#bord-x)" mask="url(#bord)"/></mask>
</defs></svg>`;

/** Position dans la feuille, en fraction de la largeur de l'écran, depuis Ploemeur. */
function surFeuille([x, y]: Point): string {
  const gauche = feuille.ploemeurX + (x - lieux.ploemeur[0]) / feuille.largeur;
  const haut = (lieux.ploemeur[1] - y) / feuille.largeur;
  return `--x:${(gauche * 100).toFixed(2)};--y:${(haut * 100).toFixed(2)}`;
}

/** Le trait touche la côte à Saint-Brieuc et passe à Lorient : leurs noms s'écrivent à côté. */
const TRAVERSEES: Record<string, string> = { 'Saint-Brieuc': ' a-dessous', Lorient: ' traversee' };
const VILLES_FEUILLE = [
  'Brest', 'Quimper', 'Lorient', 'Saint-Brieuc', 'Rennes', 'Saint-Malo', 'Redon', 'Saint-Nazaire', 'Pontivy',
];

/** La grande feuille : elle porte le départ et, sur grand écran, tout le parcours. */
export const grandeFeuille = (): string => html`<div class="feuille" aria-hidden="true" data-feuille>
  <svg class="fond fond-region" viewBox="${feuille.cadre.join(' ')}"><use href="#fond-region"/><path class="trace-fixe" d="${chemin(troncons.approche.map(([x, y]): Point => [x / 5, -y / 5]), 0)}"/></svg>
  <div class="noms noms-region">
    ${VILLES_FEUILLE.map((v) => `<span class="ville${TRAVERSEES[v] ?? ''}" style="${surFeuille(reperes.region[v]!)}">${t(v)}</span>`)}
    ${['Manche', 'Océan Atlantique'].map((m) => `<span class="mer" style="${surFeuille(eaux[m]!)}">${t(m)}</span>`)}
  </div>
  <div class="papier"></div>
  <svg class="fond fond-vallee" data-vallee><g mask="url(#bords)"><use href="#fond-vallee"/></g></svg>
  <div class="noms noms-vallee">
    ${Object.keys(reperes.vallee).filter((v) => v !== 'Carquefou').map((v) => `<span class="ville" data-repere="${t(v)}">${t(v)}</span>`)}
    <span class="mer" data-repere="Erdre">Erdre</span><span class="mer" data-repere="Loire">Loire</span>
  </div>
</div>
<div class="voie" aria-hidden="true">
  <svg class="trait" data-trait="voyage"></svg>
  <span class="barre" data-barre></span>
  <div class="jalons">
    ${(Object.keys(COMMUNES) as Lieu[]).map((l) => `<span class="jalon" data-jalon="${l}"><i></i><b>${t(COMMUNES[l])}</b></span>`)}
  </div>
</div>`;

/** Position d'une étiquette dans une bande, en pourcentages. */
const surBande = (b: Bande, [x, y]: Point): string =>
  `left:${((x / b.largeur) * 100).toFixed(2)}%;top:${((y / b.hauteur) * 100).toFixed(2)}%`;

/** Une bande de carte orientée dans le sens de la marche. */
export function bande(b: Bande): string {
  const s = calerBande(b);
  const unite = b.fond === 'region' ? region.unite : vallee.unite;
  const barre = (b.barre * 100 * echelle(s) * 100) / b.largeur;
  const villes = b.reperes
    .map((nom) => [nom, placer(s, reperes[b.fond][nom]!)] as const)
    .filter(([, [x, y]]) => x > 8 && x < b.largeur - 60 && y > 40 && y < b.hauteur - 40);
  const jalon = (lieu: Lieu) =>
    `<span class="jalon" style="${surBande(b, placer(s, lieux[lieu]))}"><i></i><b>${t(COMMUNES[lieu])}</b></span>`;
  return html`<figure class="bande bande-${b.fond}" data-bande="${b.id}">
  <svg viewBox="0 0 ${b.largeur} ${b.hauteur}" role="img" aria-label="${t(
    `Carte orientée dans le sens de la marche, de ${COMMUNES[b.de]} à ${COMMUNES[b.vers]}.`,
  )}">
    <g transform="${matrice(s, unite)}"><use href="#fond-${b.fond}"/></g>
    <path class="trace-fixe" d="${chemin(troncons[b.troncon].map((p) => placer(s, p)))}"/>
  </svg>
  <div class="reperes" aria-hidden="true">
    ${villes.map(([nom, p]) => `<span class="ville${b.cotes?.[nom] ? ` a-${b.cotes[nom]}` : ''}" style="${surBande(b, p)}">${t(nom)}</span>`)}
    ${jalon(b.de)}${jalon(b.vers)}
    <span class="boussole" style="--nord:${nord(s).toFixed(1)}deg"><i></i><b>N</b></span>
    <span class="barre" style="width:${barre.toFixed(2)}%">${t(`${b.barre} km`)}</span>
  </div>
</figure>`;
}

/** Le profil du parcours : la crête de la bande sombre. Le trait la suit. */
export function crete(): string {
  const points = profil.points.map(([x, y]): Point => [x * 1000, y * 100]);
  const [premier, dernier] = [points[0]!, points.at(-1)!];
  // Les bouts dépassent de l'écran : la bande va d'un bord à l'autre.
  const bord: Point[] = [[-100, 101], [-100, premier[1]], ...points, [1100, dernier[1]], [1100, 101]];
  const place = ([x, y]: Point) => `left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(1)}%`;
  return html`<figure class="crete" role="img" aria-label="${t(
    `Profil altimétrique des ${kilometres} km : ${profil.haut} m au point haut.`,
  )}">
  <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" data-crete><path class="trace-fixe" d="${chemin(bord)}"/></svg>
  <span class="sommet" style="${place(profil.sommet)}">${t(`${profil.haut} m`)}</span>
  ${(Object.keys(COMMUNES) as Lieu[]).map((l) => `<span class="lieu lieu-${l}" style="${place(profil.jalons[l])}"><b>${t(COMMUNES[l])}</b></span>`)}
</figure>`;
}

export const bandeApres = (i: number): string => (bandes[i] ? bande(bandes[i]) : '');
