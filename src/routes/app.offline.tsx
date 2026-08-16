import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileText,
  FileDown,
  Trash2,
  WifiOff,
  Wifi,
  Loader2,
  ExternalLink,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import {
  listOfflineSupports,
  removeOfflineSupport,
  blobToObjectUrl,
  type OfflineSupportRecord,
} from "@/lib/offline";

export const Route = createFileRoute("/app/offline")({
  head: () => ({ meta: [{ title: `${translate("Accès hors-ligne")} — Teach` }] }),
  component: AccesHorsLigne,
});

function typeLabel(type: string | undefined): string {
  switch ((type ?? "").toUpperCase()) {
    case "TEXTE":
      return "Texte";
    case "PDF":
      return "PDF";
    default:
      return type ?? "Document";
  }
}

function formatTaille(octets: number): string {
  if (!octets) return "—";
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(1)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
}

function AccesHorsLigne() {
  const { t } = useI18n();
  const [supports, setSupports] = useState<OfflineSupportRecord[] | null>(null);
  const [online, setOnline] = useState<boolean>(navigator.onLine);

  const load = async () => {
    try {
      setSupports(await listOfflineSupports());
    } catch {
      setSupports([]);
    }
  };

  useEffect(() => {
    load();
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleOpen = (record: OfflineSupportRecord) => {
    const url = blobToObjectUrl(record.blob);
    window.open(url, "_blank");
  };

  const handleRemove = async (supportId: string) => {
    try {
      await removeOfflineSupport(supportId);
      setSupports((prev) => (prev ?? []).filter((s) => s.supportId !== supportId));
      toast.success(t("Contenu retiré de l'accès hors-ligne."));
    } catch {
      toast.error(t("Impossible de retirer ce contenu."));
    }
  };

  const totalTaille = (supports ?? []).reduce((acc, s) => acc + s.tailleOctets, 0);

  return (
    <>
      <PageHeader
        titre={t("Accès hors-ligne")}
        description={t("Tes supports téléchargés restent consultables sans connexion internet.")}
      />

      <Card className="mb-4 border-primary/30 bg-primary/5">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-3">
            {online ? (
              <Wifi className="h-5 w-5 text-emerald-600" />
            ) : (
              <WifiOff className="h-5 w-5 text-amber-600" />
            )}
            <div>
              <p className="font-medium">
                {online ? t("Connecté à internet") : t("Mode hors-ligne actif")}
              </p>
              <p className="text-sm text-muted-foreground">
                {supports === null
                  ? t("Chargement...")
                  : supports.length === 0
                    ? t("Aucun contenu téléchargé pour le moment.")
                    : `${supports.length} contenu${supports.length > 1 ? "s" : ""} disponible${supports.length > 1 ? "s" : ""} • ${formatTaille(totalTaille)}`}
              </p>
            </div>
          </div>
          {supports !== null && supports.length > 0 && (
            <Button asChild size="sm" variant="outline">
              <a href="/app/formations" className="gap-1.5">
                <FolderOpen className="h-4 w-4" /> {t("Parcourir les formations")}
              </a>
            </Button>
          )}
        </CardContent>
      </Card>

      {supports === null && (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement des contenus...")}
        </div>
      )}

      {supports !== null && supports.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <FileText className="h-10 w-10 text-muted-foreground" />
            <p className="font-medium">{t("Aucun contenu hors-ligne")}</p>
            <p className="max-w-md text-sm text-muted-foreground">
              {t("Ouvre une formation puis appuie sur «\u00A0Télécharger\u00A0» à côté d'un support (texte ou PDF) pour le garder sur ton appareil.")}
            </p>
            <Button asChild size="sm">
              <a href="/app/formations">{t("Voir les formations")}</a>
            </Button>
          </CardContent>
        </Card>
      )}

      {supports !== null && supports.length > 0 && (
        <div className="space-y-2">
          {supports.map((s) => (
            <Card key={s.supportId}>
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                  {s.type?.toUpperCase() === "PDF" ? (
                    <FileDown className="h-5 w-5" />
                  ) : (
                    <FileText className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t(s.titre)}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-xs">
                      {t(typeLabel(s.type))}
                    </Badge>
                    <span>{formatTaille(s.tailleOctets)}</span>
                    {s.formationTitre && <span>• {t(s.formationTitre)}</span>}
                    {s.coursTitre && <span>• {t(s.coursTitre)}</span>}
                    <span>{t("• ajouté le")} {formatDate(s.savedAt)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleOpen(s)}>
                    <ExternalLink className="h-4 w-4" /> {t("Ouvrir")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleRemove(s.supportId)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
