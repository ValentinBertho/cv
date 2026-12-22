/**
 * Tout le contenu du site et du PDF.
 *
 * C'est le seul fichier à modifier pour changer un texte, une date ou un projet.
 * Les espaces insécables (avant « : », « ? », dans « 1 200 »…) sont posées
 * automatiquement : écrivez avec des espaces normales.
 * Dans un titre, « {km} » est remplacé par la longueur du tracé de la carte.
 */
import type { Contenu } from './types.ts';

export const contenu: Contenu = {
  identite: {
    prenom: 'Valentin',
    nom: 'Bertho',
    metier: 'Développeur full stack',
    ville: 'La Chapelle-sur-Erdre',
    experience: 'Plus de 10 ans d’expérience',
    technos: ['Java / Spring Boot', 'C# / .NET', 'Angular', 'SQL'],
    phrase:
      'Mon métier, c’est de comprendre comment les gens travaillent (comptables, techniciens, coachs, garagistes) et d’en faire un outil qui tourne.',
    // À compléter si besoin, par exemple « CDI » et « Dès mars ». `null` : rien n'est affiché.
    recherche: null,
    disponibilite: null,
    courriel: 'valentin.bertho@gmail.com',
    linkedin: 'https://www.linkedin.com/in/valentin-bertho-002279b9/',
    langues: ['Anglais'],
    loisirs: ['Athlétisme', 'Cyclisme', 'Randonnée', 'Voyages'],
  },

  depart: {
    invitation: 'Je cours, je roule, je randonne. Ce CV se lit comme une trace : suivez-la.',
    liens: [
      { texte: 'Voir mes projets', url: '#projets' },
      { texte: 'Me contacter', url: '#contact' },
    ],
  },

  parcours: {
    titre: 'Mon parcours tient en {km} km.',
    intro: 'Quatre communes entre Ploemeur et Nantes. Le trait suit les vraies routes qui les relient.',
    etapes: [
      {
        id: 'ploemeur',
        lieu: 'ploemeur',
        commune: 'Ploemeur',
        passages: [
          {
            type: 'formation',
            titre: 'BTS SIO, option SLAM',
            organisation: 'Notre-Dame de La Paix',
            debut: '2012-09',
            fin: '2014-06',
            texte:
              'Solutions logicielles et applications métiers : deux ans pour apprendre à écrire des logiciels qui servent au travail des autres.',
            pile: [],
          },
        ],
      },
      {
        id: 'vannes',
        lieu: 'vannes',
        commune: 'Vannes',
        passages: [
          {
            type: 'emploi',
            titre: 'Développeur informatique',
            organisation: 'Crédit Agricole Technologies et Services',
            debut: '2014-09',
            fin: '2015-09',
            texte: 'Mon premier poste, la même année que la licence : j’écris et je maintiens des scripts.',
            pourQui: 'le service gestion des risques bancaires',
            pile: ['csharp', 'sqlserver', 'powershell', 'vbs'],
          },
          {
            type: 'formation',
            titre: 'Licence pro CSD',
            organisation: 'IUT de Vannes',
            debut: '2014-09',
            fin: '2015-09',
            texte: 'Conception de solutions décisionnelles.',
            pile: [],
          },
        ],
      },
      {
        id: 'oleap',
        lieu: 'chapelle',
        commune: 'La Chapelle-sur-Erdre',
        passages: [
          {
            type: 'emploi',
            titre: 'Consultant développeur informatique',
            organisation: 'OLEAP',
            debut: '2015-09',
            fin: '2018-09',
            texte:
              'Je recueille le besoin auprès des utilisateurs, puis je construis l’outil qui manque autour de Sage 100 et Sage 1000 : interfaces web, API, traitements automatisés.',
            pourQui: 'les équipes comptabilité, finance, paie, gestion commerciale et décisionnel',
            pile: ['csharp', 'dotnet', 'sqlserver', 'angular', 'sage', 'delphi'],
            autres: ['ASP.NET', 'HTML', 'CSS', 'Postman'],
          },
        ],
      },
      {
        id: 'nantes',
        lieu: 'nantes',
        commune: 'Nantes',
        passages: [
          {
            type: 'emploi',
            titre: 'Ingénieur études et développement',
            organisation: 'Apside',
            debut: '2018-09',
            fin: '2022-04',
            texte: 'Quatre clients, quatre métiers à comprendre avant d’écrire la première ligne.',
            pile: [],
            missions: [
              {
                client: 'Euro Information',
                periode: '2018 – 2020',
                texte: 'Outils intranet et internet du groupe Crédit Mutuel / CIC, notamment pour la formation.',
                pile: ['csharp', 'dotnet', 'sqlserver', 'vbs'],
                autres: ['XAML', 'HTML', 'Devbooster'],
              },
              {
                client: 'IBP, Banque Populaire',
                periode: '2020 – 2021',
                texte: 'Un portail intranet pour BPCE SC, de la conception au déploiement.',
                pile: ['csharp', 'dotnet', 'sharepoint', 'powershell', 'jenkins'],
                autres: ['.NET 4.5', 'SharePoint 2016', 'XL Deploy', 'Jira', 'HTML5', 'CSS'],
              },
              {
                client: 'Showroomprivé',
                periode: '2021',
                texte: '« Purchase Tool », le module d’achat, de l’analyse du besoin au code.',
                pile: ['csharp', 'dotnet', 'angular', 'sqlserver', 'azure'],
                autres: ['.NET Core 5', 'Angular 9', 'Azure DevOps'],
              },
              {
                client: 'Air Pays de la Loire',
                periode: '2021 – 2022',
                texte: 'Des cartes et des tableaux interactifs pour suivre la qualité de l’air dans la région.',
                pile: ['java', 'spring', 'hibernate', 'angular', 'sqlserver', 'leaflet', 'd3'],
                autres: ['GitHub'],
              },
            ],
          },
        ],
      },
      {
        id: 'mismo',
        lieu: 'chapelle',
        commune: 'La Chapelle-sur-Erdre',
        passages: [
          {
            type: 'emploi',
            titre: 'Concepteur développeur d’applications',
            organisation: 'MISMO',
            debut: '2022-04',
            fin: null,
            texte:
              'J’analyse le besoin, je le rédige, je développe, et je suis l’application jusqu’en production. Des API, des interfaces web métier, et des liaisons entre l’ERP et Office 365, LUCCA ou CHORUS.',
            pourQui: 'des entreprises qui gèrent leur activité dans un ERP',
            pile: ['java', 'spring', 'hibernate', 'csharp', 'dotnet', 'sqlserver', 'azure', 'gitlab'],
            autres: ['.NET Core', 'Postman', 'SOAP UI', 'IntelliJ', 'Visual Studio', 'SSMS'],
          },
        ],
      },
    ],
  },

  projets: {
    titre: ['Le soir, je construis mes propres produits.', 'Et je les mets en production.'],
    intro: 'En voici trois. Je ne les résume pas : essayez-les, le trait vous sert d’outil.',
    sansScript: 'JavaScript est coupé dans votre navigateur : les démos restent sur leur exemple.',
  },

  // Relevé du 14 décembre 2026, dépôt coach-app, commit e84d93d.
  dari: {
    id: 'dari-lab',
    nom: 'DARI Lab',
    quoi: 'Coaching de course à pied',
    etat: 'En production sur darilab.app',
    resume:
      'Le coach prépare une séance pour tout son groupe. Chaque athlète la reçoit avec ses propres allures, calculées depuis ses chronos.',
    question: 'Votre temps sur 10 km ?',
    consigne: 'Changez le temps : le trait est votre séance, il bouge avec vous.',
    seance: {
      nom: '6 × 1000 m au seuil',
      legende: '20 min d’échauffement, six fois 1000 m au seuil avec 90 s de trot, 10 min de retour au calme.',
    },
    equivalences: 'À niveau égal, ce 10 km vaut aussi',
    preuve:
      'Calculé dans votre navigateur avec le moteur du produit : ma classe Java VdotEngine, portée en TypeScript et comparée à l’original par les tests de ce site.',
    textes: {
      refus: 'Entrez un temps entre 27:00 et 1:30:00, par exemple 48:30.',
      echauffement: 'Échauffement',
      repetition: '1000 m',
      retour: 'Retour au calme',
      endurance: 'Endurance',
      seuil: 'Seuil',
    },
    points: [
      'Les sorties reviennent de Strava et se rattachent à la séance prévue. Sans preuve suffisante, rien n’est rattaché.',
      'Le coach décide : le produit ne modifie jamais une séance seul.',
    ],
    chiffres: [
      {
        valeur: '18',
        libelle: 'moteurs de calcul',
        preuve: 'classes *Engine de back/src/main/java/com/coachrun/engine',
      },
      {
        valeur: '1 227',
        libelle: 'tests côté serveur',
        preuve: 'annotations @Test et @ParameterizedTest de back/src/test, au 14 décembre 2026',
      },
      {
        valeur: '597',
        libelle: 'tests côté navigateur',
        preuve: 'appels it() et test() des fichiers .spec.ts de front/src, au 14 décembre 2026',
      },
    ],
    pile: ['java', 'spring', 'hibernate', 'postgresql', 'angular', 'typescript', 'leaflet', 'docker'],
    autres: ['Java 21', 'Spring Boot 3.5', 'Angular 21', 'PWA', 'API Strava', 'Playwright'],
    liens: [
      { texte: 'Ouvrir darilab.app', url: 'https://www.darilab.app' },
      { texte: 'Lire le code', url: 'https://github.com/ValentinBertho/coach-app' },
    ],
    capture: {
      fichier: 'dari-lab',
      alt: 'Calendrier d’entraînement d’un athlète dans DARI Lab, avec les séances de la semaine.',
      largeur: 1440,
      hauteur: 900,
      legende: 'Le calendrier du coach. Club et athlètes de démonstration.',
    },
  },

  // Relevé du 11 décembre 2026, dépôt mon-petit-atelier, commit dd130f3.
  atelier: {
    id: 'mon-petit-atelier',
    nom: 'Mon Petit Atelier',
    quoi: 'Gestion pour garages et ateliers vélo',
    etat: 'En ligne sur monpetitatelier.app, en bêta',
    resume:
      'Rendez-vous, devis, réparations, factures. Le client signe sur son téléphone, l’atelier répare, la facture reprend le travail déjà saisi.',
    client: 'Léa Martin',
    velo: 'Moustache Samedi 28.3',
    mecanicien: 'Hugo Perrin',
    note: 'Plaquettes arrière usées jusqu’au métal, pneu arrière à remplacer, feu arrière en panne. Vélo prêt ce soir si accord avant 15 h.',
    consigne: 'Vous êtes Léa. Le mécanicien attend votre accord : signez sur le trait.',
    // Données de ShowcaseGarageSeeder.java.
    devis: [
      { libelle: 'Plaquettes de frein à disque (paire)', type: 'Pièce', ht: 21 },
      { libelle: 'Pneu 700x40 anti-crevaison', type: 'Pièce', ht: 34 },
      { libelle: 'Montage pneu arrière et plaquettes', type: 'Main-d’œuvre', ht: 25 },
      { libelle: 'Connecteur de feu arrière', type: 'Pièce', ht: 8 },
      { libelle: 'Réparation du câblage du feu arrière', type: 'Main-d’œuvre', ht: 10 },
    ],
    dejaPrevu: [
      { libelle: 'Forfait révision vélo électrique', type: 'Main-d’œuvre', ht: 79 },
      { libelle: 'Mise à jour logicielle du moteur', type: 'Main-d’œuvre', ht: 10 },
    ],
    fictif: 'Atelier, cliente et vélo fictifs : ce sont les données de démonstration du produit.',
    textes: {
      accord: 'Signez ci-dessous avec le doigt pour confirmer votre accord.',
      clavier: 'Ou signez au clavier : tapez votre nom',
      effacer: 'Effacer',
      refus: 'La signature client est obligatoire pour valider le devis.',
      signer: 'Signer et accepter le devis',
      signe: 'Devis accepté et signé le {date}',
      facturer: 'Terminer la réparation et facturer',
      recommencer: 'Recommencer',
      ordre: 'C’est signé. Votre devis est devenu un ordre de réparation, Hugo reprend le vélo.',
      facture: 'Le vélo est prêt. La facture reprend chaque ligne : personne n’a rien ressaisi.',
      documents: { devis: 'Devis', ordre: 'Ordre de réparation', facture: 'Facture' },
      etats: {
        aSigner: 'à signer',
        signe: 'accepté',
        aVenir: 'à venir',
        enCours: 'en cours',
        termine: 'terminé',
        emise: 'émise',
      },
    },
    points: [
      'Le serveur refuse un devis accepté sans signature. La règle est dans le produit, elle est aussi dans cette page.',
      'Les factures sortent au format Factur-X, avec un export FEC pour le comptable.',
    ],
    chiffres: [
      {
        valeur: '310',
        libelle: 'tests côté serveur',
        preuve: 'annotations @Test et @ParameterizedTest de back/src/test, au 11 décembre 2026',
      },
    ],
    pile: ['java', 'spring', 'hibernate', 'postgresql', 'angular', 'typescript', 'docker'],
    autres: ['Java 21', 'Spring Boot 3.2', 'Angular 21', 'Factur-X (PDF/A-3)', 'Export FEC', 'Playwright'],
    liens: [{ texte: 'Ouvrir monpetitatelier.app', url: 'https://www.monpetitatelier.app' }],
    capture: {
      fichier: 'mon-petit-atelier',
      alt: 'Tableau de bord d’un atelier vélo dans Mon Petit Atelier : ce qu’il y a à traiter aujourd’hui.',
      largeur: 1440,
      hauteur: 900,
      legende: 'Le tableau de bord. Atelier de démonstration.',
    },
  },

  // Relevé du 22 décembre 2026, dépôt Diwall, commit d47b6ce.
  diwall: {
    id: 'diwall',
    nom: 'Diwall',
    quoi: 'Sécurité Windows, dans un seul fichier',
    etat: 'En bêta',
    resume:
      'Rien à installer, aucun droit administrateur, aucun appel réseau sans votre demande. Diwall compare le PC à sa dernière analyse et explique chaque changement en une phrase.',
    question: 'Qu’est-ce qui a changé sur ce PC ?',
    consigne: 'Trois changements depuis la dernière analyse. Donnez votre verdict, puis lisez celui de Diwall.',
    verdicts: { ok: 'OK', verifier: 'À vérifier', retirer: 'À retirer' },
    // Éléments de scripts/maquette/pont.js, raisons de src/locales/fr.json.
    changements: [
      {
        id: 'coupons',
        nom: 'Coupons Malins',
        etat: 'Nouveau',
        genre: 'Extension Chrome 3.1.0',
        details: [
          'Installée par un autre programme',
          'Peut dialoguer avec un programme du PC et régler le proxy',
          'Lit amazon.fr, cdiscount.com et fnac.com',
        ],
        verdict: 'verifier',
        raison:
          'Cette extension a des droits étendus sur le navigateur (par exemple dialoguer avec un programme du PC ou faire passer votre navigation par un autre serveur), et elle n’a pas été installée depuis la boutique officielle.',
        pourquoi:
          'Diwall ne dit « À retirer » que pour une extension reconnue malveillante par sa base de réputation. Ici il a un doute, il le dit.',
      },
      {
        id: 'darkreader',
        nom: 'Dark Reader',
        etat: 'Modifié',
        genre: 'Extension Chrome, 4.9.86 → 4.9.92',
        details: [
          'Vient de la boutique officielle',
          'Demande une permission de plus : les cookies',
          'Lit tous les sites visités',
        ],
        verdict: 'ok',
        raison: 'Rien à signaler.',
        pourquoi:
          'C’était le piège. La permission « cookies » est très répandue dans des extensions saines : seule, elle ne dit rien. Une alerte à chaque fois, et plus personne ne lirait les vraies.',
      },
      {
        id: 'syshelper',
        nom: 'SysHelper',
        etat: 'Nouveau',
        genre: 'Programme lancé au démarrage',
        details: [
          'Fichier syshelper.exe dans %APPDATA%\\SysHelper',
          'Lancé en silence, avec l’option -silent',
          'Aucune signature numérique',
        ],
        verdict: 'verifier',
        raison:
          'Programme non signé installé dans vos dossiers personnels, là où n’importe quel logiciel peut s’installer sans autorisation.',
        pourquoi: 'Le nom rassure. L’emplacement et l’absence de signature, non.',
      },
    ],
    fictif: 'PC fictif : ces trois éléments viennent de la maquette de Diwall.',
    textes: {
      vous: 'Votre verdict',
      diwall: 'Celui de Diwall',
      lire: 'Lire celui de Diwall',
      pareil: 'Comme vous',
      autre: 'Pas comme vous',
      bilan: 'D’accord avec Diwall : {n} sur {total}.',
      parfait: 'D’accord avec Diwall sur les trois.',
    },
    points: [
      'Un verdict par ligne, une raison par verdict, et jamais de note sur 100.',
      'Chaque action demande votre accord et peut s’annuler.',
    ],
    chiffres: [
      {
        valeur: '474',
        libelle: 'tests en Rust',
        preuve: 'attributs #[test] de crates/ et src-tauri/, au 22 décembre 2026',
      },
    ],
    pile: ['rust', 'tauri', 'vue', 'typescript'],
    autres: ['Tauri 2', 'Vue 3', 'GPL-3.0'],
    liens: [
      { texte: 'Télécharger la bêta', url: 'https://github.com/ValentinBertho/Diwall-releases' },
      { texte: 'Lire le code', url: 'https://github.com/ValentinBertho/Diwall' },
    ],
    capture: {
      fichier: 'diwall',
      alt: 'Vue d’ensemble de Diwall après une analyse, avec les éléments à vérifier.',
      largeur: 1440,
      hauteur: 900,
      legende: 'La vue d’ensemble après une analyse. Données de démonstration.',
    },
  },

  entreprise: {
    titre: 'En entreprise, je fais parler les logiciels entre eux.',
    intro: 'Cinq outils, autour d’un ERP. Suivez le message.',
    systemes: {
      outlook: 'Outlook',
      erp: 'ERP',
      mobile: 'Mobile',
      compta: 'Comptabilité',
      support: 'Support',
    },
    outils: [
      {
        id: 'addin',
        nom: 'Add-in Outlook',
        de: 'outlook',
        vers: 'erp',
        probleme: 'Le mail du client arrive dans Outlook. Son dossier est dans l’ERP.',
        fait: 'Un volet dans Outlook qui range le mail et ses pièces jointes dans l’ERP, crée la demande et ouvre la fiche client.',
        pile: ['typescript', 'office', 'java', 'spring'],
        autres: ['OAuth 2.0', 'Vercel'],
      },
      {
        id: 'mobile',
        nom: 'Application mobile',
        de: 'erp',
        vers: 'mobile',
        probleme: 'Le technicien est chez le client. L’ERP est resté au bureau.',
        fait: 'Une application qui donne les fiches clients, l’historique et les pièces, scanne les codes-barres, fait signer le bon et synchronise dans les deux sens.',
        pile: ['reactnative', 'java', 'spring', 'sqlserver'],
        autres: ['Redux', 'JWT', 'API REST'],
      },
      {
        id: 'frais',
        nom: 'Notes de frais',
        de: 'mobile',
        vers: 'compta',
        probleme: 'Un ticket de caisse doit finir en écriture comptable.',
        fait: 'On photographie le justificatif, l’OCR le lit, le responsable valide et l’écriture part en comptabilité. Les indemnités kilométriques se calculent seules.',
        pile: ['react', 'typescript', 'java', 'spring', 'sqlserver'],
        autres: ['Material UI', 'OCR', 'API REST'],
      },
      {
        id: 'audit',
        nom: 'Ath Audit',
        de: 'compta',
        vers: 'erp',
        probleme: 'La facturation électronique arrive. Des sociétés n’ont pas de SIRET valide dans la base.',
        fait: 'Un audit qui parcourt la base, vérifie chaque SIRET auprès de l’Insee et sort dans Excel les fiches à corriger.',
        pile: ['java', 'spring', 'thymeleaf', 'sqlserver'],
        autres: ['API Sirene (Insee)'],
      },
      {
        id: 'loghelper',
        nom: 'LogHelper',
        de: 'erp',
        vers: 'support',
        probleme: 'Les logs Spring Boot sont trop bavards pour le support.',
        fait: 'Un portail qui masque le bruit, cherche, garde l’historique des incidents, et sort un rapport PDF ou un export pour les développeurs.',
        pile: ['java', 'spring', 'thymeleaf', 'sqlserver'],
        autres: ['iText', 'Bootstrap', 'Maven'],
      },
    ],
  },

  competences: {
    titre: 'Chaque techno mène à ce que j’en ai fait.',
    intro: 'Pas de note sur cinq. Cliquez, vous arrivez au projet.',
    // Regroupement du PDF. `autres` : ce que le CV cite sans qu'un projet du site le montre.
    familles: [
      { nom: 'Serveur et scripts', technos: ['java', 'spring', 'hibernate', 'csharp', 'dotnet', 'rust', 'delphi', 'powershell', 'vbs'], autres: ['Entity Framework', 'API REST'] },
      { nom: 'Web, mobile, bureau', technos: ['angular', 'typescript', 'react', 'reactnative', 'vue', 'thymeleaf', 'leaflet', 'd3', 'tauri'], autres: ['HTML', 'CSS'] },
      { nom: 'Données', technos: ['sqlserver', 'postgresql'], autres: ['SSMS'] },
      { nom: 'Logiciels métier', technos: ['office', 'sharepoint', 'sage'], autres: ['ERP', 'Office 365', 'LUCCA', 'CHORUS'] },
      { nom: 'Tests et livraison', technos: ['docker', 'azure', 'gitlab', 'jenkins'], autres: ['Swagger', 'Postman', 'SOAP UI'] },
      { nom: 'Méthode', technos: [], autres: ['Recueil du besoin', 'Méthodes agiles', 'Jira', 'Confluence'] },
    ],
  },

  arrivee: {
    titre: 'Arrivée',
    carte: 'Votre carte de finisher',
    mesures: {
      temps: 'Temps passé',
      distance: 'Distance défilée',
      etapes: 'Étapes vues',
      dix: 'Votre 10 km',
      verdicts: 'D’accord avec Diwall',
    },
    garder: 'Enregistrer la carte (PNG)',
    confidentialite: 'Calculée dans votre navigateur. Rien n’est envoyé, rien n’est gardé.',
    appel: 'Racontez-moi comment travaillent vos équipes.',
    suite: 'Je vous dirai ce que j’en ferais.',
  },

  pied: {
    sources: [
      'Côtes, rivières, routes : © contributeurs OpenStreetMap, distribués par Overture Maps.',
      'Relief : Copernicus DEM, © DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, fourni dans le cadre de Copernicus par l’Union européenne et l’ESA.',
      'Police : Archivo, par Omnibus-Type. Signature au clavier : EMS Allure, par Sheldon B. Michaels, d’après Allura.',
    ],
    vie_privee: 'Ni cookie, ni traceur.',
  },

  partage: {
    titre: 'Valentin Bertho, développeur full stack',
    description:
      'Java / Spring Boot, C# / .NET, Angular, SQL. Plus de 10 ans d’expérience, et trois produits en ligne à essayer sur place.',
    url: 'https://valentinbertho.github.io/cv/',
  },
};
