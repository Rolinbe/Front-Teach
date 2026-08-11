// src/api/modules.ts

import { apiFetch } from "./fetch-client";

export class ModuleError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "ModuleError";
  }
}

export interface ModuleDTO {
  id: string;
  formationId: string;
  titre: string;
  description: string | null;
  ordre: number;
  duree: number;
  image: string;
  prerequisIds: string[];
  estGratuit: boolean;
  validationHumaine: boolean;
  createdAt: string;
}

export interface CreateModulePayload {
  formationId: string;
  titre: string;
  description?: string | null;
  ordre: number;
  duree: number;
  image: string;
  prerequisIds?: string[];
  estGratuit?: boolean;
  validationHumaine?: boolean;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...options,
    });
  } catch {
    throw new ModuleError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: any = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ModuleError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    throw new ModuleError(
      data?.error || data?.message || `Erreur ${response.status}`,
      response.status,
    );
  }

  return data as T;
}

export async function createModule(payload: CreateModulePayload): Promise<ModuleDTO> {
  const res = await request<{ success: boolean; data: ModuleDTO }>("/modules", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}
