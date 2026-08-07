// src/api/stats.ts
import { apiFetch } from "./fetch-client";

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
    throw new StatsApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new StatsApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new StatsApiError(
      errorPayload?.error || "Erreur lors de la récupération des statistiques.",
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

export async function listPendingPayments(params?: {
  page?: number;
  limit?: number;
}): Promise<PendingPaymentsResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();

  let response: Response;
  try {
    response = await apiFetch(`/admin/payments/pending${qs ? `?${qs}` : ""}`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new StatsApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new StatsApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new StatsApiError(
      errorPayload?.error || "Erreur lors de la récupération des paiements en attente.",
      response.status,
    );
  }

  return ((data as { data?: PendingPaymentsResponse } | null)?.data ??
    data) as PendingPaymentsResponse;
}
