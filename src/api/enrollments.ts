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

<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
=======
=======
>>>>>>> ver14
=======
>>>>>>> ver14
export interface EnrollmentResult {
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

export interface EnrollFormationPayload {
  formationId: string;
  amount?: number;
  paymentMethod?: "CARD" | "BANK_TRANSFER" | "MOBILE_MONEY" | "MANUAL";
  expiresInDays?: number;
}

<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> ver11
=======
>>>>>>> ver9
>>>>>>> ver14
=======
>>>>>>> ver14
export interface CheckEnrollmentResult {
  isEnrolled: boolean;
  enrollmentId?: string;
  status?: string;
  paymentStatus?: string;
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
  canAccess?: boolean;
}

async function enrollmentRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...init,
=======
=======
>>>>>>> ver14
=======
>>>>>>> ver14
  amountPaid?: number | null;
  canAccess?: boolean;
}

export async function checkEnrollment(formationId: string): Promise<CheckEnrollmentResult> {
  let response: Response;
  try {
    response = await apiFetch(`/enrollments/check?formationId=${encodeURIComponent(formationId)}`, {
      method: "GET",
      credentials: "include",
<<<<<<< HEAD
>>>>>>> ver11
=======
>>>>>>> ver14
    });
  } catch {
    throw new EnrollmentsApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

<<<<<<< HEAD
<<<<<<< HEAD
  let data: unknown = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
=======
  let data: unknown;
  try {
    data = await response.json();
>>>>>>> ver11
=======
  let data: unknown;
  try {
    data = await response.json();
>>>>>>> ver14
  } catch {
    throw new EnrollmentsApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
<<<<<<< HEAD
<<<<<<< HEAD
    const errorPayload = data as { error?: string; message?: string } | null;
    throw new EnrollmentsApiError(
      errorPayload?.error || errorPayload?.message || `Erreur ${response.status}`,
=======
    const errorPayload = data as { error?: string } | null;
    throw new EnrollmentsApiError(
      errorPayload?.error || "Erreur lors de la vérification de l'inscription.",
>>>>>>> ver11
=======
    const errorPayload = data as { error?: string } | null;
    throw new EnrollmentsApiError(
      errorPayload?.error || "Erreur lors de la vérification de l'inscription.",
>>>>>>> ver14
      response.status,
    );
  }

<<<<<<< HEAD
<<<<<<< HEAD
  return ((data as { data?: T } | null)?.data ?? data) as T;
}

export async function enrollToFormation(
  payload: EnrollFormationPayload,
): Promise<EnrollmentResult> {
  return enrollmentRequest<EnrollmentResult>("/enrollments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function checkEnrollment(formationId: string): Promise<CheckEnrollmentResult> {
  const query = new URLSearchParams();
  query.set("formationId", formationId);
  return enrollmentRequest<CheckEnrollmentResult>(`/enrollments/check?${query.toString()}`);
=======
=======
>>>>>>> ver14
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
<<<<<<< HEAD
<<<<<<< HEAD
>>>>>>> ver11
=======
=======
  canAccess?: boolean;
=======
>>>>>>> ver14
}

async function enrollmentRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...init,
    });
  } catch {
    throw new EnrollmentsApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: unknown = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new EnrollmentsApiError("Réponse invalide du serveur.");
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string; message?: string } | null;
    throw new EnrollmentsApiError(
      errorPayload?.error || errorPayload?.message || `Erreur ${response.status}`,
      response.status,
    );
  }

  return ((data as { data?: T } | null)?.data ?? data) as T;
}

export async function enrollToFormation(
  payload: EnrollFormationPayload,
): Promise<EnrollmentResult> {
  return enrollmentRequest<EnrollmentResult>("/enrollments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
<<<<<<< HEAD

export async function checkEnrollment(formationId: string): Promise<CheckEnrollmentResult> {
  const query = new URLSearchParams();
  query.set("formationId", formationId);
  return enrollmentRequest<CheckEnrollmentResult>(`/enrollments/check?${query.toString()}`);
>>>>>>> ver9
>>>>>>> ver14
}
=======
>>>>>>> ver14
