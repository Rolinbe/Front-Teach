// Données simulées pour la plateforme Teach
export type Role = "apprenant" | "mentor" | "formateur" | "admin";
export type BackendRole = "ABONNE" | "PREMIUM" | "VIP" | "MENTOR" | "FORMATEUR" | "ADMIN";
export type Volet = "Business" | "Freelance";

export interface User {
  id: string;
  nom: string;
  email: string;
  role: Role;
  volet?: Volet;
  avatar?: string;
  statut: "actif" | "inactif";
  inscritLe: string;
}

export interface Lesson {
  id: string;
  titre: string;
  type: "video" | "pdf";
  duree: number; // minutes
  complete?: boolean;
}

export interface Module {
  id: string;
  titre: string;
  description: string;
  lecons: Lesson[];
}

export interface Formation {
  id: string;
  titre: string;
  volet: Volet;
  niveau: "Débutant" | "Intermédiaire" | "Avancé";
  description: string;
  duree: string;
  modules: Module[];
  nouveau?: boolean;
  mentor: string;
}

export interface Paiement {
  id: string;
  apprenantId: string;
  apprenantNom: string;
  formationTitre: string;
  montant: number;
  mode: "1x" | "2x";
  statut: "payé" | "en attente" | "échoué";
  reduction: number;
  date: string;
}

export interface Notification {
  id: string;
  titre: string;
  message: string;
  date: string;
  lu: boolean;
  type: "info" | "cours" | "mentor" | "rappel";
}

export interface EventCalendrier {
  id: string;
  titre: string;
  date: string;
  type: "cours" | "consigne" | "rdv";
  mentor?: string;
}

export interface Feedback {
  id: string;
  apprenantId: string;
  mentorNom: string;
  message: string;
  date: string;
  type: "feedback" | "validation";
}

export const users: User[] = [
  { id: "u1", nom: "Aïcha Diallo", email: "aicha@example.com", role: "apprenant", volet: "Freelance", statut: "actif", inscritLe: "2025-09-12" },
  { id: "u2", nom: "Moussa Traoré", email: "moussa@example.com", role: "apprenant", volet: "Business", statut: "actif", inscritLe: "2025-10-03" },
  { id: "u3", nom: "Fatou Ndiaye", email: "fatou@example.com", role: "apprenant", volet: "Freelance", statut: "actif", inscritLe: "2025-11-18" },
  { id: "u4", nom: "Kwame Mensah", email: "kwame@example.com", role: "apprenant", volet: "Business", statut: "inactif", inscritLe: "2025-08-22" },
  { id: "u5", nom: "Léa Bamba", email: "lea@example.com", role: "apprenant", volet: "Freelance", statut: "actif", inscritLe: "2026-01-05" },
  { id: "u6", nom: "Yacouba Koné", email: "yacouba@example.com", role: "apprenant", volet: "Business", statut: "actif", inscritLe: "2026-02-14" },
  { id: "m1", nom: "Sékou Camara", email: "sekou@teach.com", role: "mentor", statut: "actif", inscritLe: "2025-06-01" },
  { id: "m2", nom: "Mariam Ouattara", email: "mariam@teach.com", role: "mentor", statut: "actif", inscritLe: "2025-07-10" },
  { id: "a1", nom: "Admin Teach", email: "admin@teach.com", role: "admin", statut: "actif", inscritLe: "2025-01-01" },
];

const makeLessons = (prefix: string, n: number): Lesson[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-l${i + 1}`,
    titre: `Leçon ${i + 1}`,
    type: i % 3 === 0 ? "pdf" : "video",
    duree: 8 + ((i * 5) % 25),
    complete: i < Math.floor(n / 2),
  }));

export const formations: Formation[] = [
  {
    id: "f1",
    titre: "Lancer son activité de freelance",
    volet: "Freelance",
    niveau: "Débutant",
    description: "Pose les bases pour démarrer en freelance : positionnement, offre, premiers clients.",
    duree: "6 semaines",
    mentor: "Sékou Camara",
    nouveau: true,
    modules: [
      { id: "f1-m1", titre: "Définir son positionnement", description: "Clarifier ton expertise et ta cible.", lecons: makeLessons("f1m1", 4) },
      { id: "f1-m2", titre: "Construire son offre", description: "Packager et tarifer ses services.", lecons: makeLessons("f1m2", 5) },
      { id: "f1-m3", titre: "Trouver ses premiers clients", description: "Prospection et plateformes.", lecons: makeLessons("f1m3", 6) },
    ],
  },
  {
    id: "f2",
    titre: "Marketing digital pour entrepreneurs",
    volet: "Business",
    niveau: "Intermédiaire",
    description: "Acquérir et fidéliser une clientèle grâce aux canaux digitaux.",
    duree: "8 semaines",
    mentor: "Mariam Ouattara",
    modules: [
      { id: "f2-m1", titre: "Stratégie de contenu", description: "Construire un plan éditorial.", lecons: makeLessons("f2m1", 5) },
      { id: "f2-m2", titre: "Publicité en ligne", description: "Meta Ads, Google Ads.", lecons: makeLessons("f2m2", 6) },
    ],
  },
  {
    id: "f3",
    titre: "Création d'entreprise pas à pas",
    volet: "Business",
    niveau: "Débutant",
    description: "De l'idée à la structuration légale et financière.",
    duree: "5 semaines",
    mentor: "Sékou Camara",
    modules: [
      { id: "f3-m1", titre: "Valider son idée", description: "Étude de marché simple.", lecons: makeLessons("f3m1", 4) },
      { id: "f3-m2", titre: "Modèle économique", description: "Business model canvas.", lecons: makeLessons("f3m2", 4) },
      { id: "f3-m3", titre: "Démarches légales", description: "Structurer son activité.", lecons: makeLessons("f3m3", 3) },
    ],
  },
  {
    id: "f4",
    titre: "Design UI avec Figma",
    volet: "Freelance",
    niveau: "Intermédiaire",
    description: "Maîtrise les bases du design d'interface pour vendre des prestations.",
    duree: "7 semaines",
    mentor: "Mariam Ouattara",
    nouveau: true,
    modules: [
      { id: "f4-m1", titre: "Fondamentaux Figma", description: "Interface et outils.", lecons: makeLessons("f4m1", 5) },
      { id: "f4-m2", titre: "Systèmes de design", description: "Composants et tokens.", lecons: makeLessons("f4m2", 5) },
    ],
  },
  {
    id: "f5",
    titre: "Rédaction web freelance",
    volet: "Freelance",
    niveau: "Débutant",
    description: "Écrire pour le web et trouver des missions rémunérées.",
    duree: "4 semaines",
    mentor: "Sékou Camara",
    modules: [
      { id: "f5-m1", titre: "Écrire pour le web", description: "Structure et SEO de base.", lecons: makeLessons("f5m1", 4) },
      { id: "f5-m2", titre: "Trouver des missions", description: "Plateformes et démarchage.", lecons: makeLessons("f5m2", 4) },
    ],
  },
  {
    id: "f6",
    titre: "Gestion financière de la TPE",
    volet: "Business",
    niveau: "Avancé",
    description: "Piloter ta trésorerie, marges et investissements.",
    duree: "6 semaines",
    mentor: "Mariam Ouattara",
    modules: [
      { id: "f6-m1", titre: "Lire ses chiffres", description: "Compte de résultat simplifié.", lecons: makeLessons("f6m1", 4) },
      { id: "f6-m2", titre: "Trésorerie", description: "Plan de trésorerie.", lecons: makeLessons("f6m2", 5) },
    ],
  },
];

export const paiements: Paiement[] = [
  { id: "p1", apprenantId: "u1", apprenantNom: "Aïcha Diallo", formationTitre: "Accès illimité — Annuel", montant: 89000, mode: "1x", statut: "payé", reduction: 10, date: "2025-09-12" },
  { id: "p2", apprenantId: "u2", apprenantNom: "Moussa Traoré", formationTitre: "Accès illimité — Annuel", montant: 89000, mode: "2x", statut: "payé", reduction: 0, date: "2025-10-03" },
  { id: "p3", apprenantId: "u3", apprenantNom: "Fatou Ndiaye", formationTitre: "Accès illimité — Annuel", montant: 89000, mode: "2x", statut: "en attente", reduction: 15, date: "2025-11-18" },
  { id: "p4", apprenantId: "u4", apprenantNom: "Kwame Mensah", formationTitre: "Accès illimité — Annuel", montant: 89000, mode: "1x", statut: "échoué", reduction: 0, date: "2025-08-22" },
  { id: "p5", apprenantId: "u5", apprenantNom: "Léa Bamba", formationTitre: "Accès illimité — Annuel", montant: 89000, mode: "1x", statut: "payé", reduction: 20, date: "2026-01-05" },
  { id: "p6", apprenantId: "u6", apprenantNom: "Yacouba Koné", formationTitre: "Accès illimité — Annuel", montant: 89000, mode: "2x", statut: "payé", reduction: 0, date: "2026-02-14" },
  { id: "p7", apprenantId: "u1", apprenantNom: "Aïcha Diallo", formationTitre: "Renouvellement", montant: 79000, mode: "1x", statut: "en attente", reduction: 10, date: "2026-06-01" },
];

export const notifications: Notification[] = [
  { id: "n1", titre: "Nouveau cours disponible", message: "« Design UI avec Figma » vient d'être ajouté.", date: "2026-06-23", lu: false, type: "cours" },
  { id: "n2", titre: "Message de ton mentor", message: "Sékou a laissé un feedback sur ton exercice.", date: "2026-06-22", lu: false, type: "mentor" },
  { id: "n3", titre: "Rappel", message: "Session de coaching demain à 16h.", date: "2026-06-21", lu: true, type: "rappel" },
  { id: "n4", titre: "Progression", message: "Tu as terminé 60% du module « Construire son offre ».", date: "2026-06-19", lu: true, type: "info" },
];

export const calendrier: EventCalendrier[] = [
  { id: "e1", titre: "Coaching collectif Freelance", date: "2026-06-26T16:00:00", type: "cours", mentor: "Sékou Camara" },
  { id: "e2", titre: "Consigne : rendre l'exercice positionnement", date: "2026-06-28T23:59:00", type: "consigne", mentor: "Sékou Camara" },
  { id: "e3", titre: "RDV individuel", date: "2026-06-30T10:00:00", type: "rdv", mentor: "Mariam Ouattara" },
  { id: "e4", titre: "Atelier Business model", date: "2026-07-02T18:00:00", type: "cours", mentor: "Mariam Ouattara" },
];

export const feedbacks: Feedback[] = [
  { id: "fb1", apprenantId: "u1", mentorNom: "Sékou Camara", message: "Beau travail sur ton offre. Travaille la tarification.", date: "2026-06-22", type: "feedback" },
  { id: "fb2", apprenantId: "u1", mentorNom: "Sékou Camara", message: "Module 1 validé.", date: "2026-06-15", type: "validation" },
  { id: "fb3", apprenantId: "u2", mentorNom: "Mariam Ouattara", message: "Pense à clarifier ta cible client.", date: "2026-06-20", type: "feedback" },
];

// Progression par apprenant
export const progression: Record<string, { formationId: string; pourcentage: number }[]> = {
  u1: [
    { formationId: "f1", pourcentage: 65 },
    { formationId: "f5", pourcentage: 30 },
  ],
  u2: [
    { formationId: "f2", pourcentage: 45 },
    { formationId: "f3", pourcentage: 80 },
  ],
  u3: [{ formationId: "f4", pourcentage: 20 }],
  u5: [{ formationId: "f1", pourcentage: 10 }],
  u6: [{ formationId: "f6", pourcentage: 55 }],
};

export const courbeProgression = [
  { semaine: "S1", progression: 5 },
  { semaine: "S2", progression: 12 },
  { semaine: "S3", progression: 22 },
  { semaine: "S4", progression: 30 },
  { semaine: "S5", progression: 45 },
  { semaine: "S6", progression: 58 },
  { semaine: "S7", progression: 65 },
];

export const inscriptionsMensuelles = [
  { mois: "Janv", inscriptions: 12, revenus: 980000 },
  { mois: "Févr", inscriptions: 18, revenus: 1420000 },
  { mois: "Mars", inscriptions: 25, revenus: 2050000 },
  { mois: "Avr", inscriptions: 22, revenus: 1780000 },
  { mois: "Mai", inscriptions: 31, revenus: 2510000 },
  { mois: "Juin", inscriptions: 28, revenus: 2300000 },
];

export const competences = [
  { nom: "Positionnement", validee: true },
  { nom: "Construction d'offre", validee: true },
  { nom: "Prospection", validee: false },
  { nom: "Négociation", validee: false },
  { nom: "Gestion client", validee: false },
];
