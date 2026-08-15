// src/api/annonces.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class AnnonceApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "AnnonceApiError";
  }
}

export type AnnonceType = "ANNONCE" | "RESSOURCE";

export interface Annonce {
  id: string;
  mentorId: string;
  mentorNom: string;
  formationId: string | null;
  formationTitre: string | null;
  titre: string;
  contenu: string;
  type: AnnonceType;
  lien: string | null;
  createdAt: string;
}

export interface CreateAnnoncePayload {
  titre: string;
  contenu: string;
  type: AnnonceType;
  formationId?: string | null;
  lien?: string | null;
}

interface ErrorResponse {
  error?: string;
  success?: boolean;
  data?: unknown;
}

export async function listAnnonces(): Promise<Annonce[]> {
  let response: Response;
  try {
    response = await apiFetch("/annonces", { method: "GET" });
  } catch {
    throw new AnnonceApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new AnnonceApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new AnnonceApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des annonces."),
      response.status,
    );
  }

  return (data?.data ?? []) as Annonce[];
}

export async function createAnnonce(payload: CreateAnnoncePayload): Promise<Annonce> {
  let response: Response;
  try {
    response = await apiFetch("/annonces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new AnnonceApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new AnnonceApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new AnnonceApiError(
      tr(data?.error) || translate("Erreur lors de la publication de l'annonce."),
      response.status,
    );
  }

  return data?.data as Annonce;
}

export async function deleteAnnonce(id: string): Promise<void> {
  let response: Response;
  try {
    response = await apiFetch(`/annonces/${id}`, { method: "DELETE" });
  } catch {
    throw new AnnonceApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new AnnonceApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new AnnonceApiError(
      tr(data?.error) || translate("Erreur lors de la suppression de l'annonce."),
      response.status,
    );
  }
}
