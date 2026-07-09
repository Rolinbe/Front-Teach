// src/api/users.ts
const API_URL = import.meta.env.VITE_API_URL;

export class UsersApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = "UsersApiError";
  }
}

export type UserRole = "apprenant" | "mentor" | "admin";
export type UserStatut = "actif" | "inactif";

export interface AppUser {
  id: string;
  nom: string;
  email: string;
  role: UserRole;
  statut: UserStatut;
  inscritLe: string;
}

function mapRole(backendRole: string): UserRole {
  switch (backendRole) {
    case "ADMIN":
      return "admin";
    case "MENTOR":
    case "FORMATEUR":
      return "mentor";
    case "ABONNE":
    case "PREMIUM":
    case "VIP":
    default:
      return "apprenant";
  }
}

function mapStatut(backendStatut: string): UserStatut {
  return backendStatut === "ACTIF" || backendStatut === "ACTIVE" ? "actif" : "inactif";
}

interface RawUser {
  id: string;
  nom: string;
  prenom?: string;
  email: string;
  role: string;
  statut: string;
  createdAt: string;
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

export async function listUsers(params?: {
  page?: number;
  limit?: number;
  role?: string;
  search?: string;
}): Promise<AppUser[]> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.role && params.role !== "tous") query.set("role", params.role);
  if (params?.search) query.set("search", params.search);

  let response: Response;
  try {
    response = await fetch(`${API_URL}/admin/users?${query.toString()}`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new UsersApiError("Impossible de contacter le serveur. Vérifie ta connexion.");
  }

  let data: ListUsersResponse | any;
  try {
    data = await response.json();
  } catch {
    throw new UsersApiError("Réponse invalide du serveur.");
  }

  console.log("RAW /admin/users response:", response.status, data);
  console.log("Premier user brut:", JSON.stringify(data.users?.[0], null, 2));
  
  if (!response.ok) {
    throw new UsersApiError(
      data?.error || "Erreur lors de la récupération des utilisateurs.",
      response.status
    );
  }

  const payload = data?.data ?? data;

  if (!payload?.users) {
    throw new UsersApiError("Format de réponse inattendu du serveur.");
  }

  return payload.users.map((u: RawUser) => ({
    id: u.id,
    nom: u.prenom ? `${u.prenom} ${u.nom}` : u.nom,
    email: u.email,
    role: mapRole(u.role),
    statut: mapStatut(u.statut),
    inscritLe: u.createdAt,
  }));

  // return data.data.users.map((u: RawUser) => ({
  //   id: u.id,
  //   nom: u.prenom ? `${u.prenom} ${u.nom}` : u.nom,
  //   email: u.email,
  //   role: mapRole(u.role),
  //   statut: mapStatut(u.statut),
  //   inscritLe: u.createdAt,
  // }));
}
