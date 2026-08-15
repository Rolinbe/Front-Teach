// src/api/users.ts
import { apiFetch } from "./fetch-client";
import { translate, tr } from "@/lib/i18n";

export class UsersApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "UsersApiError";
  }
}

export type UserRole = "apprenant" | "mentor" | "admin";
export type UserStatut = "actif" | "suspendu" | "bloque" | "inactif";
export type BackendRole = "ADMIN" | "PEDAGOGIQUE" | "FORMATEUR" | "MENTOR" | "ABONNE";
export type BackendStatut = "ACTIF" | "SUSPENDU" | "BLOQUE" | "INACTIF";

export interface AppUser {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: UserRole;
  roleBrut: BackendRole;
  statut: UserStatut;
  statutBrut: BackendStatut;
  volet: string | null;
  photoUrl: string | null;
  inscritLe: string;
  derniereConnexion: string | null;
}

export interface PaginatedUsers {
  users: AppUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserDetail {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  pseudo: string | null;
  telephone: string | null;
  role: string;
  volet: string;
  statut: string;
  emailVerifie: boolean;
  photoUrl: string | null;
  niveauGlobal: number;
  noteMoyenne: number | null;
  derniereConnexion: string | null;
  createdAt: string | null;
  adresse: string | null;
  cin: string | null;
  bio: string | null;
  dateNaissance: string | null;
  loginAttempts: number;
  lockUntil: string | null;
}

export interface CreateUserPayload {
  email: string;
  nom: string;
  prenom: string;
  password: string;
  role?: BackendRole;
  volet?: string;
  telephone?: string | null;
  adresse?: string | null;
  cin?: string | null;
  pseudo?: string | null;
  dateNaissance?: string | null;
  bio?: string | null;
  photoUrl?: string | null;
}

export interface UpdateUserPayload {
  nom?: string;
  prenom?: string;
  pseudo?: string | null;
  telephone?: string | null;
  bio?: string | null;
  adresse?: string | null;
  dateNaissance?: string | null;
  photoUrl?: string | null;
  role?: BackendRole;
  statut?: BackendStatut;
  volet?: string;
  niveauGlobal?: number;
  newPassword?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  pseudo?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  cin?: string | null;
  role: string;
  statut: string;
  emailVerifie: boolean;
  photoUrl?: string | null;
  bio?: string | null;
  dateNaissance?: string | null;
  niveauGlobal: number;
  noteMoyenne?: number | null;
  derniereConnexion?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  volet?: string | null;
}

export function mapRole(backendRole: string): UserRole {
  switch (backendRole) {
    case "ADMIN":
      return "admin";
    case "MENTOR":
    case "FORMATEUR":
    case "PEDAGOGIQUE":
      return "mentor";
    case "ABONNE":
    case "PREMIUM":
    case "VIP":
    default:
      return "apprenant";
  }
}

export function mapStatut(backendStatut: string): UserStatut {
  switch (backendStatut) {
    case "ACTIF":
    case "ACTIVE":
      return "actif";
    case "SUSPENDU":
      return "suspendu";
    case "BLOQUE":
      return "bloque";
    default:
      return "inactif";
  }
}

const BACKEND_ROLES: BackendRole[] = ["ADMIN", "PEDAGOGIQUE", "FORMATEUR", "MENTOR", "ABONNE"];

interface RawUser {
  id: string;
  nom: string;
  prenom?: string;
  email: string;
  role: string;
  statut: string;
  volet?: string | null;
  photoUrl?: string | null;
  createdAt?: string;
  derniereConnexion?: string | null;
}

interface ListUsersResponse {
  success: boolean;
  data: {
    users: RawUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ListUsersParams {
  page?: number;
  limit?: number;
  role?: string;
  statut?: string;
  volet?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      credentials: "include",
      ...init,
    });
  } catch {
    throw new UsersApiError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: { [key: string]: unknown } | null = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new UsersApiError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new UsersApiError(
      (tr(data?.error as string) || tr(data?.message as string)) || translate(`Erreur ${response.status}`),
      response.status,
    );
  }
  return data as T;
}

export async function listUsers(params: ListUsersParams = {}): Promise<PaginatedUsers> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.role && params.role !== "tous") query.set("role", params.role.toUpperCase());
  if (params.statut && params.statut !== "tous") query.set("statut", params.statut.toUpperCase());
  if (params.volet && params.volet !== "tous") query.set("volet", params.volet.toUpperCase());
  if (params.search) query.set("search", params.search);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  const res = await request<ListUsersResponse>(`/admin/users?${query.toString()}`);

  const payload = res.data ?? (res as unknown as ListUsersResponse["data"]);
  const users = (payload.users ?? []).map((u: RawUser) => ({
    id: u.id,
    nom: u.nom,
    prenom: u.prenom ?? "",
    email: u.email,
    role: mapRole(u.role),
    roleBrut: (BACKEND_ROLES.includes(u.role as BackendRole) ? u.role : "ABONNE") as BackendRole,
    statut: mapStatut(u.statut),
    statutBrut: u.statut.toUpperCase() as BackendStatut,
    volet: u.volet ?? null,
    photoUrl: u.photoUrl ?? null,
    inscritLe: u.createdAt ?? new Date().toISOString(),
    derniereConnexion: u.derniereConnexion ?? null,
  })) satisfies AppUser[];

  return {
    users,
    total: payload.total ?? users.length,
    page: payload.page ?? params.page ?? 1,
    limit: payload.limit ?? params.limit ?? 20,
    totalPages: payload.totalPages ?? 1,
  };
}

export async function getUserDetail(userId: string): Promise<UserDetail> {
  const res = await request<{ success: boolean; data: UserDetail }>(`/admin/users/${userId}`);
  return res.data;
}

export async function createUser(payload: CreateUserPayload): Promise<UserDetail> {
  const res = await request<{ success: boolean; data: UserDetail }>(`/admin/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateUser(userId: string, payload: UpdateUserPayload): Promise<UserDetail> {
  const res = await request<{ success: boolean; data: UserDetail }>(`/admin/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteUser(userId: string): Promise<void> {
  await request<{ success: boolean }>(`/admin/users/${userId}`, {
    method: "DELETE",
  });
}

export async function getProfile(): Promise<UserProfile> {
  const res = await request<{ data?: UserProfile } | UserProfile>(`/user/me`);
  return "data" in (res as object) ? (res as { data: UserProfile }).data : (res as UserProfile);
}

export interface UpdateProfilePayload {
  email?: string;
  nom?: string;
  prenom?: string;
  pseudo?: string;
  telephone?: string;
  bio?: string;
  adresse?: string;
  dateNaissance?: string;
  photoUrl?: string;
  currentPassword?: string;
  newPassword?: string;
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
  const res = await request<{ data?: UserProfile } | UserProfile>(`/user/me`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return "data" in (res as object) ? (res as { data: UserProfile }).data : (res as UserProfile);
}
