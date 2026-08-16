// src/api/quiz.ts

import { apiFetch } from "./fetch-client";
import { translate, tr, mg } from "@/lib/i18n";
import type { ModuleEtat } from "./cours";

// ─────────────────────────────────────────────
// ERREUR
// ─────────────────────────────────────────────

export class QuizApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "QuizApiError";
  }
}

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export type QuizType = "QCM" | "VRAI_FAUX" | "TEXTE_LIBRE";

export interface QuizQuestion {
  id: string;
  question: string;
  questionMg?: string | null;
  type: QuizType;
  options: string[];
  points: number;
  ordre: number;
  reponseCorrecte?: string;
}

export interface Quiz {
  id: string;
  moduleId: string;
  titre: string;
  titreMg?: string | null;
  type: QuizType;
  dureeMinute: number;
  seuilReussite: number;
  actif: boolean;
  nbTentatives?: number;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface QuizCorrection {
  questionId: string;
  question: string;
  questionMg?: string | null;
  reponseUtilisateur: string | null;
  correct: boolean;
}

export interface QuizAttemptResult {
  id: string;
  quizId: string;
  score: number;
  maxScore: number;
  pourcentage: number;
  reussi: boolean;
  reponses: Record<string, string>;
  dureeSecondes: number;
  nbTentative: number;
  date: string;
  seuilReussite: number;
  correction: QuizCorrection[];
  moduleEtat?: ModuleEtat | null;
}

export interface QuizAttemptSummary {
  id: string;
  quizId: string;
  score: number;
  maxScore: number;
  pourcentage: number;
  reussi: boolean;
  dureeSecondes: number;
  nbTentative: number;
  date: string;
}

export interface CreateQuizQuestionInput {
  question: string;
  questionMg?: string;
  type?: QuizType;
  options?: string[];
  reponseCorrecte: string;
  points?: number;
  ordre?: number;
}

export interface CreateQuizPayload {
  moduleId: string;
  titre: string;
  titreMg?: string;
  type?: QuizType;
  dureeMinute?: number;
  seuilReussite?: number;
  questions: CreateQuizQuestionInput[];
}

// ─────────────────────────────────────────────
// HELPERS INTERNES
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
    throw new QuizApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new QuizApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new QuizApiError(
      tr(data?.error) || tr(data?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }

  return mg(data) as T;
}

// ─────────────────────────────────────────────
// QUIZ
// ─────────────────────────────────────────────

export async function listQuizByModule(moduleId: string): Promise<Quiz[]> {
  const res = await request<{ success: boolean; data: Quiz[] }>(
    `/quiz?moduleId=${encodeURIComponent(moduleId)}`,
  );
  return res.data ?? [];
}

export async function getQuizDetail(quizId: string): Promise<Quiz> {
  const res = await request<{ success: boolean; data: Quiz }>(`/quiz/${quizId}`);
  return res.data;
}

export async function createQuiz(payload: CreateQuizPayload): Promise<Quiz> {
  const res = await request<{ success: boolean; data: Quiz }>("/quiz", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function passQuiz(
  quizId: string,
  reponses: Record<string, string>,
  dureeSecondes: number,
): Promise<QuizAttemptResult> {
  const res = await request<{ success: boolean; data: QuizAttemptResult }>(
    `/quiz/${quizId}/passer`,
    {
      method: "POST",
      body: JSON.stringify({ reponses, dureeSecondes }),
    },
  );
  return res.data;
}

export async function quizHistory(quizId: string): Promise<QuizAttemptSummary[]> {
  const res = await request<{ success: boolean; data: QuizAttemptSummary[] }>(
    `/quiz/${quizId}/historique`,
  );
  return res.data ?? [];
}
