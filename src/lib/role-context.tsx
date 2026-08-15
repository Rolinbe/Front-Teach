import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import type { Role } from "./mock/data";
import { translate } from "@/lib/i18n";

interface User {
  id: string;
  email: string;
  role: Role;
  nom: string;
  prenom: string;
  volet: string | null;
  statut: string;
  photoUrl?: string | null;
}

interface RoleCtx {
  role: Role;
  user: User | null;
  setUser: (u: User) => void;
  clearUser: () => void;
  userName: string;
  authError: string | null;
  setAuthError: (error: string | null) => void;
}

const Ctx = createContext<RoleCtx | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Lecture du localStorage uniquement côté client, après le premier render
  useEffect(() => {
    try {
      const saved = localStorage.getItem("teach_user");
      if (saved) setUserState(JSON.parse(saved));
    } catch (err) {
      console.warn("Impossible de restaurer la session :", err);
    }
  }, []);

  const setUser = (u: User) => {
    try {
      setUserState(u);
      localStorage.setItem("teach_user", JSON.stringify(u));
      setAuthError(null); // efface une éventuelle erreur précédente
    } catch (err) {
      console.error("Erreur lors de la sauvegarde de l'utilisateur :", err);
      setAuthError(translate("Erreur technique, veuillez réessayer."));
      // On peut aussi lever l'erreur pour que l'appelant la traite
      throw err;
    }
  };

  const clearUser = () => {
    try {
      setUserState(null);
      localStorage.removeItem("teach_user");
      setAuthError(null);
    } catch (err) {
      console.error("Erreur lors de la suppression de l'utilisateur :", err);
      setAuthError(translate("Erreur lors de la déconnexion."));
      throw err;
    }
  };

  const role: Role = user?.role ?? "apprenant";
  const userName = user ? `${user.prenom} ${user.nom}` : translate("Invité");

  return (
    <Ctx.Provider value={{ role, user, setUser, clearUser, userName, authError, setAuthError }}>
      {children}
    </Ctx.Provider>
  );
}

export function useRole() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRole must be used inside RoleProvider");
  return ctx;
}
