// src/api/forum.ts

import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class ForumApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "ForumApiError";
  }
}

export interface ForumAuteur {
  id: string;
  prenom: string;
  nom: string;
  pseudo?: string | null;
}

export interface ForumReply {
  id: string;
  postId: string;
  auteurId: string;
  contenu: string;
  likes: number;
  modere: boolean;
  auteur?: ForumAuteur;
  createdAt: string;
}

export interface ForumPost {
  id: string;
  auteurId: string;
  titre: string;
  contenu: string;
  tags: string[];
  likes: number;
  modere: boolean;
  nbReplies: number;
  auteur?: ForumAuteur;
  replies?: ForumReply[];
  createdAt: string;
}

export interface PaginatedPosts {
  posts: ForumPost[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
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
    throw new ForumApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ForumApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new ForumApiError(
      tr(data?.error) || tr(data?.message) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }

  return data as T;
}

export async function listForumPosts(page = 1, limit = 20): Promise<PaginatedPosts> {
  const res = await request<{ success: boolean; data: PaginatedPosts }>(
    `/forum?page=${page}&limit=${limit}`,
  );
  return res.data;
}

export async function getForumPost(postId: string): Promise<ForumPost> {
  const res = await request<{ success: boolean; data: ForumPost }>(`/forum/${postId}`);
  return res.data;
}

export async function createForumPost(payload: {
  titre: string;
  contenu: string;
  tags?: string[];
}): Promise<ForumPost> {
  const res = await request<{ success: boolean; data: ForumPost }>("/forum", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function createForumReply(postId: string, contenu: string): Promise<ForumReply> {
  const res = await request<{ success: boolean; data: ForumReply }>(`/forum/${postId}/replies`, {
    method: "POST",
    body: JSON.stringify({ contenu }),
  });
  return res.data;
}

export async function toggleForumLike(
  postId: string,
  like: boolean,
  replyId?: string,
): Promise<{ id: string; likes: number; type: "post" | "reply" }> {
  const res = await request<{
    success: boolean;
    data: { id: string; likes: number; type: "post" | "reply" };
  }>(`/forum/${postId}/like`, {
    method: "POST",
    body: JSON.stringify({ like, replyId }),
  });
  return res.data;
}

export async function moderateForumContent(
  postId: string,
  replyId?: string,
): Promise<{ id: string; type: "post" | "reply"; action: string }> {
  const query = replyId ? `?replyId=${encodeURIComponent(replyId)}` : "";
  const res = await request<{
    success: boolean;
    data: { id: string; type: "post" | "reply"; action: string };
  }>(`/forum/${postId}/moderation${query}`, { method: "DELETE" });
  return res.data;
}
