// src/api/consignes.ts
import { apiFetch } from "./fetch-client";
import { translate, tr, mg } from "@/lib/i18n";

export class ConsignesApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "ConsignesApiError";
  }
}

export type ConsigneType = "CONSIGNE" | "SESSION" | "RDV";

export interface Consigne {
  id: string;
  titre: string;
  titreMg?: string | null;
  description: string | null;
  descriptionMg?: string | null;
  date: string;
  type: ConsigneType;
  mentorId: string;
  apprenantId: string | null;
  formationId: string | null;
  mentorNom: string | null;
  apprenantNom: string | null;
  formationTitre: string | null;
  createdAt: string;
}

interface ConsignesResponse {
  success: boolean;
  data: Consigne[];
}

export async function listConsignes(): Promise<Consigne[]> {
  let response: Response;
  try {
    response = await apiFetch("/consignes", { method: "GET", credentials: "include" });
  } catch {
    throw new ConsignesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ConsignesResponse | any;
  try {
    data = await response.json();
  } catch {
    throw new ConsignesApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new ConsignesApiError(
      tr(data?.error) || translate("Erreur lors de la récupération du calendrier."),
      response.status,
    );
  }

  return mg(data?.data ?? data ?? []) as Consigne[];
}

export interface CreateConsignePayload {
  titre: string;
  titreMg?: string;
  description?: string | null;
  descriptionMg?: string;
  date: string;
  type?: ConsigneType;
  apprenantId?: string | null;
  formationId?: string | null;
}

export async function createConsigne(payload: CreateConsignePayload): Promise<Consigne> {
  let response: Response;
  try {
    response = await apiFetch("/consignes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ConsignesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new ConsignesApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new ConsignesApiError(
      tr(data?.error) || translate("Erreur lors de la publication de la consigne."),
      response.status,
    );
  }

  return mg(data?.data ?? data) as Consigne;
}

export async function deleteConsigne(id: string): Promise<void> {
  let response: Response;
  try {
    response = await apiFetch(`/consignes/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
  } catch {
    throw new ConsignesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  if (!response.ok) {
    let data: any;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    throw new ConsignesApiError(
      tr(data?.error) || translate("Erreur lors de la suppression de la consigne."),
      response.status,
    );
  }
}
