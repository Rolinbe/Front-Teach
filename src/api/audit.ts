// src/api/audit.ts

import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class AuditApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "AuditApiError";
  }
}

export interface AuditLogEntry {
  id: string;
  userId: string;
  action: string;
  cible?: string | null;
  ip?: string | null;
  details?: Record<string, any> | null;
  createdAt: string;
}

export interface PaginatedAuditLogs {
  logs: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuditFilters {
  userId?: string;
  action?: string;
  from?: string;
  to?: string;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...options,
    });
  } catch {
    throw new AuditApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new AuditApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new AuditApiError(
      tr(data?.error) || tr(data?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }

  return data as T;
}

export async function listAuditLogs(
  page = 1,
  limit = 20,
  filters: AuditFilters = {},
): Promise<PaginatedAuditLogs> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (filters.userId) params.set("userId", filters.userId);
  if (filters.action) params.set("action", filters.action);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);

  const res = await request<{ success: boolean; data: PaginatedAuditLogs }>(
    `/audit?${params.toString()}`,
  );
  return res.data;
}

export async function exportAuditCsv(): Promise<void> {
  const API_URL = import.meta.env.VITE_API_URL;
  const response = await fetch(`${API_URL}/audit/export`, { credentials: "include" });
  if (!response.ok) {
    let data: any = null;
    try {
      data = await response.json();
    } catch {
      /* ignore */
    }
    throw new AuditApiError(tr(data?.error) || translate(`Erreur ${response.status}`), response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);
  link.download = match?.[1] ?? `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
