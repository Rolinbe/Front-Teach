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

export interface CheckEnrollmentResult {
  isEnrolled: boolean;
  enrollmentId?: string;
  status?: string;
  paymentStatus?: string;
  amountPaid?: number | null;
  canAccess?: boolean;
}

export async function checkEnrollment(formationId: string): Promise<CheckEnrollmentResult> {
  let response: Response;
  try {
    response = await apiFetch(`/enrollments/check?formationId=${encodeURIComponent(formationId)}`, {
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
      errorPayload?.error || "Erreur lors de la vérification de l'inscription.",
      response.status,
    );
  }

  return ((data as { data?: CheckEnrollmentResult } | null)?.data ?? data) as CheckEnrollmentResult;
}

export async function createEnrollment(formationId: string): Promise<MyEnrollment> {
  let response: Response;
  try {
    response = await apiFetch("/enrollments", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formationId }),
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
      errorPayload?.error || "Erreur lors de l'inscription à la formation.",
      response.status,
    );
  }

  return ((data as { data?: MyEnrollment } | null)?.data ?? data) as MyEnrollment;
}

export interface PayEnrollmentInput {
  paymentMethod: string;
  transactionId?: string;
}

export interface PayEnrollmentResult {
  id: string;
  status: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  amountPaid: number | null;
  transactionId: string | null;
  canAccess: boolean;
  message: string;
}

export async function payerEnrollment(
  enrollmentId: string,
  input: PayEnrollmentInput,
): Promise<PayEnrollmentResult> {
  let response: Response;
  try {
    response = await apiFetch(`/enrollments/${enrollmentId}/payer`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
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
      errorPayload?.error || "Erreur lors du paiement de l'inscription.",
      response.status,
    );
  }

  return ((data as { data?: PayEnrollmentResult } | null)?.data ?? data) as PayEnrollmentResult;
}
