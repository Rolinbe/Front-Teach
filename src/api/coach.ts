// src/api/coach.ts
import { apiFetch } from "./fetch-client";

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
    throw new CoachApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    throw new CoachApiError(
      data?.error || "Erreur lors de la récupération des apprenants.",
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
    throw new CoachApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    throw new CoachApiError(
      data?.error || "Erreur lors de la récupération de l'apprenant.",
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
    throw new CoachApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    throw new CoachApiError(
      data?.error || "Erreur lors de la récupération des retours.",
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
    throw new CoachApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new CoachApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    throw new CoachApiError(data?.error || "Erreur lors de l'envoi du feedback.", response.status);
  }

  return data?.data as CoachFeedback;
}
