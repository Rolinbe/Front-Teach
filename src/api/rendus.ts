// src/api/rendus.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class RenduApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "RenduApiError";
  }
}

export type RenduStatut = "SOUMIS" | "CORRIGE";

export interface Rendu {
  id: string;
  titre: string;
  description: string | null;
  lien: string | null;
  apprenantId: string;
  mentorId: string;
  consigneId: string | null;
  formationId: string | null;
  statut: RenduStatut;
  note: number | null;
  feedback: string | null;
  dateSoumission: string;
  dateCorrection: string | null;
  createdAt: string;
  apprenantNom: string | null;
  mentorNom: string | null;
  consigneTitre: string | null;
  formationTitre: string | null;
}

export interface SoumettreRenduPayload {
  titre: string;
  description?: string | null;
  lien?: string | null;
  consigneId?: string | null;
  formationId?: string | null;
}

interface ErrorResponse {
  error?: string;
  success?: boolean;
  data?: unknown;
}

export async function listRendus(): Promise<Rendu[]> {
  let response: Response;
  try {
    response = await apiFetch("/rendus", { method: "GET" });
  } catch {
    throw new RenduApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new RenduApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new RenduApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des rendus."),
      response.status,
    );
  }

  return (data?.data ?? []) as Rendu[];
}

export async function soumettreRendu(payload: SoumettreRenduPayload): Promise<Rendu> {
  let response: Response;
  try {
    response = await apiFetch("/rendus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new RenduApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new RenduApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new RenduApiError(
      tr(data?.error) || translate("Erreur lors de la soumission du rendu."),
      response.status,
    );
  }

  return data?.data as Rendu;
}

export async function corrigerRendu(
  id: string,
  payload: { note: number; feedback: string },
): Promise<Rendu> {
  let response: Response;
  try {
    response = await apiFetch(`/rendus/${id}/corriger`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new RenduApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new RenduApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new RenduApiError(
      tr(data?.error) || translate("Erreur lors de la correction du rendu."),
      response.status,
    );
  }

  return data?.data as Rendu;
}
