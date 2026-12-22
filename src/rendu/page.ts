/** Assemble la page : tout le texte est dans le HTML livré. */
import { contenu } from '../contenu.ts';
import type { Contenu } from '../types.ts';
import { definitionsCarte } from './carte.ts';
import { html, t } from './outils.ts';
import { rendreVoyage } from './parcours.ts';
import { rendreProduits } from './produits.ts';
import { rendreArrivee, rendreCompetences, rendreEntreprise } from './suite.ts';

export function rendreMeta({ partage: p, identite: i, parcours }: Contenu): string {
  const poste = parcours.etapes.flatMap((e) => e.passages).find((x) => x.type === 'emploi' && !x.fin);
  const personne = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: `${i.prenom} ${i.nom}`,
    givenName: i.prenom,
    familyName: i.nom,
    jobTitle: i.metier,
    description: i.phrase,
    url: p.url,
    email: `mailto:${i.courriel}`,
    address: { '@type': 'PostalAddress', addressLocality: i.ville, addressCountry: 'FR' },
    sameAs: [i.linkedin],
    knowsAbout: i.technos.flatMap((x) => x.split(' / ')),
    ...(poste && { worksFor: { '@type': 'Organization', name: poste.organisation } }),
  };
  return html`<title>${t(p.titre)}</title>
  <meta name="description" content="${t(p.description)}">
  <link rel="canonical" href="${p.url}">
  <meta property="og:type" content="profile">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:url" content="${p.url}">
  <meta property="og:title" content="${t(p.titre)}">
  <meta property="og:description" content="${t(p.description)}">
  <meta property="og:image" content="${p.url}partage.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${t(`${i.prenom} ${i.nom}, ${i.metier}. Un trait rouge traverse la carte de Bretagne.`)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(personne).replace(/</g, '\\u003c')}</script>`;
}

const entete = ({ identite: i }: Contenu): string => html`<a class="evitement" href="#projets">${t('Aller aux projets')}</a>
<header class="entete" data-entete>
  <p class="entete-gauche"><a class="entete-nom" href="#depart" tabindex="-1" data-nom>${t(`${i.prenom} ${i.nom}`)}</a> <span class="compteur" aria-hidden="true" data-compteur hidden></span></p>
  <nav aria-label="Navigation principale">
    <a href="#parcours">Parcours</a>
    <a href="#projets">Projets</a>
    <a href="#contact">Contact</a>
    <a href="CV.pdf"><abbr title="Curriculum vitæ">CV</abbr> <span>en </span>PDF</a>
  </nav>
  <button type="button" class="lampe" data-lampe aria-label="Mode nuit" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4.5v6H3zM7.500 9.500 12 7v10l-4.500-2.500M15 12h6M14.500 8.500l5-3M14.500 15.500l5 3"/></svg><span>Nuit</span></button>
</header>`;

const pied = ({ pied: p, identite: i }: Contenu): string => html`<footer class="pied">
  <p><b>${t(`${i.prenom} ${i.nom}`)}</b>, ${t(i.ville)}. ${t(p.vie_privee)}</p>
  <ul>${p.sources.map((s) => `<li>${t(s)}</li>`)}</ul>
</footer>`;

export const rendreCorps = (c: Contenu = contenu): string => html`${entete(c)}
<main>
${rendreVoyage(c)}
${rendreProduits(c)}
${rendreEntreprise(c)}
${rendreCompetences(c)}
${rendreArrivee(c)}
</main>
${pied(c)}
<div class="halo" data-halo aria-hidden="true"></div>
${definitionsCarte()}`;
