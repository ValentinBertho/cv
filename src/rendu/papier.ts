/**
 * La version papier : une à deux pages A4, une seule colonne, du vrai texte.
 * Mêmes données que le site. Imprimée en PDF par `scripts/documents.mjs`.
 */
import { TECHNOS, type Contenu, type Passage } from '../types.ts';
import { html, mois, nomsTechnos, t } from './outils.ts';

/** Polices du PDF, en adresses `data:`. */
export interface Polices {
  texte: string;
  fort: string;
  titre: string;
}

const STYLE = `
@page { size: A4; margin: 12mm 15mm 11mm 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { font: 9.7pt/1.37 Texte, sans-serif; color: #10241e; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { width: 195mm; }
b, strong, h2, h3, h4 { font-family: Fort, sans-serif; font-weight: normal; }
a { color: inherit; text-decoration: none; white-space: nowrap; }
ul { list-style: none; }
header { padding: 0 0 4.2mm 20mm; }
h1 { font: 31pt/0.95 Titre, sans-serif; letter-spacing: -0.03em; }
.metier { margin-top: 2.4mm; font: 13pt/1.2 Fort, sans-serif; }
.contact { margin-top: 1.4mm; }
/* Le trait : il souligne le nom, tourne, et descend la marge jusqu'à la dernière ligne. */
main { position: relative; margin-left: 9mm; padding: 4.6mm 0 1mm 11mm; border: solid #d90b2e; border-width: 1.5pt 0 0 1.5pt; border-top-left-radius: 7mm; }
main::after { content: ''; position: absolute; left: -2.3mm; bottom: -1.5mm; width: 3.8mm; height: 3.8mm; border-radius: 50%; background: #d90b2e; }
.profil { font-size: 10.6pt; }
section { margin-top: 4.4mm; }
h2 { position: relative; margin-bottom: 1.7mm; font: 12.5pt/1.1 Titre, sans-serif; letter-spacing: -0.015em; break-after: avoid; }
.poste { position: relative; margin-top: 2.7mm; }
.poste::before { content: ''; position: absolute; left: -12.55mm; top: 0.95mm; width: 2.8mm; height: 2.8mm; border: 1.2pt solid #10241e; border-radius: 50%; background: #fff; }
h3 { font-size: 10.9pt; line-height: 1.25; break-after: avoid; }
.dates { white-space: nowrap; }
.poste p, .poste ul { max-width: 163mm; }
.chez { break-after: avoid; }
.pile { color: #42564d; }
.missions { margin-top: 1mm; }
li { margin-top: 1mm; break-inside: avoid; }
.court, .poste:not(.long) { break-inside: avoid; }
.nouvelle { break-before: page; margin-top: 0; }
.familles li { margin-top: 0.5mm; }
`;

const present = (p: Passage): string => `${mois(p.debut)} – ${p.fin ? mois(p.fin) : 'aujourd’hui'}`;
const liste = (noms: string[]): string => noms.map(t).join(', ');
const court = (url: string): string => url.replace(/^https?:\/\/(www\.)?|\/$/g, '');
const minuscule = (texte: string): string => texte[0]!.toLowerCase() + texte.slice(1);
const lien = (url: string): string => `<a href="${url}">${t(court(url))}</a>`;

function poste(p: Passage, commune: string): string {
  return html`<article class="poste${p.missions && ' long'}">
  <h3>${t(p.titre)}</h3>
  <p class="chez"><b>${t(p.organisation)}</b>${p.organisation.includes(commune) ? '' : `, ${t(commune)}`}, <span class="dates">${present(p)}</span></p>
  <p>${t(p.texte)}${p.pourQui && ` Pour ${t(p.pourQui)}.`}</p>
  ${p.missions && `<ul class="missions">${p.missions
    .map((m) => `<li><b>${t(m.client)}</b> (${t(m.periode)}). ${t(m.texte)} <span class="pile">${liste(nomsTechnos(m.pile, m.autres))}.</span></li>`)
    .join('')}</ul>`}
  ${(p.pile.length || p.autres) && `<p class="pile">${liste(nomsTechnos(p.pile, p.autres))}.</p>`}
</article>`;
}

export function rendrePapier(c: Contenu, polices: Polices): string {
  const { identite: i, entreprise: e } = c;
  const passages = [...c.parcours.etapes].reverse().flatMap((x) => x.passages.map((p) => ({ p, commune: x.commune })));
  const de = (type: Passage['type']) => passages.filter(({ p }) => p.type === type).map(({ p, commune }) => poste(p, commune));
  const produits = [c.dari, c.atelier, c.diwall];
  const police = (nom: string, url: string) => `@font-face{font-family:${nom};src:url(${url}) format('truetype')}`;
  return html`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>${t(`CV de ${i.prenom} ${i.nom}, ${minuscule(i.metier)}`)}</title>
<style>${police('Texte', polices.texte)}${police('Fort', polices.fort)}${police('Titre', polices.titre)}${STYLE}</style></head>
<body>
<header>
  <h1>${t(`${i.prenom} ${i.nom}`)}</h1>
  <p class="metier">${t(i.metier)}</p>
  <p class="contact">${t(i.ville)} · <a href="mailto:${i.courriel}">${t(i.courriel)}</a><br>${lien(i.linkedin)} · ${lien(c.partage.url)}</p>
</header>
<main>
  <p class="profil">${t(i.experience)} : ${liste(i.technos)}. ${t(i.phrase)}</p>
  ${i.recherche && `<p class="profil"><b>${t([i.recherche, i.disponibilite].filter(Boolean).join('. '))}.</b></p>`}
  <section>
    <h2>Expérience professionnelle</h2>
    ${de('emploi')}
  </section>
  <section>
    <h2>Formation</h2>
    ${de('formation')}
  </section>
  <section class="nouvelle">
    <h2>${t('Outils métier réalisés en entreprise')}</h2>
    <ul>${e.outils.map((o) => `<li><b>${t(o.nom)}</b> (${t(e.systemes[o.de])} → ${t(e.systemes[o.vers])}). ${t(o.probleme)} ${t(o.fait)} <span class="pile">${liste(nomsTechnos(o.pile, o.autres))}.</span></li>`)}</ul>
  </section>
  <section>
    <h2>Produits personnels</h2>
    <ul>${produits.map((p) => `<li><b>${t(p.nom)}</b>, ${t(minuscule(p.quoi))}. ${t(p.etat)}. ${t(p.resume)} ${p.chiffres
      .map((x) => `${t(x.valeur)} ${t(x.libelle)}`)
      .join(', ')}. <span class="pile">${liste([...new Set([...nomsTechnos(p.pile), ...(p.autres ?? [])])])}.</span> ${lien(p.liens[0]!.url)}</li>`)}</ul>
  </section>
  <section class="court">
    <h2>Compétences</h2>
    <ul class="familles">${c.competences.familles.map((f) => `<li><b>${t(f.nom)} :</b> ${liste([...f.technos.map((k) => TECHNOS[k]), ...f.autres])}</li>`)}</ul>
  </section>
  <section class="court">
    <h2>${t('Langues et centres d’intérêt')}</h2>
    <p>${liste(i.langues)}. ${t(`${i.loisirs[0]}, ${i.loisirs.slice(1).join(', ').toLowerCase()}`)}.</p>
  </section>
</main>
</body></html>`;
}
