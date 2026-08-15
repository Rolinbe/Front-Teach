// src/api/notifications.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class NotificationsApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "NotificationsApiError";
  }
}

export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  action: string | null;
  status: string;
  priority: string;
  readAt: string | null;
  scheduledFor: string | null;
  createdAt: string;
}

export async function listNotifications(): Promise<AppNotification[]> {
  let response: Response;
  try {
    response = await apiFetch("/notifications", { method: "GET", credentials: "include" });
  } catch {
    throw new NotificationsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new NotificationsApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new NotificationsApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des notifications."),
      response.status,
    );
  }

  return (data?.data ?? data ?? []) as AppNotification[];
}

export async function getUnreadCount(): Promise<number> {
  let response: Response;
  try {
    response = await apiFetch("/notifications/unread-count", {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new NotificationsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: { error?: string; data?: { count?: number } };
  try {
    data = (await response.json()) as { error?: string; data?: { count?: number } };
  } catch {
    throw new NotificationsApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new NotificationsApiError(
      tr(data?.error) || translate("Erreur lors de la récupération du nombre de notifications non lues."),
      response.status,
    );
  }

  return Number(data?.data?.count ?? 0);
}

export async function markNotificationRead(id: string): Promise<void> {
  let response: Response;
  try {
    response = await apiFetch(`/notifications/${id}/read`, {
      method: "PATCH",
      credentials: "include",
    });
  } catch {
    throw new NotificationsApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  if (!response.ok) {
    let data: any;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    throw new NotificationsApiError(
      tr(data?.error) || translate("Erreur lors de la mise à jour de la notification."),
      response.status,
    );
  }
}
