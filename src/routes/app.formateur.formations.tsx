import { createFileRoute } from "@tanstack/react-router";
import { FormationsPage } from "@/components/formateur/formations-page";
import { translate } from "@/lib/i18n";

export const Route = createFileRoute("/app/formateur/formations")({
  head: () => ({ meta: [{ title: `${translate("Mes formations")} — ${translate("Espace formateur")}` }] }),
  component: FormationsPage,
});
