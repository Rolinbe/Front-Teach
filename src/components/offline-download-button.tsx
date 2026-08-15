import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import type { Support } from "@/api/cours";
import {
  getOfflineSupport,
  isOfflineDownloadable,
  removeOfflineSupport,
  saveOfflineSupport,
} from "@/lib/offline";

interface OfflineDownloadButtonProps {
  support: Support;
  coursId?: string | null;
  coursTitre?: string | null;
  moduleTitre?: string | null;
  formationTitre?: string | null;
  size?: "sm" | "default" | "icon";
  variant?: "outline" | "ghost" | "default";
  showLabel?: boolean;
}

export function OfflineDownloadButton({
  support,
  coursId,
  coursTitre,
  moduleTitre,
  formationTitre,
  size = "sm",
  variant = "outline",
  showLabel = true,
}: OfflineDownloadButtonProps) {
  const { t } = useI18n();
  const downloadable = isOfflineDownloadable(support.type);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!downloadable) return;
    let mounted = true;
    getOfflineSupport(support.id)
      .then((rec) => {
        if (mounted) setSaved(Boolean(rec));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [support.id, downloadable]);

  if (!downloadable) return null;

  const handleDownload = async () => {
    if (saved) {
      try {
        await removeOfflineSupport(support.id);
        setSaved(false);
        toast.success(t("Contenu retiré de l'accès hors-ligne."));
      } catch {
        toast.error(t("Impossible de retirer ce contenu."));
      }
      return;
    }

    if (!support.urlFichier) {
      toast.error(t("Ce support n'a pas de fichier téléchargeable."));
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(support.urlFichier);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      await saveOfflineSupport({
        supportId: support.id,
        titre: support.titre,
        type: support.type,
        mimeType: support.mimeType,
        tailleMo: support.tailleMo,
        coursId: coursId ?? null,
        coursTitre: coursTitre ?? null,
        moduleTitre: moduleTitre ?? null,
        formationTitre: formationTitre ?? null,
        urlFichier: support.urlFichier,
        blob,
      });
      setSaved(true);
      toast.success(t("Contenu téléchargé. Il sera accessible hors-ligne."));
    } catch {
      toast.error(t("Téléchargement impossible. Vérifie ta connexion."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button size={size} variant={variant} onClick={handleDownload} disabled={busy}>
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : saved ? (
        <>
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          {showLabel && <span>{t("Hors-ligne")}</span>}
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" />
          {showLabel && <span>{t("Télécharger")}</span>}
        </>
      )}
    </Button>
  );
}
