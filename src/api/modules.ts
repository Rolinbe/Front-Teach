// src/api/modules.ts

import { apiFetch } from "./fetch-client";
import { translate, tr, mg } from "@/lib/i18n";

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
  titreMg?: string | null;
  description: string | null;
  descriptionMg?: string | null;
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
  titreMg?: string;
  description?: string | null;
  descriptionMg?: string;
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
    throw new ModuleError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ModuleError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new ModuleError(
      tr(data?.error) || tr(data?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }

  return mg(data) as T;
}

export async function createModule(payload: CreateModulePayload): Promise<ModuleDTO> {
  const res = await request<{ success: boolean; data: ModuleDTO }>("/modules", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}
