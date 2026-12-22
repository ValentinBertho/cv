import { totaux } from '../moteur/devis.ts';
import { calculerSeance, TEMPS_DEFAUT, TEMPS_MAX, TEMPS_MIN } from '../moteur/seance.ts';
import { formaterAllure, formaterTemps } from '../moteur/vdot.ts';
import type { Changement, Contenu, LigneDevis, Produit, Verdict } from '../types.ts';
import { crete } from './carte.ts';
import { html, nomsTechnos, prix, t, textes } from './outils.ts';

const tete = (p: Produit): string => html`<header class="produit-tete">
    <h3 class="produit-nom">${t(p.nom)}</h3>
    <div class="produit-dit">
      <p class="produit-quoi">${t(p.quoi)}</p>
      <p>${t(p.resume)}</p>
    </div>
  </header>`;

const suite = (p: Produit): string => html`<div class="produit-suite">
    <div class="produit-faits">
      <ul class="points">${p.points.map((x) => `<li>${t(x)}</li>`)}</ul>
      <dl class="chiffres">${p.chiffres.map(
        (c) => `<div title="${t(c.preuve)}"><dt>${t(c.libelle)}</dt><dd>${t(c.valeur)}</dd></div>`,
      )}</dl>
      <p class="pile">${nomsTechnos(p.pile).map((x) => `<span>${t(x)}</span>`).join(' ')}</p>
      <p class="etat">${t(p.etat)}.</p>
      <p class="liens">${p.liens
        .map((l, i) => `<a class="${i ? 'lien-fort' : 'bouton'}" href="${l.url}" rel="noopener">${t(l.texte)}</a>`)
        .join(' ')}</p>
    </div>
    <figure class="capture">
      <img src="captures/${p.capture.fichier}.webp" srcset="captures/${p.capture.fichier}-780.webp 780w, captures/${p.capture.fichier}.webp ${p.capture.largeur}w" sizes="(min-width: 62.5rem) 50vw, 90vw" alt="${t(p.capture.alt)}" width="${p.capture.largeur}" height="${p.capture.hauteur}" loading="lazy" decoding="async">
      <figcaption>${t(p.capture.legende)}</figcaption>
    </figure>
  </div>`;

/* ---------------------------------------------------------------- DARI Lab */

function dari({ dari: p }: Contenu): string {
  const s = calculerSeance(TEMPS_DEFAUT);
  return html`<article class="produit dari" id="${p.id}" data-etape="${t(p.nom)}">
  ${tete(p)}
  <div class="demo allure" data-demo="dari" data-textes="${textes(p.textes)}">
    <form class="chrono" data-chrono>
      <label for="chrono">${t(p.question)}</label>
      <div class="chrono-saisie">
        <button type="button" data-pas="-15" aria-label="15 secondes de moins">−</button>
        <input id="chrono" name="chrono" type="text" inputmode="text" autocomplete="off" spellcheck="false" value="${formaterTemps(TEMPS_DEFAUT)}" aria-describedby="chrono-aide">
        <button type="button" data-pas="15" aria-label="15 secondes de plus">+</button>
      </div>
      <input class="curseur" type="range" name="curseur" min="${TEMPS_MIN}" max="${TEMPS_MAX}" step="5" value="${TEMPS_DEFAUT}" aria-label="Temps sur 10 km" aria-valuetext="${formaterTemps(TEMPS_DEFAUT)}">
      <p class="aide" id="chrono-aide" data-aide>${t(p.consigne)}</p>
    </form>
    <dl class="allures" aria-live="polite">
      <div><dt>VDOT</dt><dd data-vdot>${String(s.vdot.toFixed(1)).replace('.', ',')}</dd></div>
      <div><dt>${t('Endurance fondamentale')}</dt><dd><b data-endurance>${formaterAllure(s.endurance)}</b> /km</dd></div>
      <div><dt>Seuil</dt><dd><b data-seuil>${formaterAllure(s.seuil)}</b> /km</dd></div>
    </dl>
    <figure class="courbe" data-courbe>
      <figcaption><b>${t(p.seance.nom)}</b> ${t(p.seance.legende)}</figcaption>
      <div class="courbe-aire" data-aire></div>
    </figure>
    <div class="equivalences">
      <p>${t(p.equivalences)}</p>
      <dl>${s.equivalences.map(
        (q) => `<div><dt>${t(q.distance)}</dt><dd data-equivalence>${formaterTemps(q.temps)}</dd></div>`,
      )}</dl>
    </div>
    <p class="preuve">${t(p.preuve)}</p>
  </div>
  ${suite(p)}
</article>`;
}

/* ------------------------------------------------------- Mon Petit Atelier */

const lignes = (liste: LigneDevis[], classe = ''): string =>
  liste
    .map((l) => `<tr${classe}><td>${t(l.libelle)}</td><td>${t(l.type)}</td><td>${prix(l.ht)}</td></tr>`)
    .join('');

function atelier({ atelier: p }: Contenu): string {
  const x = totaux(p.devis);
  const mots = p.textes;
  return html`<article class="produit atelier" id="${p.id}" data-etape="${t(p.nom)}">
  ${tete(p)}
  <div class="demo signature" data-demo="atelier" data-etat="devis" data-textes="${textes({
    ...p.textes, consigne: p.consigne, client: p.client, ht: [x.ht, totaux([...p.dejaPrevu, ...p.devis]).ht],
  })}">
    <div class="dossier">
      <p class="consigne" data-consigne aria-live="polite">${t(p.consigne)}</p>
      <ol class="etats" aria-label="Avancement du dossier">
        <li data-pour="devis" aria-current="step"><b>${t(mots.documents.devis)}</b> <span>${t(mots.etats.aSigner)}</span></li>
        <li data-pour="ordre"><b>${t(mots.documents.ordre)}</b> <span>${t(mots.etats.aVenir)}</span></li>
        <li data-pour="facture"><b>${t(mots.documents.facture)}</b> <span>${t(mots.etats.aVenir)}</span></li>
      </ol>
      <p class="fictif">${t(p.fictif)}</p>
    </div>
    <div class="feuillet" data-feuillet>
      <div class="feuillet-tete">
        <p class="feuillet-de"><b>Atelier Rayon Vert</b><br>Nantes</p>
        <h4><span data-type>${t(mots.documents.devis)}</span> <span class="numero-doc" data-numero>DEV-20261222-0001</span></h4>
        <p class="feuillet-pour">${t(p.client)}<br>${t(p.velo)}</p>
      </div>
      <p class="note"><b>${t(p.mecanicien)} :</b> ${t(p.note)}</p>
      <table>
        <thead><tr><th scope="col">${t('Désignation')}</th><th scope="col">Type</th><th scope="col">Prix HT</th></tr></thead>
        <tbody class="deja" data-deja hidden>${lignes(p.dejaPrevu)}</tbody>
        <tbody>${lignes(p.devis)}</tbody>
        <tfoot>
          <tr><th scope="row" colspan="2">Total HT</th><td data-ht>${prix(x.ht)}</td></tr>
          <tr><th scope="row" colspan="2">${t('TVA 20 %')}</th><td data-tva>${prix(x.tva)}</td></tr>
          <tr class="ttc"><th scope="row" colspan="2">Total TTC</th><td data-ttc>${prix(x.ttc)}</td></tr>
        </tfoot>
      </table>
      <div class="accord">
        <p class="accord-titre" id="accord-titre" data-accord>${t(mots.accord)}</p>
        <div class="pad" data-pad role="img" aria-labelledby="accord-titre"></div>
        <p class="erreur" role="alert" data-erreur></p>
      </div>
    </div>
    <form class="commandes" data-commandes>
      <p class="clavier"><label for="nom-signature">${t(mots.clavier)}</label>
        <input id="nom-signature" name="nom" type="text" maxlength="24" autocomplete="off" spellcheck="false" placeholder="${t(p.client)}"></p>
      <p class="commandes-boutons"><button class="bouton" type="submit" data-action>${t(mots.signer)}</button>
      <button class="bouton-nu" type="button" data-effacer>${t(mots.effacer)}</button></p>
    </form>
  </div>
  ${suite(p)}
</article>`;
}

/* ------------------------------------------------------------------ Diwall */

const VERDICTS: Verdict[] = ['ok', 'verifier', 'retirer'];

function changement(c: Changement, noms: Record<Verdict, string>, mots: Contenu['diwall']['textes']): string {
  return html`<li class="changement" data-changement="${c.id}" data-verdict="${c.verdict}">
    <div class="changement-quoi">
      <p class="changement-etat">${t(c.etat)}</p>
      <h4>${t(c.nom)}</h4>
      <p class="changement-genre">${t(c.genre)}</p>
      <ul>${c.details.map((d) => `<li>${t(d)}</li>`)}</ul>
    </div>
    <div class="changement-avis">
      <fieldset>
        <legend>${t(mots.vous)}</legend>
        ${VERDICTS.map((v) => `<label><input type="radio" name="verdict-${c.id}" value="${v}"><span>${t(noms[v])}</span></label>`)}
      </fieldset>
      <details class="reponse">
        <summary>${t(mots.lire)}</summary>
        <p class="reponse-qui" data-comparaison>${t(mots.diwall)}</p>
        <p class="reponse-verdict verdict-${c.verdict}">${t(noms[c.verdict])}</p>
        <p>${t(c.raison)}</p>
        <p class="reponse-pourquoi">${t(c.pourquoi)}</p>
      </details>
    </div>
  </li>`;
}

function diwall({ diwall: p }: Contenu): string {
  return html`<article class="produit diwall" id="${p.id}" data-etape="${t(p.nom)}">
  ${tete(p)}
  <div class="demo analyse" data-demo="diwall" data-textes="${textes(p.textes)}">
    <div class="analyse-tete">
      <p class="analyse-question">${t(p.question)}</p>
      <p>${t(p.consigne)}</p>
    </div>
    <ol class="changements" data-changements>${p.changements.map((c) => changement(c, p.verdicts, p.textes))}</ol>
    <p class="bilan" data-bilan aria-live="polite">${t(p.fictif)}</p>
  </div>
  ${suite(p)}
</article>`;
}

export const rendreProduits = (c: Contenu): string => html`<section class="projets" id="projets" aria-labelledby="titre-projets">
  <header class="projets-tete">
    ${crete()}
    <h2 id="titre-projets">${c.projets.titre.map((x) => `<span>${t(x)}</span>`).join(' ')}</h2>
    <div><p>${t(c.projets.intro)}</p><noscript><p>${t(c.projets.sansScript)}</p></noscript></div>
  </header>
  ${dari(c)}
  ${atelier(c)}
  ${diwall(c)}
</section>`;
