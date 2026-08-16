// src/api/cours.ts

import { apiFetch } from "./fetch-client";
import { translate, tr, mg } from "@/lib/i18n";

// ─────────────────────────────────────────────
// ERREUR
// ─────────────────────────────────────────────

export class CoursError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "CoursError";
  }
}

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export interface FormationSummary {
  id: string;
  titre: string;
  titreMg?: string | null;
  volet: string;
  niveau: string;
  statut: string;
  nombreModules: number;
}

export interface Module {
  id: string;
  titre: string;
  titreMg?: string | null;
  ordre: number;
  duree: number;
  nombreCours: number;
  estGratuit: boolean;
  description?: string | null;
  descriptionMg?: string | null;
}

export interface Support {
  id: string;
  titre: string;
  titreMg?: string | null;
  description: string | null;
  descriptionMg?: string | null;
  type: string;
  urlFichier: string;
  mimeType: string | null;
  tailleMo: number | null;
  dureeSecondes: number | null;
  ordre: number;
  isStreamable: boolean;
  isOfflineAllowed: boolean;
  accessLevel: string;
  status?: string;
  version?: number;
  createdAt?: string;
  positionSecondes?: number | null;
  termine?: boolean | null;
}

export interface SupportContexte {
  cours: { id: string; titre: string; titreMg?: string | null } | null;
  module: { id: string; titre: string; titreMg?: string | null; formationId: string } | null;
  formation: { id: string; titre: string; titreMg?: string | null } | null;
}

export interface SupportWithContexte extends Support {
  contexte?: SupportContexte;
}

export interface PaginatedSupports {
  data: SupportWithContexte[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface Cours {
  id: string;
  moduleId: string;
  titre: string;
  titreMg?: string | null;
  description: string | null;
  descriptionMg?: string | null;
  ordre: number;
  dureeMinutes: number;
  typeCours: string;
  resume: string | null;
  resumeMg?: string | null;
  estGratuit: boolean;
  estDebloque: boolean;
  vueCount: number;
  supportId: string | null;
  supports?: Support[];
  createdAt: string;
}

export interface CoursDetail {
  id: string;
  moduleId: string;
  titre: string;
  titreMg?: string | null;
  description: string | null;
  descriptionMg?: string | null;
  ordre: number;
  dureeMinutes: number;
  typeCours: string;
  resume: string | null;
  resumeMg?: string | null;
  estGratuit: boolean;
  estDebloque: boolean;
  vueCount: number;
  createdAt: string;
  updatedAt: string;
  supports: Support[];
  lu?: boolean;
  module: {
    id: string;
    titre: string;
    titreMg?: string | null;
    ordre: number;
    formationId: string;
    formation: {
      id: string;
      titre: string;
      titreMg?: string | null;
      volet: string;
      niveau: string;
    } | null;
  } | null;
}

export interface CreateCoursPayload {
  moduleId: string;
  titre: string;
  titreMg?: string;
  description?: string | null;
  descriptionMg?: string;
  resume?: string | null;
  resumeMg?: string;
  ordre: number;
  dureeMinutes: number;
  typeCours: string;
  estGratuit?: boolean;
}

export interface CreateSupportPayload {
  coursId: string;
  titre: string;
  titreMg?: string;
  description?: string | null;
  descriptionMg?: string;
  type: string;
  urlFichier: string;
  ordre: number;
  accessLevel?: string;
  dureeSecondes?: number | null;
  mimeType?: string | null;
  tailleMo?: number | null;
}

// ─────────────────────────────────────────────
// HELPER INTERNE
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
    throw new CoursError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: { error?: string; message?: string } | null = null;
  try {
    const text = await response.text();
    data = text ? (JSON.parse(text) as { error?: string; message?: string }) : null;
  } catch {
    throw new CoursError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new CoursError(
      tr(data?.error) || tr(data?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }

  return mg(data) as T;
}

// ─────────────────────────────────────────────
// FORMATIONS (sélecteur)
// ─────────────────────────────────────────────

export async function listFormationsSummary(): Promise<FormationSummary[]> {
  const res = await request<{ data: FormationSummary[] }>(
    "/formations?limit=100&sortBy=titre&sortOrder=asc",
  );
  return res.data ?? [];
}

// ─────────────────────────────────────────────
// MODULES
// ─────────────────────────────────────────────

export async function listModules(formationId: string): Promise<Module[]> {
  const res = await request<
    { success: boolean; data: Module[] } | { success: boolean; data: { modules: Module[] } }
  >(`/formations/${formationId}/modules`);

  const raw = res.data;
  return Array.isArray(raw) ? raw : ((raw as { modules: Module[] } | undefined)?.modules ?? []);
}

// ─────────────────────────────────────────────
// COURS
// ─────────────────────────────────────────────

export async function listCoursByModule(moduleId: string): Promise<Cours[]> {
  const res = await request<{ success: boolean; cours: Cours[] }>(`/cours/module/${moduleId}`);
  return res.cours ?? [];
}

export type ModuleEtat =
  | "EN_COURS"
  | "BLOQUE"
  | "EN_ATTENTE_VALIDATION"
  | "TERMINE";

export interface ModuleEtatInfo {
  moduleId: string;
  titre: string;
  etat: ModuleEtat;
  aQuiz: boolean;
  quizReussi: boolean;
  quizTente: boolean;
  nbEchecs: number;
  nbCoursTotal: number;
  nbCoursLus: number;
  validationHumaine: boolean;
  validationMentor: boolean;
}

export async function getModuleEtat(moduleId: string): Promise<ModuleEtatInfo | null> {
  const res = await request<{ success: boolean; data: ModuleEtatInfo | null }>(
    `/progression/module/${moduleId}/etat`,
  );
  return res.data ?? null;
}

export async function getCoursDetail(coursId: string): Promise<CoursDetail> {
  const res = await request<{ success: boolean; data: CoursDetail }>(`/cours/${coursId}`);
  return res.data;
}

export interface MarquerVuResult {
  coursId: string;
  lu: boolean;
  pourcentage: number;
}

export async function markCoursVu(coursId: string): Promise<MarquerVuResult> {
  const res = await request<{ success: boolean; data: MarquerVuResult }>(`/cours/${coursId}/vu`, {
    method: "POST",
  });
  return res.data;
}

export interface SaveSupportProgressionPayload {
  positionSecondes: number;
  termine?: boolean;
}

export interface SupportProgressionResult {
  supportId: string;
  positionSecondes: number;
  termine: boolean;
}

export async function saveSupportProgression(
  coursId: string,
  supportId: string,
  payload: SaveSupportProgressionPayload,
): Promise<SupportProgressionResult> {
  const res = await request<{ success: boolean; data: SupportProgressionResult }>(
    `/cours/${coursId}/supports/${supportId}/progression`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export interface PdfInfoResult {
  supportId: string;
  pageCount: number;
  urlFichier: string;
}

export async function getSupportPdfInfo(supportId: string): Promise<PdfInfoResult> {
  const res = await request<{ success: boolean; data: PdfInfoResult }>(
    `/supports/${supportId}/pdf-info`,
  );
  return res.data;
}

export async function createCours(payload: CreateCoursPayload): Promise<Cours> {
  return request<Cours>("/cours", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export type UpdateCoursPayload = Partial<CreateCoursPayload>;

export async function updateCours(id: string, payload: UpdateCoursPayload): Promise<Cours> {
  return request<Cours>(`/cours/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteCours(id: string): Promise<void> {
  await request<unknown>(`/cours/${id}`, { method: "DELETE" });
}

// ─────────────────────────────────────────────
// SUPPORTS
// ─────────────────────────────────────────────

export async function createSupport(payload: CreateSupportPayload): Promise<Support> {
  const res = await request<{ success: boolean; data: Support }>("/supports", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export type UpdateSupportPayload = Partial<CreateSupportPayload>;

export async function updateSupport(id: string, payload: UpdateSupportPayload): Promise<Support> {
  const res = await request<{ success: boolean; data: Support }>(`/supports/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteSupport(id: string): Promise<void> {
  await request<unknown>(`/supports/${id}`, { method: "DELETE" });
}

export interface ListSupportsParams {
  type?: string;
  status?: string;
  formationId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export async function listSupports(params: ListSupportsParams = {}): Promise<PaginatedSupports> {
  const qs = new URLSearchParams();
  if (params.type) qs.set("type", params.type);
  if (params.status) qs.set("status", params.status);
  if (params.formationId) qs.set("formationId", params.formationId);
  if (params.search) qs.set("search", params.search);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  qs.set("includeContext", "true");

  const res = await request<{
    data: Array<{ props: Support; contexte?: SupportContexte }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  }>(`/supports?${qs.toString()}`);

  return {
    data: res.data.map((item) => ({ ...item.props, contexte: item.contexte })),
    total: res.total,
    page: res.page,
    limit: res.limit,
    totalPages: res.totalPages,
    hasNextPage: res.hasNextPage,
    hasPrevPage: res.hasPrevPage,
  };
}
