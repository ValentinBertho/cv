# CV de Valentin Bertho : une seule ligne

Le site : <https://cv-pi-black.vercel.app/>

Un trait rouge continu traverse toute la page. C'est une trace GPS sur une vraie carte de Bretagne, puis le profil altimétrique du même parcours, une courbe d'allure, une signature, un balayage d'analyse, un message entre logiciels, et enfin le cadre d'une carte de finisher.

## Lancer le site

Il faut Node 22.18 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

Le site complet, avec le PDF et l'image de partage :

```bash
npm run build
```

```bash
npm run preview
```

Il s'ouvre sur <http://localhost:4173/cv/>. Le PDF est imprimé par le Chrome, le Chromium ou l'Edge installé sur la machine. Si aucun n'est trouvé, donnez son chemin dans la variable `CHROMIUM`.

Les tests et les types :

```bash
npm test
```

```bash
npm run types
```

## Changer un texte

Tout est dans [`src/contenu.ts`](src/contenu.ts) : textes, dates, projets, compétences. Le site, le PDF, l'image de partage et les données structurées en sortent. Les espaces insécables se posent toutes seules.

Deux lignes attendent une réponse : `recherche` et `disponibilite`. Tant qu'elles valent `null`, rien ne s'affiche.

`npm test` refuse un numéro de téléphone, un code postal, un lien interne cassé ou une techno sans projet. `npm run build` refuse un PDF de plus de deux pages.

## Comment c'est rangé

| Dossier | Rôle |
| --- | --- |
| `src/contenu.ts` | le contenu, et lui seul |
| `src/rendu/` | écrit le HTML au build : le site se lit sans JavaScript |
| `src/client/trait/` | dessine le trait, section par section |
| `src/client/demos/` | DARI Lab, Mon Petit Atelier, Diwall |
| `src/moteur/` | calculs purs : allures, devis, signature |
| `src/carte/` | fonds de carte simplifiés, tracé des routes et profil altimétrique |
| `scripts/` | prépare la carte, la police, l'alphabet de la signature, la référence VDOT, le PDF |

Les scripts de `scripts/` ne servent qu'à refaire les fichiers déjà enregistrés dans le dépôt. Seuls `documents.mjs` (le PDF et les images) et `hebergement.ts` (l'adresse du site) servent à chaque build.

`src/moteur/vdot.ts` est le portage de `VdotEngine.java` (dépôt coach-app). `tests/vdot-reference.json` contient les résultats de la classe Java d'origine, et les tests comparent les deux. Pour la régénérer :

```bash
scripts/vdot/generer-reference.sh ../coach-app
```

## Mise en ligne

Vercel publie `main`, et un aperçu de chaque autre branche. [`vercel.json`](vercel.json) y ajoute le navigateur qui imprime le PDF.

[`.github/workflows/site.yml`](.github/workflows/site.yml) vérifie chaque branche et publie aussi `main` sur GitHub Pages, sous `/cv/`. Dans Settings → Pages, la source doit être « GitHub Actions ». Sinon, l'adresse GitHub renvoie vers celle de Vercel.

## Sources et licences

- Côtes, rivières et routes : © contributeurs OpenStreetMap (ODbL), distribués par Overture Maps.
- Relief : Copernicus DEM GLO-30 et GLO-90, © DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, fourni dans le cadre de Copernicus par l'Union européenne et l'ESA.
- Police : Archivo, par Omnibus-Type (OFL 1.1, voir `src/polices/OFL.txt`).
- Alphabet de la signature au clavier : EMS Allure, par Sheldon B. Michaels, d'après Allura de TypeSETit (OFL 1.1).
