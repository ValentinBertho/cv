/** Entreprise, compétences, arrivée. */
import { TECHNOS, type Contenu, type Systeme, type Techno } from '../types.ts';
import { html, nomsTechnos, t } from './outils.ts';

/** Ordre des lignes de vie du diagramme, de gauche à droite. */
export const SYSTEMES: Systeme[] = ['outlook', 'erp', 'mobile', 'compta', 'support'];

export function rendreEntreprise({ entreprise: e }: Contenu): string {
  return html`<section class="entreprise" id="entreprise" aria-labelledby="titre-entreprise" data-etape="En entreprise">
  <svg class="trait" data-trait="entreprise" aria-hidden="true"><path/></svg>
  <header class="entreprise-tete">
    <h2 id="titre-entreprise">${t(e.titre)}</h2>
    <p>${t(e.intro)}</p>
  </header>
  <div class="sequence">
    <ul class="systemes" aria-hidden="true">${SYSTEMES.map((s) => `<li data-systeme="${s}">${t(e.systemes[s])}</li>`)}</ul>
    <ol class="outils">
      ${e.outils.map(
        (o) => html`<li class="outil" id="outil-${o.id}" data-de="${SYSTEMES.indexOf(o.de)}" data-vers="${SYSTEMES.indexOf(o.vers)}">
        <div class="outil-texte">
          <h3>${t(o.nom)}</h3>
          <p class="outil-trajet">${t(e.systemes[o.de])} <span aria-label="vers">→</span> ${t(e.systemes[o.vers])}</p>
          <p class="outil-probleme">${t(o.probleme)}</p>
          <p>${t(o.fait)}</p>
          <p class="pile">${nomsTechnos(o.pile, o.autres).map((x) => `<span>${t(x)}</span>`).join(' ')}</p>
        </div>
      </li>`,
      )}
    </ol>
  </div>
</section>`;
}

/** Pour chaque techno, les endroits du site où elle a servi. */
export function indexTechnos(c: Contenu): { techno: Techno; usages: { nom: string; url: string }[] }[] {
  const usages = new Map<Techno, { nom: string; url: string }[]>();
  const noter = (pile: Techno[], nom: string, url: string) => {
    for (const k of pile) {
      const liste = usages.get(k) ?? [];
      if (!liste.some((u) => u.nom === nom)) liste.push({ nom, url });
      usages.set(k, liste);
    }
  };
  for (const p of [c.dari, c.atelier, c.diwall]) noter(p.pile, p.nom, `#${p.id}`);
  for (const o of c.entreprise.outils) noter(o.pile, o.nom, `#outil-${o.id}`);
  for (const e of [...c.parcours.etapes].reverse()) {
    for (const p of e.passages) {
      noter(p.pile, p.organisation === 'Crédit Agricole Technologies et Services' ? 'Crédit Agricole' : p.organisation, `#etape-${e.id}`);
      for (const m of [...(p.missions ?? [])].reverse()) noter(m.pile, m.client.split(',')[0]!, `#etape-${e.id}`);
    }
  }
  return (Object.keys(TECHNOS) as Techno[])
    .filter((k) => usages.has(k))
    .map((techno) => ({ techno, usages: usages.get(techno)! }));
}

export function rendreCompetences(c: Contenu): string {
  return html`<section class="competences" id="competences" aria-labelledby="titre-competences" data-etape="Compétences">
  <svg class="trait" data-trait="competences" aria-hidden="true"><path/></svg>
  <header>
    <h2 id="titre-competences">${t(c.competences.titre)}</h2>
    <p>${t(c.competences.intro)}</p>
  </header>
  <dl class="index">${indexTechnos(c).map(
    ({ techno, usages }) => `<div><dt>${t(TECHNOS[techno])}</dt><dd>${usages
      .map((u) => `<a href="${u.url}">${t(u.nom)}</a>`)
      .join(', ')}</dd></div>`,
  )}</dl>
</section>`;
}

export function rendreArrivee({ arrivee: a, identite: i }: Contenu): string {
  return html`<section class="arrivee" id="contact" aria-labelledby="titre-contact" data-etape="Arrivée">
  <svg class="trait" data-trait="arrivee" aria-hidden="true"><path/></svg>
  <div class="finisher" data-finisher>
    <p class="finisher-titre">${t(a.titre)}</p>
    <p class="finisher-sous">${t(a.carte)}</p>
    <dl class="finisher-mesures">
      <div><dt>Temps</dt><dd data-temps>–</dd></div>
      <div><dt>${t('Distance défilée')}</dt><dd data-distance>–</dd></div>
      <div><dt>${t('Étapes vues')}</dt><dd data-etapes>–</dd></div>
      <div data-ligne-10km hidden><dt>${t('Votre 10 km')}</dt><dd data-10km></dd></div>
      <div data-ligne-verdicts hidden><dt>${t('D’accord avec Diwall')}</dt><dd data-verdicts></dd></div>
    </dl>
    <div class="finisher-signature" data-signature></div>
    <p class="finisher-note">${t(a.confidentialite)}</p>
    <button type="button" class="bouton-nu" data-garder hidden>${t('Enregistrer la carte (PNG)')}</button>
  </div>
  <div class="contact">
    <h2 id="titre-contact">${t(a.appel)}</h2>
    <p>${t(a.suite)}</p>
    <p class="contact-courriel"><a href="mailto:${i.courriel}">${t(i.courriel)}</a></p>
    <p class="contact-liens"><a class="lien-fort" href="${i.linkedin}" rel="noopener me">LinkedIn</a> <a class="lien-fort" href="CV.pdf">Mon CV en PDF</a></p>
  </div>
</section>`;
}
