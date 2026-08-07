// src/api/enrollments.ts
import { apiFetch } from "./fetch-client";

export class EnrollmentsApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "EnrollmentsApiError";
  }
}

export type EnrollmentStatus = "ACTIVE" | "COMPLETED" | "CANCELLED" | "SUSPENDED" | "EXPIRED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface MyEnrollment {
  id: string;
  userId: string;
  formationId: string;
  formationTitre: string;
  enrolledAt: string;
  expiresAt: string | null;
  status: EnrollmentStatus;
  paymentStatus: PaymentStatus;
  amountPaid: number | null;
  progressPercent: number;
  canAccess: boolean;
}

export interface MyEnrollmentsResponse {
  enrollments: MyEnrollment[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function listMyEnrollments(params?: {
  page?: number;
  limit?: number;
}): Promise<MyEnrollmentsResponse> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();

  let response: Response;
  try {
    response = await apiFetch(`/user/enrollments${qs ? `?${qs}` : ""}`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new EnrollmentsApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new EnrollmentsApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new EnrollmentsApiError(
      errorPayload?.error || "Erreur lors de la récupération des inscriptions.",
      response.status,
    );
  }

  return ((data as { data?: MyEnrollmentsResponse } | null)?.data ?? data) as MyEnrollmentsResponse;
}
