import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { translate, useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listFormations, Formation } from "@/api/formations";
import { enrollToFormation } from "@/api/enrollments";
import { BookOpen, Clock, Loader2, PlayCircle, User } from "lucide-react";

export const Route = createFileRoute("/app/formations/")({
  head: () => ({ meta: [{ title: `${translate("Formations")} — Teach` }] }),
  component: FormationsList,
});

function FormationsList() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [volet, setVolet] = useState<string>("tous");
  const [niveau, setNiveau] = useState<string>("tous");

  const [formations, setFormations] = useState<Formation[]>([]);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(12);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const navigate = useNavigate();

  async function handleAccess(f: Formation) {
    setBusyId(f.id);
    try {
      await enrollToFormation({ formationId: f.id });
      toast.success(t("Inscription réussie. Bienvenue dans la formation !"));
      navigate({ to: "/app/formations/$id", params: { id: f.id } });
    } catch (err: any) {
      const msg = err?.message || t("Impossible de vous inscrire à cette formation.");
      if (msg.toLowerCase().includes("déjà inscrit")) {
        toast.info(t("Vous êtes déjà inscrit à cette formation."));
        navigate({ to: "/app/formations/$id", params: { id: f.id } });
      } else {
        toast.error(msg);
      }
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    let mounted = true;
    async function fetch() {
      setLoading(true);
      setError(null);
      try {
        const params = {
          page,
          limit,
          search: q || undefined,
          volet: volet !== "tous" ? volet : undefined,
          niveau: niveau !== "tous" ? niveau : undefined,
        } as any;

        const resp = await listFormations(params);
        if (!mounted) return;
        setFormations(resp.data ?? resp.data);
        setTotalPages(resp.totalPages ?? Math.max(1, Math.ceil((resp.total ?? 0) / limit)));
      } catch (err: any) {
        setError(err.message || t("Erreur lors du chargement des formations."));
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetch();
    return () => {
      mounted = false;
    };
  }, [page, limit, q, volet, niveau]);

  const filtered = formations.filter(
    (f) =>
      (volet === "tous" || String(f.volet) === volet) &&
      (niveau === "tous" || String(f.niveau) === niveau) &&
      f.titre.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <PageHeader titre={t("Catalogue de formations")} description={t("Nouveaux contenus ajoutés chaque semaine.")} />
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-4">
          <Input
            placeholder={t("Rechercher…")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-xs"
          />
          <Select value={volet} onValueChange={setVolet}>
            <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder={t("Volet")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">{t("Tous les volets")}</SelectItem>
              <SelectItem value="FREELANCE">{t("Freelance")}</SelectItem>
              <SelectItem value="BUSINESS">{t("Business")}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={niveau} onValueChange={setNiveau}>
            <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder={t("Niveau")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">{t("Tous niveaux")}</SelectItem>
              <SelectItem value="DEBUTANT">{t("Débutant")}</SelectItem>
              <SelectItem value="INTERMEDIAIRE">{t("Intermédiaire")}</SelectItem>
              <SelectItem value="AVANCE">{t("Avancé")}</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading && <p className="text-center py-8">{t("Chargement des formations…")}</p>}
      {error && <p className="text-center py-8 text-destructive">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((f) => (
          <Card key={f.id} className="flex h-full flex-col transition-colors hover:border-primary/40">
            <CardContent className="flex flex-1 flex-col space-y-3 p-5">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{String(f.volet)}</Badge>
                <Badge variant="outline">{t(String(f.niveau))}</Badge>
              </div>
              <Link to="/app/formations/$id" params={{ id: f.id }} className="block">
                <h3 className="font-semibold leading-snug">{t(f.titre)}</h3>
              </Link>
              <p className="line-clamp-2 text-sm text-muted-foreground">{t(f.description)}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {f.nombreModules ?? "—"} {t("modules")}</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {f.dureeEstimee ?? "—"} min</span>
                <span className="flex items-center gap-1"><User className="h-3 w-3" /> {f.totalInscrits ?? 0} {t("inscrits")}</span>
              </div>
              <div className="mt-auto pt-2">
                <Button
                  size="sm"
                  className="w-full"
                  disabled={busyId === f.id}
                  onClick={() => handleAccess(f)}
                >
                  {busyId === f.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <PlayCircle className="h-4 w-4" />
                  )}
                  {t("Accéder")}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filtered.length === 0 && !loading && (
        <p className="text-center text-sm text-muted-foreground">{t("Aucune formation ne correspond.")}</p>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 py-6">
          <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn">{t("Préc.")}</button>
          <span>{t("Page")} {page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="btn">{t("Suiv.")}</button>
        </div>
      )}
    </>
  );
}
