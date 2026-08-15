// src/api/auth.ts
import { translate, tr } from "@/lib/i18n";

const API_URL = import.meta.env.VITE_API_URL;

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function mapRole(backendRole: string): "apprenant" | "mentor" | "formateur" | "admin" {
  switch (backendRole) {
    case "ADMIN":
      return "admin";
    case "FORMATEUR":
      return "formateur";
    case "MENTOR":
      return "mentor";
    case "ABONNE":
    case "PREMIUM":
    case "VIP":
    default:
      return "apprenant";
  }
}

export async function login(email: string, password: string) {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });
  } catch {
    throw new AuthError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new AuthError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new AuthError(tr(data?.error) || translate("Email ou mot de passe incorrect."), response.status);
  }

  // Normaliser le rôle avant de retourner
  data.data.user.role = mapRole(data.data.user.role);

  return data as {
    success: true;
    message: string;
    data: {
      user: {
        id: string;
        email: string;
        role: "apprenant" | "mentor" | "formateur" | "admin";
        statut: string;
        volet: string | null;
        nom: string;
        prenom: string;
        photoUrl: string | null;
      };
      accessToken: string;
      refreshToken: string;
      sessionId: string;
    };
  };
}

export async function logout(revokeAll = false) {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revokeAll }),
      credentials: "include",
    });
  } catch {
    // Continuer même si le serveur est injoignable
  }
  localStorage.removeItem("teach_user");
}

export const AuthApiError = AuthError;

interface RegisterPayload {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone: string;
  volet: string;
  adresse: string;
  cin?: string;
}

export async function registerUser(payload: RegisterPayload) {
  const bodyPayload = {
    ...payload,
    cin: payload.cin?.trim() || undefined,
  };

  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyPayload),
      credentials: "include",
    });
  } catch {
    throw new AuthError(translate("Impossible de contacter le serveur. Vérifie ta connexion."));
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new AuthError(translate("Réponse invalide du serveur."));
  }

  if (!response.ok) {
    throw new AuthError(tr(data?.error) || translate("Erreur lors de la création du compte."), response.status);
  }

  if (data?.data?.user?.role) {
    data.data.user.role = mapRole(data.data.user.role);
  }

  return data as {
    success: true;
    message: string;
    data: {
      user: {
        id: string;
        email: string;
        role: "apprenant" | "mentor" | "formateur" | "admin";
        statut: string;
        volet: string | null;
        nom: string;
        prenom: string;
        photoUrl?: string | null;
      };
      accessToken: string;
      refreshToken: string;
      sessionId: string;
    };
  };
}
