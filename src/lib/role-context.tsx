import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Role } from "./mock/data";

interface RoleCtx {
  role: Role;
  setRole: (r: Role) => void;
  userName: string;
}

const Ctx = createContext<RoleCtx | null>(null);

const NAMES: Record<Role, string> = {
  apprenant: "Aïcha Diallo",
  mentor: "Sékou Camara",
  admin: "Admin Teach",
};

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>("apprenant");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("teach_role") : null;
    if (saved === "apprenant" || saved === "mentor" || saved === "admin") {
      setRoleState(saved);
    }
  }, []);

  const setRole = (r: Role) => {
    setRoleState(r);
    if (typeof window !== "undefined") localStorage.setItem("teach_role", r);
  };

  return <Ctx.Provider value={{ role, setRole, userName: NAMES[role] }}>{children}</Ctx.Provider>;
}

export function useRole() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRole must be used inside RoleProvider");
  return ctx;
}
