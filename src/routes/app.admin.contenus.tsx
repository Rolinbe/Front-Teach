import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DocumentPreviewDialog, typeIcon, typeLabel } from "@/components/document-preview";
import {
  listSupports,
  listFormationsSummary,
  type FormationSummary,
  type SupportWithContexte,
} from "@/api/cours";
import { toast } from "sonner";
import { translate, useI18n } from "@/lib/i18n";
import { useState, useEffect, useCallback } from "react";
import {
  Loader2,
  AlertCircle,
  Eye,
  ExternalLink,
  Clock,
  Gift,
  Lock,
  Search,
  FolderOpen,
} from "lucide-react";

export const Route = createFileRoute("/app/admin/contenus")({
  head: () => ({ meta: [{ title: `${translate("Documents")} — Admin Teach` }] }),
  component: DocumentsAdmin,
});

const TYPE_OPTIONS = [
  { value: "VIDEO", label: "Vidéo" },
  { value: "PDF", label: "PDF" },
  { value: "AUDIO", label: "Audio" },
  { value: "SLIDES", label: "Slides" },
  { value: "IMAGE", label: "Image" },
  { value: "TEXTE", label: "Texte" },
  { value: "EXERCICE_PRATIQUE", label: "Exercice" },
];

const STATUS_OPTIONS = [
  { value: "PUBLIE", label: "Publié" },
  { value: "BROUILLON", label: "Brouillon" },
  { value: "ARCHIVE", label: "Archivé" },
];

const TYPE_COLORS: Record<string, string> = {
  VIDEO: "text-blue-600",
  PDF: "text-red-600",
  AUDIO: "text-purple-600",
  SLIDES: "text-orange-600",
  IMAGE: "text-emerald-600",
  TEXTE: "text-slate-600",
  EXERCICE_PRATIQUE: "text-emerald-600",
};

const STATUS_BADGE: Record<string, string> = {
  PUBLIE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  BROUILLON: "bg-amber-50 text-amber-700 border-amber-200",
  ARCHIVE: "bg-slate-100 text-slate-600 border-slate-200",
};

const ACCESS_BADGE: Record<string, { label: string; cls: string }> = {
  FREE: { label: "Gratuit", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  PREMIUM: { label: "Premium", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  VIP: { label: "VIP", cls: "bg-purple-50 text-purple-700 border-purple-200" },
};

function formatSecondes(s: number | null) {
  if (!s) return null;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function DocumentsAdmin() {
  const { t } = useI18n();
  const [documents, setDocuments] = useState<SupportWithContexte[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [formationId, setFormationId] = useState<string>("");
  const [formations, setFormations] = useState<FormationSummary[]>([]);

  const [preview, setPreview] = useState<SupportWithContexte | null>(null);

  useEffect(() => {
    listFormationsSummary()
      .then(setFormations)
      .catch(() => toast.error(t("Impossible de charger les formations")));
  }, []);

  const load = useCallback(
    async (targetPage: number, reset: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await listSupports({
          type: type || undefined,
          status: status || undefined,
          formationId: formationId || undefined,
          search: search.trim() || undefined,
          page: targetPage,
          limit: 12,
        });
        setDocuments((prev) => (reset ? res.data : [...prev, ...res.data]));
        setPage(res.page);
        setHasNextPage(res.hasNextPage);
        setTotal(res.total);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : t("Erreur lors du chargement des documents");
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [type, status, formationId, search],
  );

  const applyFilters = useCallback(() => {
    setDocuments([]);
    load(1, true);
  }, [load]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  return (
    <>
      <PageHeader
        titre={t("Documents")}
        description={t("Consultez tous les documents (supports de cours) stockés sur la plateforme.")}
      />

      {/* ── Filtres ── */}
      <Card>
        <CardContent className="p-4">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters();
            }}
          >
            <div className="space-y-1.5 w-full min-w-0 flex-1 sm:min-w-[220px]">
              <Label>{t("Rechercher")}</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder={t("Titre du document...")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("Type")}</Label>
              <Select value={type} onValueChange={(v) => setType(v || "")}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder={t("Tous les types")} />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {t(o.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("Statut")}</Label>
              <Select value={status} onValueChange={(v) => setStatus(v || "")}>
                <SelectTrigger className="w-full sm:w-36">
                  <SelectValue placeholder={t("Tous")} />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {t(o.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("Formation")}</Label>
              <Select value={formationId} onValueChange={(v) => setFormationId(v || "")}>
                <SelectTrigger className="w-full sm:w-56">
                  <SelectValue placeholder={t("Toutes les formations")} />
                </SelectTrigger>
                <SelectContent>
                  {formations.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {t(f.titre)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button type="submit">{t("Filtrer")}</Button>
          </form>
        </CardContent>
      </Card>

      {/* ── Compteur ── */}
      {!loading && !error && (
        <p className="mt-4 text-xs text-muted-foreground">
          {total} document{total !== 1 ? "s" : ""} trouvé{total !== 1 ? "s" : ""}
        </p>
      )}

      {/* ── Liste ── */}
      {loading && documents.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement des documents...")}
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 py-8 text-destructive">
          <AlertCircle className="h-5 w-5" /> {t(error)}
        </div>
      ) : documents.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <FolderOpen className="h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">{t("Aucun document trouvé")}</p>
          <p className="text-xs text-muted-foreground/70 mt-1">
            {t("Modifiez les filtres ou ajoutez un support depuis la page Cours & Supports.")}
          </p>
        </div>
      ) : (
        <Card className="mt-4">
          <CardContent className="p-0">
            <ul className="divide-y">
              {documents.map((doc) => {
                const access = ACCESS_BADGE[doc.accessLevel] ?? { label: doc.accessLevel, cls: "" };
                const isPreviewable =
                  doc.type === "VIDEO" ||
                  doc.type === "AUDIO" ||
                  doc.type === "PDF" ||
                  doc.type === "IMAGE";
                return (
                  <li key={doc.id} className="flex flex-wrap items-center gap-4 p-4">
                    <span className={`shrink-0 ${TYPE_COLORS[doc.type] ?? "text-slate-600"}`}>
                      {typeIcon(doc.type, "h-5 w-5")}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t(doc.titre)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t(doc.contexte?.formation?.titre ?? t("Formation inconnue"))}
                        {doc.contexte?.module?.titre ? ` · ${t(doc.contexte.module.titre)}` : ""}
                        {doc.contexte?.cours?.titre ? ` · ${t(doc.contexte.cours.titre)}` : ""}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{t(typeLabel(doc.type))}</span>
                        {doc.dureeSecondes && (
                          <span className="flex items-center gap-0.5">
                            <Clock className="h-2.5 w-2.5" />
                            {formatSecondes(doc.dureeSecondes)}
                          </span>
                        )}
                        {doc.tailleMo && <span>{doc.tailleMo.toFixed(1)} Mo</span>}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge
                        variant="outline"
                        className={`text-xs capitalize ${STATUS_BADGE[doc.status ?? ""] ?? ""}`}
                      >
                        {(doc.status ?? "—").toLowerCase()}
                      </Badge>
                      <Badge variant="outline" className={`text-xs gap-1 ${access.cls}`}>
                        {doc.accessLevel === "FREE" ? (
                          <Gift className="h-2.5 w-2.5" />
                        ) : (
                          <Lock className="h-2.5 w-2.5" />
                        )}
                        {t(access.label)}
                      </Badge>
                      {isPreviewable ? (
                        <button
                          type="button"
                          title={t("Visualiser")}
                          onClick={() => setPreview(doc)}
                          className="ml-1 text-muted-foreground hover:text-primary transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      ) : (
                        <a
                          href={doc.urlFichier}
                          target="_blank"
                          rel="noreferrer"
                          title={t("Ouvrir le document")}
                          className="ml-1 text-muted-foreground hover:text-primary transition-colors"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* ── Charger plus ── */}
      {hasNextPage && !loading && (
        <div className="mt-4 text-center">
          <Button variant="outline" onClick={() => load(page + 1, false)}>
            {t("Charger plus")}
          </Button>
        </div>
      )}

      {loading && documents.length > 0 && (
        <div className="mt-4 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* ── Aperçu ── */}
      {preview && (
        <DocumentPreviewDialog
          open={!!preview}
          onOpenChange={(o) => !o && setPreview(null)}
          document={preview}
        />
      )}
    </>
  );
}
