// src/lib/i18n.tsx
// Contexte de traduction Français / Malagasy (US-023).
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { fetchTraductions, type Locale } from "@/api/i18n";

const LOCALE_KEY = "teach_locale";

interface I18nCtx {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (cle: string) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

let currentTraductions: Record<string, string> = {};
let currentLocale: Locale = "FR";

export function isLocaleMg(): boolean {
  return currentLocale === "MG";
}

// Promeut récursivement les champs de traduction malgache (ex. `titreMg`)
// vers leur champ de base (`titre`) quand la locale active est MG.
// Les objets sans champ `*Mg` (ou en locale FR) sont renvoyés inchangés.
export function mg<T>(input: T): T {
  if (!isLocaleMg()) return input;
  if (Array.isArray(input)) {
    return input.map((item) => mg(item)) as T;
  }
  if (input !== null && typeof input === "object") {
    const record = input as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(record)) {
      result[key] = mg(record[key]);
    }
    for (const key of Object.keys(result)) {
      if (key.endsWith("Mg") && key.length > 2) {
        const base = key.slice(0, -2);
        const valeur = result[key];
        if (typeof valeur === "string" && valeur.trim().length > 0 && base in result) {
          result[base] = valeur;
        }
      }
    }
    return result as T;
  }
  return input;
}

function lookup(cle: string, source: Record<string, string>): string {
  const hit = source[cle];
  if (hit !== undefined) return hit;
  const m = /^Erreur (\d+)$/.exec(cle);
  if (m) {
    const modele = source["Erreur ${response.status}"];
    if (modele !== undefined) return modele.replace("${response.status}", m[1]);
  }
  return cle;
}

export function translate(cle: string): string {
  return lookup(cle, currentTraductions);
}

export function tr(cle: string | undefined | null): string | undefined {
  return cle ? lookup(cle, currentTraductions) : undefined;
}

function readLocale(): Locale {
  if (typeof window === "undefined") return "FR";
  try {
    return window.localStorage.getItem(LOCALE_KEY) === "MG" ? "MG" : "FR";
  } catch {
    return "FR";
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readLocale);
  const [traductions, setTraductions] = useState<Record<string, string>>({});

  useEffect(() => {
    currentLocale = locale;
    if (locale === "FR") {
      setTraductions({});
      currentTraductions = {};
      return;
    }
    let cancelled = false;
    fetchTraductions(locale)
      .then((data) => {
        if (!cancelled) {
          setTraductions(data.traductions);
          currentTraductions = data.traductions;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTraductions({});
          currentTraductions = {};
        }
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const setLocale = (l: Locale) => {
    try {
      window.localStorage.setItem(LOCALE_KEY, l);
    } catch {
      // stockage indisponible : on garde la locale en mémoire
    }
    setLocaleState(l);
  };

  const t = (cle: string) => lookup(cle, traductions);

  return <Ctx.Provider value={{ locale, setLocale, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
