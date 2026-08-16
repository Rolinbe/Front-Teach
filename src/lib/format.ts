import { isLocaleMg } from "@/lib/i18n";

const MOIS_MG = [
  "Janoary",
  "Febroary",
  "Martsa",
  "Aprily",
  "Mey",
  "Jona",
  "Jolay",
  "Aogositra",
  "Septambra",
  "Oktobra",
  "Novambra",
  "Desambra",
];

function moisMg(n: number): string {
  return MOIS_MG[n];
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatFCFA(n: number): string {
  return n.toLocaleString("fr-FR") + " FCFA";
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isLocaleMg()) {
    return `${pad(d.getDate())} ${moisMg(d.getMonth())} ${d.getFullYear()}`;
  }
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (isLocaleMg()) {
    return `${pad(d.getDate())} ${moisMg(d.getMonth())} ${d.getFullYear()} à ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}
