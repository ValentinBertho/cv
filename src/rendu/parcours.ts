import { bandeApres, grandeFeuille } from './carte.ts';
import { kilometres } from '../carte/geometrie.ts';
import type { Contenu, Etape, Passage } from '../types.ts';
import { annees, html, nomsTechnos, periode, t } from './outils.ts';

const pile = (liste: string[]): string =>
  liste.length ? `<p class="pile">${liste.map((x) => `<span>${t(x)}</span>`).join(' ')}</p>` : '';

function passage(p: Passage): string {
  return html`<div class="passage">
    <h4>${t(p.titre)}</h4>
    <p class="chez">${t(p.organisation)} <span class="dates">${periode(p.debut, p.fin)}</span></p>
    <p>${t(p.texte)}</p>
    ${p.pourQui && `<p class="pour"><b>Pour</b> ${t(p.pourQui)}.</p>`}
    ${p.missions && `<ul class="missions">${p.missions
      .map((m) => `<li><b>${t(m.client)}</b> <span class="dates">${t(m.periode)}</span><br>${t(m.texte)}</li>`)
      .join('')}</ul>`}
    ${pile(nomsTechnos(p.pile))}
  </div>`;
}

function etape(e: Etape, i: number): string {
  const debut = e.passages.map((p) => p.debut).sort()[0]!;
  const fin = e.passages.some((p) => !p.fin) ? null : e.passages.map((p) => p.fin!).sort().at(-1)!;
  return html`<li class="etape" id="etape-${e.id}" data-etape="${t(e.commune)}" data-lieu="${e.lieu}">
    <div class="cartouche">
      <h3><span class="numero" aria-hidden="true">${i + 1}</span> ${t(e.commune)} <span class="annees">${annees(debut, fin)}</span></h3>
      ${e.passages.map(passage)}
    </div>
    ${bandeApres(i)}
  </li>`;
}

export function rendreVoyage(c: Contenu): string {
  const { identite: i, depart, parcours } = c;
  return html`<div class="voyage">
  ${grandeFeuille()}
  <div class="voyage-texte">
  <section class="depart" id="depart" aria-labelledby="nom" data-etape="Départ">
    <h1 id="nom"><span>${t(i.prenom)}</span> <span>${t(i.nom)}</span></h1>
    <div class="depart-texte">
      <p class="metier">${t(i.metier)} <span>à ${t(i.ville)}</span></p>
      <p class="socle">${i.technos.map((x) => `<span>${t(x)}</span>`).join(', ')}. ${t(i.experience)}.</p>
      ${i.recherche && `<p class="recherche">${t([i.recherche, i.disponibilite].filter(Boolean).join('. '))}.</p>`}
      <p class="phrase">${t(i.phrase)}</p>
      <p class="depart-liens">${depart.liens.map((l, n) => `<a class="${n ? 'lien-fort' : 'bouton'}" href="${l.url}">${t(l.texte)}</a>`).join(' ')}</p>
    </div>
    <p class="invitation">${t(depart.invitation)}</p>
  </section>
  <section class="parcours" id="parcours" aria-labelledby="titre-parcours">
    <header class="parcours-tete">
      <h2 id="titre-parcours">${t(parcours.titre.replace('{km}', String(kilometres)))}</h2>
      <p>${t(parcours.intro)}</p>
    </header>
    <ol class="etapes">${parcours.etapes.map(etape)}</ol>
  </section>
  </div>
</div>`;
}
