// src/api/progression.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class ProgressionApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "ProgressionApiError";
  }
}

export interface ProgressionFormation {
  formationId: string;
  titre: string;
  volet: string;
  pourcentage: number;
  niveau: string;
  totalModules: number;
  modulesCompletes: number;
  totalCours: number;
  coursLus: number;
  dureeEstimeeMin: number;
  tempsTotalPasseMin: number;
  dateDebut: string;
  dateDerniereActivite: string;
  dateFin: string | null;
  validationMentor: boolean;
  certificatObtenu: boolean;
  certificatDate: string | null;
}

export interface ProgressionStats {
  totalFormationsSuivies: number;
  totalFormationsTerminees: number;
  totalCoursLus: number;
  totalModulesCompletes: number;
  totalModules: number;
  totalQuizs: number;
  totalQuizsReussis: number;
  totalCertificats: number;
  progressionMoyenne: number;
  totalTempsMin: number;
}

export interface ProgressionObjectif {
  libelle: string;
  type: string;
  valeur: number;
  cible: number;
  atteint: boolean;
  progressionPct: number;
}

export interface ProgressionEvenement {
  date: string;
  type: "INSCRIPTION" | "COURS_LU" | "QUIZ" | "FORMATION_TERMINEE" | "CERTIFICAT";
  titre: string;
  detail: string | null;
  formationTitre: string | null;
}

export interface ProgressionSynthese {
  stats: ProgressionStats;
  formations: ProgressionFormation[];
  graphique: {
    parFormation: Array<{
      formationId: string;
      titre: string;
      pourcentage: number;
      modulesCompletes: number;
      totalModules: number;
      coursLus: number;
      totalCours: number;
    }>;
  };
  objectifs: ProgressionObjectif[];
  historique: ProgressionEvenement[];
}

export async function getProgressionSynthese(): Promise<ProgressionSynthese> {
  let response: Response;
  try {
    response = await apiFetch("/progression/synthese", {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new ProgressionApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: { error?: string; data?: ProgressionSynthese };
  try {
    data = (await response.json()) as { error?: string; data?: ProgressionSynthese };
  } catch {
    throw new ProgressionApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new ProgressionApiError(
      tr(data?.error) || translate("Erreur lors de la récupération de ta progression."),
      response.status,
    );
  }

  return (
    data?.data ?? {
      stats: {
        totalFormationsSuivies: 0,
        totalFormationsTerminees: 0,
        totalCoursLus: 0,
        totalModulesCompletes: 0,
        totalModules: 0,
        totalQuizs: 0,
        totalQuizsReussis: 0,
        totalCertificats: 0,
        progressionMoyenne: 0,
        totalTempsMin: 0,
      },
      formations: [],
      graphique: { parFormation: [] },
      objectifs: [],
      historique: [],
    }
  );
}
