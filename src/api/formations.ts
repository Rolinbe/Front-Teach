// src/api/formations.ts

import { apiFetch } from "./fetch-client";
import { translate, tr, mg } from "@/lib/i18n";

export class FormationError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "FormationError";
  }
}

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export type Statut =
  | "BROUILLON"
  | "EN_REVUE"
  | "PUBLIE"
  | "ARCHIVE"
  | "EN_MAINTENANCE"
  | "RECTIFIE";

export type Volet = "BUSINESS" | "FREELANCE";
export type Niveau = "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";

export interface Formation {
  id: string;
  titre: string;
  titreMg?: string | null;
  description: string;
  descriptionMg?: string | null;
  objectifs: string[];
  volet: Volet;
  niveau: Niveau;
  statut: Statut;
  dureeEstimee: number;
  imageUrl: string | null;
  previewUrl: string | null;
  totalInscrits: number;
  noteMoyenne: number | null;
  nombreModules: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedFormations {
  data: Formation[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FormationListParams {
  page: number;
  limit: number;
  search?: string;
  volet?: string;
  niveau?: string;
  statut?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface CreateFormationPayload {
  titre: string;
  titreMg?: string;
  description: string;
  descriptionMg?: string;
  objectifs: string[];
  volet: Volet;
  niveau: Niveau;
  dureeEstimee?: number;
}

export type UpdateFormationPayload = Partial<CreateFormationPayload>;

// ─────────────────────────────────────────────
// HELPER INTERNE (même comportement try/catch que login/logout,
// mutualisé ici car on a 9 endpoints à exposer)
// ─────────────────────────────────────────────

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...options,
    });
  } catch {
    throw new FormationError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown = null;
  try {
    // Certaines routes (ex. POST sans contenu) peuvent ne rien renvoyer
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new FormationError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string; message?: string } | null;
    throw new FormationError(
      tr(errorPayload?.error) || tr(errorPayload?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }

  return mg(data) as T;
}

// ─────────────────────────────────────────────
// LECTURE
// ─────────────────────────────────────────────

export async function listFormations(params: FormationListParams): Promise<PaginatedFormations> {
  const query = new URLSearchParams();
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.volet && params.volet !== "ALL") query.set("volet", params.volet);
  if (params.niveau && params.niveau !== "ALL") query.set("niveau", params.niveau);
  if (params.statut && params.statut !== "ALL") query.set("statut", params.statut);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  return request<PaginatedFormations>(`/formations?${query.toString()}`);
}

export async function listMyFormations(params?: {
  page?: number;
  limit?: number;
}): Promise<PaginatedFormations> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();

  return request<PaginatedFormations>(`/formations/my${qs ? `?${qs}` : ""}`);
}

// ─────────────────────────────────────────────
// CRÉATION
// ─────────────────────────────────────────────

export async function createFormation(payload: CreateFormationPayload): Promise<Formation> {
  return request<Formation>("/formations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateFormation(id: string, payload: UpdateFormationPayload): Promise<Formation> {
  return request<Formation>(`/formations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// ─────────────────────────────────────────────
// WORKFLOW
// ─────────────────────────────────────────────

export async function submitFormation(id: string): Promise<Formation> {
  return request<Formation>(`/formations/${id}/submit`, { method: "POST" });
}

export async function publishFormation(id: string): Promise<Formation> {
  return request<Formation>(`/formations/${id}/publish`, { method: "POST" });
}

export async function requestRectification(id: string): Promise<Formation> {
  return request<Formation>(`/formations/${id}/rectification`, { method: "POST" });
}

export async function rejectFormation(id: string): Promise<Formation> {
  return request<Formation>(`/formations/${id}/reject`, { method: "POST" });
}

export async function setMaintenance(id: string): Promise<Formation> {
  return request<Formation>(`/formations/${id}/maintenance`, { method: "POST" });
}

export async function archiveFormation(id: string): Promise<Formation> {
  return request<Formation>(`/formations/${id}/archive`, { method: "POST" });
}

export async function restoreFormation(id: string): Promise<Formation> {
  return request<Formation>(`/formations/${id}/restore`, { method: "POST" });
}
