// src/api/gamification.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class GamificationApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "GamificationApiError";
  }
}

export interface Badge {
  id: string;
  nom: string;
  description: string;
  iconeUrl: string | null;
  xpRequis: number;
  obtenu: boolean;
  dateObtention: string | null;
}

export interface GamificationProfile {
  xpTotal: number;
  niveauXP: number;
  xpNiveauCourant: number;
  xpProchainNiveau: number;
  progressionPourcentage: number;
  badges: Badge[];
}

export interface ClassementEntry {
  id: string;
  nom: string;
  prenom: string;
  xpTotal: number;
  niveauXP: number;
}

export async function getGamificationProfile(): Promise<GamificationProfile> {
  let response: Response;
  try {
    response = await apiFetch("/gamification/profil", {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new GamificationApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new GamificationApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new GamificationApiError(
      tr(errorPayload?.error) || translate("Erreur lors de la récupération du profil."),
      response.status,
    );
  }

  return ((data as { data?: GamificationProfile } | null)?.data ?? data) as GamificationProfile;
}

export async function getGamificationBadges(): Promise<Badge[]> {
  let response: Response;
  try {
    response = await apiFetch("/gamification/badges", {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new GamificationApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new GamificationApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new GamificationApiError(
      tr(errorPayload?.error) || translate("Erreur lors de la récupération des badges."),
      response.status,
    );
  }

  return ((data as { data?: Badge[] } | null)?.data ?? data) as Badge[];
}

export async function getGamificationClassement(limit?: number): Promise<ClassementEntry[]> {
  const qs = limit ? `?limit=${limit}` : "";
  let response: Response;
  try {
    response = await apiFetch(`/gamification/classement${qs}`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new GamificationApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new GamificationApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new GamificationApiError(
      tr(errorPayload?.error) || translate("Erreur lors de la récupération du classement."),
      response.status,
    );
  }

  return ((data as { data?: ClassementEntry[] } | null)?.data ?? data) as ClassementEntry[];
}
