/** Point d'entrée. La page se lit sans ce script : il ne fait que tracer et animer. */
import { Arrivee } from './arrivee.ts';
import { aChaqueImage, reveiller } from './boucle.ts';
import { DemoAtelier } from './demos/atelier.ts';
import { DemoDari } from './demos/dari.ts';
import { DemoDiwall } from './demos/diwall.ts';
import { allumer } from './lampe.ts';
import { Balayage } from './trait/balayage.ts';
import { Ligne } from './trait/ligne.ts';
import { Scene } from './trait/scene.ts';
import { arrivee, competences, entreprise, projets, voyage } from './trait/sections.ts';
import { Segment } from './trait/segment.ts';
import { ecrireDistance, Visite } from './visite.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;

const reduit = matchMedia('(prefers-reduced-motion: reduce)');
const large = matchMedia('(min-width: 62.5rem) and (min-aspect-ratio: 13/10) and (prefers-reduced-motion: no-preference)');
const petit = matchMedia('(max-width: 39.99rem)');
const mode = {
  get scene() { return large.matches; },
  get immobile() { return reduit.matches; },
  get etroit() { return petit.matches; },
};

/* ------------------------------------------------------------------ démos */

const utiliser = (s: Segment, selecteur: string) => (utilise: boolean) => {
  // Le visiteur se sert du trait : il doit être là, même s'il n'a pas encore défilé jusque-là.
  if (utilise) ligne.forcer(window.scrollY + $(selecteur).getBoundingClientRect().bottom + 8);
  ligne.refaire(s);
  reveiller();
};
const dari: DemoDari = new DemoDari($('[data-demo="dari"]'), (u) => utiliser(traitDari, '[data-aire]')(u));
const atelier: DemoAtelier = new DemoAtelier($('[data-demo="atelier"]'), (u) => utiliser(traitAtelier, '[data-pad]')(u), () => mode.immobile);
const diwall = new DemoDiwall($('[data-demo="diwall"]'));

/* --------------------------------------------------------------- le trait */

const traitDari = new Segment($('#dari-lab'), dari.dessiner);
const traitAtelier = new Segment($('#mon-petit-atelier'), atelier.dessiner);
const ligne = new Ligne(
  [
    new Segment($('.voyage'), voyage, $('.voie')),
    new Segment($('.projets-tete'), projets),
    traitDari,
    traitAtelier,
    new Balayage($('#diwall')),
    new Segment($('#entreprise'), entreprise),
    new Segment($('#competences'), competences),
    new Segment($('#contact'), arrivee),
  ],
  new Scene($('.voyage')),
  mode,
);

aChaqueImage((_, delta) => {
  const courbe = dari.avancer(delta, mode.immobile);
  return ligne.avancer(delta) || courbe;
});

/* -------------------------------------------------------- page et visiteur */

const visite = new Visite();
const finisher = new Arrivee($('[data-finisher]'), visite, { dari, atelier, diwall });
const entete = $('[data-entete]');
const compteur = $('[data-compteur]');
compteur.hidden = false;

const defiler = () => {
  visite.defiler();
  ligne.viser();
  compteur.textContent = ecrireDistance(visite.metres);
  reveiller();
};
window.addEventListener('scroll', defiler, { passive: true });

// Le menu prend un fond, et le nom, dès que le grand nom est passé dessous.
new IntersectionObserver(([e]) => entete.toggleAttribute('data-posee', !e!.isIntersecting), { rootMargin: '-56px 0px 0px' }).observe($('#nom'));

// Les noms des systèmes restent sous le menu : même chose pour eux.
new IntersectionObserver(([e]) => $('.systemes').toggleAttribute('data-posee', !e!.isIntersecting && e!.boundingClientRect.top < 0)).observe($('.entreprise-tete'));

let avant = performance.now();
setInterval(() => {
  const maintenant = performance.now();
  visite.battre(Math.min(1000, maintenant - avant));
  avant = maintenant;
  finisher.ecrire();
}, 300);

allumer($<HTMLButtonElement>('[data-lampe]'), $('[data-halo]'));

/* ----------------------------------------------------------- mise en page */

const observateur = new ResizeObserver(() => ligne.mesurer());
for (const s of document.querySelectorAll('.voyage, .projets-tete, .produit, .entreprise, .competences, .arrivee, [data-pad], [data-aire]')) {
  observateur.observe(s);
}
window.addEventListener('resize', () => ligne.mesurer());
for (const m of [large, petit, reduit]) m.addEventListener('change', () => ligne.mesurer());
defiler();
