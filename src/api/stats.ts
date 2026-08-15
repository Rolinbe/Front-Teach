// src/api/stats.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class StatsApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "StatsApiError";
  }
}

export interface UserStats {
  total: number;
  byRole: Record<string, number>;
  byStatus: Record<string, number>;
  byVolet: Record<string, number>;
  activeLastMonth: number;
  newThisMonth: number;
  emailVerified: number;
}

export async function getUserStats(): Promise<UserStats> {
  let response: Response;
  try {
    response = await apiFetch("/admin/users/stats", { method: "GET", credentials: "include" });
  } catch {
    throw new StatsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new StatsApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new StatsApiError(
      tr(errorPayload?.error) || translate("Erreur lors de la récupération des statistiques."),
      response.status,
    );
  }

  return ((data as { data?: UserStats } | null)?.data ?? data) as UserStats;
}

export interface PendingPayment {
  id: string;
  userId: string;
  formationId: string;
  formationTitre: string;
  amountPaid: number | null;
  paymentStatus: string;
  paymentMethod: string | null;
  transactionId: string | null;
  enrolledAt: string;
  isPaid: boolean;
  isAwaitingPayment: boolean;
  daysSinceEnrollment: number;
}

export interface PendingPaymentsResponse {
  payments: PendingPayment[];
  total: number;
  totalAmount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FormationEnrollmentStats {
  formationId: string;
  totalEnrollments: number;
  activeEnrollments: number;
  completedEnrollments: number;
  pendingPayments: number;
  totalRevenue: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...init,
    });
  } catch {
    throw new StatsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new StatsApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string; message?: string } | null;
    throw new StatsApiError(
      tr(errorPayload?.error) || tr(errorPayload?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }
  return data as T;
}

export async function listPendingPayments(params?: {
  page?: number;
  limit?: number;
}): Promise<PendingPaymentsResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();

  const res = await request<{ success: boolean; data?: PendingPaymentsResponse }>(
    `/admin/payments/pending${qs ? `?${qs}` : ""}`,
  );
  return (res.data ?? (res as unknown as PendingPaymentsResponse)) as PendingPaymentsResponse;
}

export async function confirmPayment(
  enrollmentId: string,
  payload: { transactionId?: string; commentaire?: string } = {},
): Promise<void> {
  await request<{ success: boolean }>(`/admin/enrollments/${enrollmentId}/confirm-payment`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function cancelPayment(
  enrollmentId: string,
  payload: { reason?: string } = {},
): Promise<void> {
  await request<{ success: boolean }>(`/admin/enrollments/${enrollmentId}/cancel-payment`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function suspendEnrollment(
  enrollmentId: string,
  payload: { reason?: string } = {},
): Promise<void> {
  await request<{ success: boolean }>(`/admin/enrollments/${enrollmentId}/suspend`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function reactivateEnrollment(enrollmentId: string): Promise<void> {
  await request<{ success: boolean }>(`/admin/enrollments/${enrollmentId}/reactivate`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function updateEnrollmentStatus(enrollmentId: string, status: string): Promise<void> {
  await request<{ success: boolean }>(`/admin/enrollments/${enrollmentId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function getFormationStats(formationId: string): Promise<FormationEnrollmentStats> {
  const res = await request<{ success: boolean; data: FormationEnrollmentStats }>(
    `/admin/formations/${formationId}/stats`,
  );
  return res.data;
}

export async function exportStatsCsv(): Promise<void> {
  const API_URL = import.meta.env.VITE_API_URL;
  const response = await fetch(`${API_URL}/admin/stats/export.csv`, {
    credentials: "include",
  });
  if (!response.ok) {
    let data: { error?: string } | null = null;
    try {
      data = await response.json();
    } catch {
      /* ignore */
    }
    throw new StatsApiError(tr(data?.error) || translate(`Erreur ${response.status}`), response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);
  link.download = match?.[1] ?? `teach-statistiques-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type PeriodeInsertion = "3mois" | "6mois" | "12mois" | "all";

export interface InsertionMois {
  mois: string;
  libelle: string;
  nbInscrits: number;
  nbTermines: number;
  nbCertifies: number;
  tauxCompletion: number;
}

export interface InsertionReport {
  periode: string;
  dateDebut: string;
  dateFin: string;
  nbInscrits: number;
  nbTermines: number;
  nbCertifies: number;
  tauxCompletion: number;
  tauxInsertion: number;
  tauxValidationMentor: number;
  parMois: InsertionMois[];
}

export const PERIODES_INSERTION: { value: PeriodeInsertion; label: string }[] = [
  { value: "3mois", label: "3 mois" },
  { value: "6mois", label: "6 mois" },
  { value: "12mois", label: "12 mois" },
  { value: "all", label: "Tout" },
];

export async function getInsertionReport(periode: PeriodeInsertion): Promise<InsertionReport> {
  const res = await request<{ success: boolean; data: InsertionReport }>(
    `/admin/analytics/insertion?periode=${periode}`,
  );
  return res.data;
}

export async function exportInsertionCsv(periode: PeriodeInsertion): Promise<void> {
  const API_URL = import.meta.env.VITE_API_URL;
  const response = await fetch(`${API_URL}/admin/analytics/insertion/export.csv?periode=${periode}`, {
    credentials: "include",
  });
  if (!response.ok) {
    let data: { error?: string } | null = null;
    try {
      data = await response.json();
    } catch {
      /* ignore */
    }
    throw new StatsApiError(tr(data?.error) || translate(`Erreur ${response.status}`), response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `teach-rapport-insertion-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function sendInsertionReport(periode: PeriodeInsertion): Promise<void> {
  await request<{ success: boolean }>("/admin/analytics/insertion/envoyer", {
    method: "POST",
    body: JSON.stringify({ periode }),
  });
}
