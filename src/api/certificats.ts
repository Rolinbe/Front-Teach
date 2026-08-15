// src/api/certificats.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

const API_URL = import.meta.env.VITE_API_URL;

export class CertificatsApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "CertificatsApiError";
  }
}

export interface Certificat {
  id: string;
  formationId: string;
  formationTitre: string | null;
  nomComplet: string | null;
  code: string;
  dateEmission: string;
  pdfUrl: string | null;
}

export interface VerificationResult {
  valide: boolean;
  message?: string;
  data?: Certificat;
}

export function getCertificatQrUrl(code: string): string {
  return `${API_URL}/certificats/qr/${encodeURIComponent(code)}`;
}

export async function listCertificats(): Promise<Certificat[]> {
  let response: Response;
  try {
    response = await apiFetch("/certificats", {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new CertificatsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new CertificatsApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new CertificatsApiError(
      tr(errorPayload?.error) || translate("Erreur lors de la récupération des certificats."),
      response.status,
    );
  }

  return ((data as { data?: Certificat[] } | null)?.data ?? data) as Certificat[];
}

export async function genererCertificat(enrollmentId: string): Promise<Certificat> {
  let response: Response;
  try {
    response = await apiFetch("/certificats/generer", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrollmentId }),
    });
  } catch {
    throw new CertificatsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new CertificatsApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new CertificatsApiError(
      tr(errorPayload?.error) || translate("Erreur lors de la génération du certificat."),
      response.status,
    );
  }

  return ((data as { data?: Certificat } | null)?.data ?? data) as Certificat;
}

export async function verifierCertificat(code: string): Promise<VerificationResult> {
  let response: Response;
  try {
    response = await apiFetch(`/certificats/verifier?code=${encodeURIComponent(code)}`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new CertificatsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new CertificatsApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    const errorPayload = data as { error?: string } | null;
    throw new CertificatsApiError(
      tr(errorPayload?.error) || translate("Erreur lors de la vérification du certificat."),
      response.status,
    );
  }

  return ((data as { data?: VerificationResult } | null)?.data ?? data) as VerificationResult;
}
