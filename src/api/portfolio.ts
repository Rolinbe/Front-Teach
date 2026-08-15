// src/api/portfolio.ts

import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class PortfolioApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "PortfolioApiError";
  }
}

export interface PortfolioAuteur {
  id: string;
  prenom: string;
  nom: string;
  pseudo?: string | null;
}

export interface PortfolioProject {
  id: string;
  userId: string;
  titre: string;
  description?: string | null;
  url?: string | null;
  imageUrl?: string | null;
  tags: string[];
  estPublic: boolean;
  auteur?: PortfolioAuteur;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedProjects {
  projects: PortfolioProject[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateProjectPayload {
  titre: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  tags?: string[];
  estPublic?: boolean;
}

export type UpdateProjectPayload = Partial<CreateProjectPayload>;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...options,
    });
  } catch {
    throw new PortfolioApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new PortfolioApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new PortfolioApiError(
      tr(data?.error) || tr(data?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }

  return data as T;
}

export async function listMyProjects(): Promise<PortfolioProject[]> {
  const res = await request<{ success: boolean; data: { projects: PortfolioProject[] } }>(
    "/portfolio",
  );
  return res.data?.projects ?? [];
}

export async function listPublicProjects(page = 1, limit = 12): Promise<PaginatedProjects> {
  const res = await request<{ success: boolean; data: PaginatedProjects }>(
    `/portfolio/public?page=${page}&limit=${limit}`,
  );
  return res.data;
}

export async function createProject(payload: CreateProjectPayload): Promise<PortfolioProject> {
  const res = await request<{ success: boolean; data: PortfolioProject }>("/portfolio", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateProject(
  projectId: string,
  payload: UpdateProjectPayload,
): Promise<PortfolioProject> {
  const res = await request<{ success: boolean; data: PortfolioProject }>(
    `/portfolio/${projectId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function deleteProject(projectId: string): Promise<{ id: string; deleted: boolean }> {
  const res = await request<{ success: boolean; data: { id: string; deleted: boolean } }>(
    `/portfolio/${projectId}`,
    { method: "DELETE" },
  );
  return res.data;
}
