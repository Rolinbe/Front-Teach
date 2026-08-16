import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, FileDown } from "lucide-react";
import { getSupportPdfInfo } from "@/api/cours";
import { useI18n } from "@/lib/i18n";

// Affiche un PDF sous forme d'images de pages (Cloudinary pg_N).
// Le plan Free de Cloudinary bloque la livraison des octets PDF bruts,
// mais autorise le rendu des pages en images (ex: .../pdf -> .../pdf.jpg).

function pdfPageUrl(url: string, page: number) {
  const base = page <= 1 ? url : url.replace(/\/upload\//, `/upload/pg_${page}/`);
  return base.replace(/\.pdf$/i, ".jpg");
}

export function PdfPreview({
  supportId,
  url,
  titre,
}: {
  supportId?: string;
  url: string;
  titre: string;
}) {
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [broken, setBroken] = useState(false);
  const [endReached, setEndReached] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    let cancelled = false;
    setPageCount(null);
    setPage(1);
    setBroken(false);
    setEndReached(false);

    if (!supportId) return;
    getSupportPdfInfo(supportId)
      .then((res) => {
        if (!cancelled) setPageCount(Math.max(1, res.pageCount || 1));
      })
      .catch(() => {
        // Nombre de pages inconnu : la fin du document est détectée au clic suivant.
      });

    return () => {
      cancelled = true;
    };
  }, [supportId, url]);

  const canPrev = page > 1;
  const canNext = endReached ? false : pageCount === null ? true : page < pageCount;

  const goNext = () => {
    setBroken(false);
    setPage((p) => p + 1);
  };

  const goPrev = () => {
    setEndReached(false);
    setBroken(false);
    setPage((p) => p - 1);
  };

  return (
    <div className="space-y-3">
      <div className="flex min-h-[40vh] items-center justify-center rounded-lg border bg-muted/20 p-3">
        {broken ? (
          <div className="py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {t("Impossible d'afficher ce PDF dans le navigateur.")}
            </p>
          </div>
        ) : (
          <img
            key={page}
            src={pdfPageUrl(url, page)}
            alt={`${t(titre)} — ${t("page")} ${page}`}
            onError={() => {
              if (page <= 1) {
                setBroken(true);
                return;
              }
              setEndReached(true);
              setPage((p) => p - 1);
            }}
            className="max-h-[65vh] w-auto max-w-full rounded shadow"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={!canPrev} onClick={goPrev}>
            <ArrowLeft className="h-4 w-4" /> {t("Précédent")}
          </Button>
          <span className="min-w-[6rem] text-center text-xs text-muted-foreground">
            {pageCount !== null
              ? `${t("Page")} ${page} / ${pageCount}`
              : `${t("Page")} ${page}`}
            {endReached && t(" — fin du document")}
          </span>
          <Button size="sm" variant="outline" disabled={!canNext} onClick={goNext}>
            {t("Suivant")} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <a href={url} target="_blank" rel="noopener noreferrer">
          <Button size="sm" variant="ghost" className="gap-1.5">
            <FileDown className="h-4 w-4" /> {t("Ouvrir le PDF original")}
          </Button>
        </a>
      </div>
    </div>
  );
}
