/** L'image de partage (1200 × 630) : la carte, la trace, le nom dans l'océan. */
import { chemin, lieux, matrice, placer, poser, troncons } from '../carte/geometrie.ts';
import region from '../carte/region.json' with { type: 'json' };
import { lisser, type Point } from '../client/trait/polyligne.ts';
import type { Contenu } from '../types.ts';
import { html, t } from './outils.ts';

export const PARTAGE = { largeur: 1200, hauteur: 630 };

export function rendrePartage({ identite: i }: Contenu, police: string): string {
  const { largeur: L, hauteur: H } = PARTAGE;
  const s = poser(lieux.ploemeur, [150, 124], 905 / (lieux.chapelle[0] - lieux.ploemeur[0]));
  const route = (['approche', 'ploemeurVannes', 'vannesChapelle', 'chapelleNantes'] as const).flatMap((n) => troncons[n]);
  // À cette taille, les virages serrés font des grumeaux : on garde un point tous les 16 pixels.
  const large: Point[] = [];
  for (const p of route.map((x) => placer(s, x))) {
    const avant = large[large.length - 1];
    if (!avant || Math.hypot(p[0] - avant[0], p[1] - avant[1]) > 16) large.push(p);
  }
  const d = chemin(lisser(large));
  const points = [lieux.ploemeur, lieux.vannes, lieux.chapelle, lieux.nantes].map((p) => placer(s, p));
  return html`<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@font-face { font-family: Archivo; src: url(${police}) format('woff2'); font-weight: 400 800; font-stretch: 62% 125%; }
* { margin: 0; }
body { position: relative; width: ${L}px; height: ${H}px; overflow: hidden; background: #cfdade; color: #10241e; font-family: Archivo; }
svg { position: absolute; inset: 0; }
path { vector-effect: non-scaling-stroke; fill: none; stroke-linejoin: round; stroke-linecap: round; }
.terre { fill: #f1f4f2; stroke: #8ba3ab; stroke-width: 1.5px; }
.courbe { stroke: #c4d0c9; stroke-width: 1px; }
.maitresse { stroke: #9db0a4; }
.riviere { stroke: #8ba3ab; stroke-width: 1.5px; }
h1 { position: absolute; left: 58px; bottom: 112px; font-size: 124px; font-weight: 780; font-stretch: 125%; letter-spacing: -0.035em; line-height: 0.88; }
p { position: absolute; left: 64px; bottom: 54px; font-size: 36px; font-weight: 600; font-stretch: 100%; line-height: 1; }
</style></head><body>
<svg viewBox="0 0 ${L} ${H}"><g transform="${matrice(s, region.unite)}">
<path class="terre" d="${region.terre}"/><path class="courbe" d="${region.courbes}"/><path class="courbe maitresse" d="${region.maitresses}"/><path class="riviere" d="${region.rivieres}"/></g>
<path d="${d}" stroke="#f1f4f2" stroke-width="18"/><path d="${d}" stroke="#d90b2e" stroke-width="11"/>
${points.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="#f1f4f2" stroke="#10241e" stroke-width="6"/>`)}</svg>
<h1>${t(i.prenom)}<br>${t(i.nom)}</h1>
<p>${t(i.metier)}</p>
</body></html>`;
}
