import { createFileRoute } from "@tanstack/react-router";
import { FormationsPage } from "@/components/formateur/formations-page";

export const Route = createFileRoute("/app/formateur/formations")({
  head: () => ({ meta: [{ title: "Mes formations — Espace formateur" }] }),
  component: FormationsPage,
});
