// src/api/coach.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class CoachApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "CoachApiError";
  }
}

export interface CoachApprenant {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  volet: string | null;
  photoUrl: string | null;
  statut: string;
  niveauGlobal: number;
  noteMoyenne: number | null;
  derniereConnexion: string | null;
  dateDerniereActivite: string | null;
  nbFormations: number;
  progressionMoyenne: number;
  nbConsignes: number;
  nbFeedbacks: number;
}

export interface ApprenantProgression {
  progressionId: string;
  formationId: string;
  formationTitre: string;
  pourcentage: number;
  niveau: string;
  validationMentor: boolean;
  dateDerniereActivite: string | null;
  tempsTotalPasse: number;
}

export interface ApprenantConsigne {
  id: string;
  titre: string;
  description: string | null;
  date: string;
  type: string;
}

export interface ApprenantFeedback {
  id: string;
  contenu: string;
  formationId: string | null;
  formationTitre: string | null;
  createdAt: string;
}

export interface ApprenantQuiz {
  id: string;
  quizId: string;
  quizTitre: string;
  formationId: string | null;
  formationTitre: string | null;
  score: number;
  maxScore: number;
  pourcentage: number;
  reussi: boolean;
  nbTentative: number;
  date: string;
}

export interface CoachApprenantDetail {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  volet: string | null;
  photoUrl: string | null;
  bio: string | null;
  statut: string;
  niveauGlobal: number;
  noteMoyenne: number | null;
  derniereConnexion: string | null;
  progressions: ApprenantProgression[];
  consignes: ApprenantConsigne[];
  feedbacks: ApprenantFeedback[];
  quizs: ApprenantQuiz[];
}

export interface CoachFeedback {
  id: string;
  coachId: string;
  coachNom: string;
  apprenantId: string;
  apprenantNom: string;
  formationId: string | null;
  formationTitre: string | null;
  contenu: string;
  createdAt: string;
}

export interface SendFeedbackPayload {
  apprenantId: string;
  formationId?: string | null;
  contenu: string;
}

interface ErrorResponse {
  error?: string;
  success?: boolean;
  data?: unknown;
}

export async function listApprenants(): Promise<CoachApprenant[]> {
  let response: Response;
  try {
    response = await apiFetch("/coach/apprenants", { method: "GET", credentials: "include" });
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des apprenants."),
      response.status,
    );
  }

  return (data?.data ?? []) as CoachApprenant[];
}

export async function searchApprenants(q: string): Promise<CoachApprenant[]> {
  let response: Response;
  try {
    response = await apiFetch(
      `/coach/apprenants/recherche?q=${encodeURIComponent(q)}`,
      { method: "GET", credentials: "include" },
    );
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(
      tr(data?.error) || translate("Erreur lors de la recherche d'apprenants."),
      response.status,
    );
  }

  return (data?.data ?? []) as CoachApprenant[];
}

export async function getApprenantDetail(apprenantId: string): Promise<CoachApprenantDetail> {
  let response: Response;
  try {
    response = await apiFetch(`/coach/apprenants/${apprenantId}`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(
      tr(data?.error) || translate("Erreur lors de la récupération de l'apprenant."),
      response.status,
    );
  }

  return data?.data as CoachApprenantDetail;
}

export async function listFeedbacks(): Promise<CoachFeedback[]> {
  let response: Response;
  try {
    response = await apiFetch("/coach/feedbacks", { method: "GET", credentials: "include" });
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des retours."),
      response.status,
    );
  }

  return (data?.data ?? []) as CoachFeedback[];
}

export async function listMyFeedbacks(): Promise<CoachFeedback[]> {
  let response: Response;
  try {
    response = await apiFetch("/coach/feedbacks/moi", { method: "GET", credentials: "include" });
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(
      tr(data?.error) || translate("Erreur lors de la récupération de vos retours."),
      response.status,
    );
  }

  return (data?.data ?? []) as CoachFeedback[];
}

export async function sendFeedback(payload: SendFeedbackPayload): Promise<CoachFeedback> {
  let response: Response;
  try {
    response = await apiFetch("/coach/feedbacks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(tr(data?.error) || translate("Erreur lors de l'envoi du feedback."), response.status);
  }

  return data?.data as CoachFeedback;
}

export interface ValidateProgressionPayload {
  valide: boolean;
  niveau?: string;
}

export async function validateProgression(
  progressionId: string,
  payload: ValidateProgressionPayload,
): Promise<ApprenantProgression> {
  let response: Response;
  try {
    response = await apiFetch(`/coach/progressions/${progressionId}/validation`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(
      tr(data?.error) || translate("Erreur lors de la validation de la progression."),
      response.status,
    );
  }

  return data?.data as ApprenantProgression;
}

export interface CoachProchainRdv {
  id: string;
  dateRdv: string;
  dureeMinute: number;
  statut: string;
  abonneNom: string;
  mentorNom: string;
}

export interface CoachStatsData {
  totalApprenants: number;
  progressionMoyenne: number;
  tauxReussiteQuiz: number;
  validationsEnAttente: number;
  consignesEnvoyees: number;
  feedbacksEnvoyes: number;
  prochainsRdvs: CoachProchainRdv[];
}

export async function getCoachStats(): Promise<CoachStatsData> {
  let response: Response;
  try {
    response = await apiFetch("/coach/stats", { method: "GET" });
  } catch {
    throw new CoachApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoachApiError(
      tr(data?.error) || translate("Erreur lors du chargement des statistiques."),
      response.status,
    );
  }

  return data?.data as CoachStatsData;
}
