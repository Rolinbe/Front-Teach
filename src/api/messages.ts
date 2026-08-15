// src/api/messages.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class MessagesApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "MessagesApiError";
  }
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  senderNom: string | null;
  contenu: string;
  lu: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface Conversation {
  interlocuteur: {
    id: string;
    nom: string;
    prenom: string;
  };
  dernierMessage: string | null;
  dateDernierMessage: string | null;
  nonLus: number;
}

export interface MentorContact {
  id: string;
  nom: string;
  prenom: string;
  email: string | null;
  formations: string[];
}

interface ErrorResponse {
  error?: string;
  success?: boolean;
  data?: unknown;
}

export async function listConversations(): Promise<Conversation[]> {
  let response: Response;
  try {
    response = await apiFetch("/messages/conversations", { method: "GET" });
  } catch {
    throw new MessagesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new MessagesApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new MessagesApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des conversations."),
      response.status,
    );
  }

  return (data?.data ?? []) as Conversation[];
}

export async function listMentors(): Promise<MentorContact[]> {
  let response: Response;
  try {
    response = await apiFetch("/messages/mentors", { method: "GET" });
  } catch {
    throw new MessagesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new MessagesApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new MessagesApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des mentors."),
      response.status,
    );
  }

  return (data?.data ?? []) as MentorContact[];
}

export async function listMessagesWith(userId: string): Promise<Message[]> {
  let response: Response;
  try {
    response = await apiFetch(`/messages/avec/${userId}`, { method: "GET" });
  } catch {
    throw new MessagesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new MessagesApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new MessagesApiError(
      tr(data?.error) || translate("Erreur lors de la récupération des messages."),
      response.status,
    );
  }

  return (data?.data ?? []) as Message[];
}

export async function sendMessage(receiverId: string, contenu: string): Promise<Message> {
  let response: Response;
  try {
    response = await apiFetch("/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receiverId, contenu }),
    });
  } catch {
    throw new MessagesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new MessagesApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new MessagesApiError(
      tr(data?.error) || translate("Erreur lors de l'envoi du message."),
      response.status,
    );
  }

  return data?.data as Message;
}

export async function markMessagesRead(avecUserId: string): Promise<number> {
  let response: Response;
  try {
    response = await apiFetch("/messages/lus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avecUserId }),
    });
  } catch {
    throw new MessagesApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: ErrorResponse | null = null;
  try {
    data = await response.json();
  } catch {
    throw new MessagesApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new MessagesApiError(
      tr(data?.error) || translate("Erreur lors de la mise à jour des messages."),
      response.status,
    );
  }

  return typeof data?.data === "number" ? data.data : 0;
}
