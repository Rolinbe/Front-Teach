// src/api/i18n.ts
import { apiFetch } from "./fetch-client";

export type Locale = "FR" | "MG";

export interface TraductionsData {
  locale: Locale;
  version: string;
  traductions: Record<string, string>;
}

export async function fetchTraductions(locale: Locale): Promise<TraductionsData> {
  const response = await apiFetch(`/i18n?locale=${encodeURIComponent(locale)}`, {
    method: "GET",
  });
  const data = (await response.json()) as { data?: TraductionsData };
  return (
    data?.data ?? {
      locale,
      version: "1.0.0",
      traductions: {},
    }
  );
}
