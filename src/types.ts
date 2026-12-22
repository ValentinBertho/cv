/** Forme du contenu du site. Le contenu lui-même est dans `contenu.ts`. */

/** Technologies citées. L'ordre de cette liste est celui de l'index du site. */
export const TECHNOS = {
  java: 'Java',
  spring: 'Spring Boot',
  hibernate: 'Hibernate',
  csharp: 'C#',
  dotnet: '.NET',
  angular: 'Angular',
  typescript: 'TypeScript',
  react: 'React',
  reactnative: 'React Native',
  vue: 'Vue',
  rust: 'Rust',
  sqlserver: 'SQL Server',
  postgresql: 'PostgreSQL',
  thymeleaf: 'Thymeleaf',
  leaflet: 'Leaflet',
  d3: 'D3.js',
  office: 'Office.js',
  tauri: 'Tauri',
  azure: 'Azure',
  docker: 'Docker',
  gitlab: 'Git, GitLab',
  jenkins: 'Jenkins',
  sharepoint: 'SharePoint',
  sage: 'Sage 100, Sage 1000',
  powershell: 'PowerShell',
  delphi: 'Delphi',
  vbs: 'VBScript',
} as const;

export type Techno = keyof typeof TECHNOS;

/** Date « aaaa-mm », ou `null` pour « en cours ». */
export type Mois = `${number}-${number}`;

/** Communes placées sur la carte (coordonnées dans `carte/trace.json`). */
export type Lieu = 'ploemeur' | 'vannes' | 'chapelle' | 'nantes';

export interface Lien {
  texte: string;
  url: string;
}

export interface Mission {
  client: string;
  periode: string;
  texte: string;
  pile: Techno[];
  /** Outils sans entrée dans l'index, écrits tels quels dans le PDF. */
  autres?: string[];
}

export interface Passage {
  type: 'emploi' | 'formation';
  titre: string;
  organisation: string;
  /** Description de l'organisation, dans le PDF seulement. */
  debut: Mois;
  fin: Mois | null;
  texte: string;
  pourQui?: string;
  pile: Techno[];
  autres?: string[];
  missions?: Mission[];
}

export interface Etape {
  id: string;
  lieu: Lieu;
  commune: string;
  passages: Passage[];
}

export interface Chiffre {
  valeur: string;
  libelle: string;
  /** Où le vérifier. Affiché au survol et lu par les lecteurs d'écran. */
  preuve: string;
}

export interface Produit {
  id: string;
  nom: string;
  quoi: string;
  etat: string;
  resume: string;
  /** Ce que le visiteur fait dans la démo. */
  consigne: string;
  points: string[];
  chiffres: Chiffre[];
  pile: Techno[];
  autres?: string[];
  liens: Lien[];
  /** Capture prise dans le dépôt du produit, données de démonstration. */
  capture: { fichier: string; alt: string; largeur: number; hauteur: number; legende: string };
}

/** Un message du diagramme : le trait va d'un système à l'autre. */
export type Systeme = 'outlook' | 'erp' | 'mobile' | 'compta' | 'support';

export interface Outil {
  id: string;
  nom: string;
  de: Systeme;
  vers: Systeme;
  probleme: string;
  fait: string;
  pile: Techno[];
  autres?: string[];
}

export interface LigneDevis {
  libelle: string;
  type: 'Pièce' | 'Main-d’œuvre';
  ht: number;
}

export interface Changement {
  id: string;
  nom: string;
  etat: 'Nouveau' | 'Modifié';
  genre: string;
  details: string[];
  verdict: Verdict;
  raison: string;
  /** Ce que j'ajoute, quand la règle mérite une explication. */
  pourquoi: string;
}

export type Verdict = 'ok' | 'verifier' | 'retirer';

export interface Contenu {
  identite: {
    prenom: string;
    nom: string;
    metier: string;
    ville: string;
    experience: string;
    technos: string[];
    phrase: string;
    /** « CDI », « freelance »… Laisser `null` : rien n'est affiché. */
    recherche: string | null;
    disponibilite: string | null;
    courriel: string;
    linkedin: string;
    langues: string[];
    loisirs: string[];
  };
  depart: { invitation: string; liens: Lien[] };
  parcours: { titre: string; intro: string; etapes: Etape[] };
  projets: { titre: string[]; intro: string; sansScript: string };
  dari: Produit & {
    question: string;
    seance: { nom: string; legende: string };
    equivalences: string;
    preuve: string;
    /** Textes affichés par la démo. */
    textes: { refus: string; echauffement: string; repetition: string; retour: string; endurance: string; seuil: string };
  };
  atelier: Produit & {
    client: string;
    velo: string;
    mecanicien: string;
    note: string;
    devis: LigneDevis[];
    dejaPrevu: LigneDevis[];
    fictif: string;
    /** Textes affichés par la démo. « {date} » et « {nom} » sont remplacés. */
    textes: {
      accord: string;
      clavier: string;
      effacer: string;
      refus: string;
      signer: string;
      signe: string;
      facturer: string;
      recommencer: string;
      ordre: string;
      facture: string;
      documents: { devis: string; ordre: string; facture: string };
      etats: { aSigner: string; signe: string; aVenir: string; enCours: string; termine: string; emise: string };
    };
  };
  diwall: Produit & {
    question: string;
    changements: Changement[];
    verdicts: Record<Verdict, string>;
    fictif: string;
    /** Textes affichés par la démo. « {n} » et « {total} » sont remplacés. */
    textes: { vous: string; diwall: string; lire: string; pareil: string; autre: string; bilan: string; parfait: string };
  };
  entreprise: {
    titre: string;
    intro: string;
    systemes: Record<Systeme, string>;
    outils: Outil[];
  };
  competences: {
    titre: string;
    intro: string;
    /** Regroupement des technologies dans le PDF. */
    familles: { nom: string; technos: Techno[]; autres: string[] }[];
  };
  arrivee: {
    titre: string;
    carte: string;
    mesures: { temps: string; distance: string; etapes: string; dix: string; verdicts: string };
    garder: string;
    confidentialite: string;
    appel: string;
    suite: string;
  };
  pied: { sources: string[]; vie_privee: string };
  partage: { titre: string; description: string; url: string };
}
