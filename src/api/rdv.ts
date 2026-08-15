// src/api/rdv.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class RdvApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "RdvApiError";
  }
}

export type RdvStatut = "EN_ATTENTE" | "CONFIRME" | "ANNULE" | "TERMINE" | "EXPIRE";
export type RdvType = "COACHING" | "MENTORAT" | "SOUTIEN";

export interface Rdv {
  id: string;
  mentorId: string;
  abonneId: string;
  mentorNom: string | null;
  abonneNom: string | null;
  formationId: string | null;
  dateRdv: string;
  dureeMinute: number;
  type: RdvType;
  statut: RdvStatut;
  lienVisio: string | null;
  motif: string | null;
  createdAt: string;
}

export interface CreateRdvPayload {
  mentorId?: string;
  abonneId?: string;
  formationId?: string | null;
  dateRdv: string;
  dureeMinute?: number;
  type?: RdvType;
  motif?: string | null;
}

interface ErrorResponse {
  error?: string;
  success?: boolean;
  data?: unknown;
}

export async function listRdvs(): Promise<Rdv[]> {
  let response: Response;
  try {
    response = await apiFetch("/rdv", { method: "GET" });
  } catch {
    throw new RdvApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new RdvApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new RdvApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des rendez-vous."),
      response.status,
    );
  }

  return (data?.data ?? []) as Rdv[];
}

export async function createRdv(payload: CreateRdvPayload): Promise<Rdv> {
  let response: Response;
  try {
    response = await apiFetch("/rdv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new RdvApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new RdvApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new RdvApiError(
      tr(data?.error) || translate("Erreur lors de la création du rendez-vous."),
      response.status,
    );
  }

  return data?.data as Rdv;
}

export async function updateRdvStatut(id: string, statut: RdvStatut): Promise<Rdv> {
  let response: Response;
  try {
    response = await apiFetch(`/rdv/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statut }),
    });
  } catch {
    throw new RdvApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new RdvApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new RdvApiError(
      tr(data?.error) || translate("Erreur lors de la mise à jour du rendez-vous."),
      response.status,
    );
  }

  return data?.data as Rdv;
}

export async function genererLienVisio(id: string): Promise<Rdv> {
  let response: Response;
  try {
    response = await apiFetch(`/rdv/${id}/visio`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    throw new RdvApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new RdvApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new RdvApiError(
      tr(data?.error) || translate("Erreur lors de la génération du lien de visioconférence."),
      response.status,
    );
  }

  return data?.data as Rdv;
}
