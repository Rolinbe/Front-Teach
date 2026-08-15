// src/api/disponibilites.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class DisponibiliteApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "DisponibiliteApiError";
  }
}

export type DisponibiliteStatut = "LIBRE" | "OCCUPE";

export interface Disponibilite {
  id: string;
  mentorId: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  statut: DisponibiliteStatut;
  createdAt: string;
}

export interface CreateDisponibilitePayload {
  date: string;
  heureDebut: string;
  heureFin: string;
}

export interface ReserverDisponibilitePayload {
  motif?: string | null;
  formationId?: string | null;
}

export interface RdvReserve {
  id: string;
  mentorId: string;
  abonneId: string;
  dateRdv: string;
  dureeMinute: number;
  type: string;
  statut: string;
  motif: string | null;
  lienVisio: string | null;
}

interface ErrorResponse {
  error?: string;
  success?: boolean;
  data?: unknown;
}

export async function listDisponibilites(mentorId?: string): Promise<Disponibilite[]> {
  let response: Response;
  const url = mentorId
    ? `/disponibilites?mentorId=${encodeURIComponent(mentorId)}`
    : "/disponibilites";
  try {
    response = await apiFetch(url, { method: "GET" });
  } catch {
    throw new DisponibiliteApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new DisponibiliteApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new DisponibiliteApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des disponibilités."),
      response.status,
    );
  }

  return (data?.data ?? []) as Disponibilite[];
}

export async function createDisponibilite(
  payload: CreateDisponibilitePayload,
): Promise<Disponibilite> {
  let response: Response;
  try {
    response = await apiFetch("/disponibilites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new DisponibiliteApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new DisponibiliteApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new DisponibiliteApiError(
      tr(data?.error) || translate("Erreur lors de l'ajout de la disponibilité."),
      response.status,
    );
  }

  return data?.data as Disponibilite;
}

export async function deleteDisponibilite(id: string): Promise<void> {
  let response: Response;
  try {
    response = await apiFetch(`/disponibilites/${id}`, { method: "DELETE" });
  } catch {
    throw new DisponibiliteApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new DisponibiliteApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new DisponibiliteApiError(
      tr(data?.error) || translate("Erreur lors de la suppression de la disponibilité."),
      response.status,
    );
  }
}

export async function reserverDisponibilite(
  id: string,
  payload: ReserverDisponibilitePayload = {},
): Promise<RdvReserve> {
  let response: Response;
  try {
    response = await apiFetch(`/disponibilites/${id}/reserver`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new DisponibiliteApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new DisponibiliteApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new DisponibiliteApiError(
      tr(data?.error) || translate("Erreur lors de la réservation du créneau."),
      response.status,
    );
  }

  return data?.data as RdvReserve;
}
