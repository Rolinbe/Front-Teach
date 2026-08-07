import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  listModules,
  listCoursByModule,
  getCoursDetail,
  listFormationsSummary,
  type FormationSummary,
  type Module,
  type CoursDetail,
  type Support,
} from "@/api/cours";
import {
  ArrowLeft,
  FileText,
  FileAudio,
  FileVideo,
  Presentation,
  PlayCircle,
  Clock,
  Eye,
  Lock,
  Gift,
  Loader2,
  AlertCircle,
  BookOpen,
} from "lucide-react";

export const Route = createFileRoute("/app/formations/$id")({
  head: () => ({ meta: [{ title: `Formation — Teach` }] }),
  loader: ({ params }) => {
    return { id: params.id };
  },
  component: FormationDetail,
  notFoundComponent: () => <p>Formation introuvable.</p>,
});

// ─────────────────────────────────────────────
// CONFIG UI (même logique que côté admin)
// ─────────────────────────────────────────────

const TYPE_SUPPORT_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> =
  {
    VIDEO: { label: "Vidéo", icon: <FileVideo className="h-4 w-4" />, color: "text-blue-600" },
    PDF: { label: "PDF", icon: <FileText className="h-4 w-4" />, color: "text-red-600" },
    AUDIO: { label: "Audio", icon: <FileAudio className="h-4 w-4" />, color: "text-purple-600" },
    SLIDES: {
      label: "Slides",
      icon: <Presentation className="h-4 w-4" />,
      color: "text-orange-600",
    },
    TEXTE: { label: "Texte", icon: <FileText className="h-4 w-4" />, color: "text-slate-600" },
    EXERCICE_PRATIQUE: {
      label: "Exercice",
      icon: <FileText className="h-4 w-4" />,
      color: "text-emerald-600",
    },
  };

const ACCESS_LEVEL_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> =
  {
    FREE: {
      label: "Gratuit",
      icon: <Gift className="h-3 w-3" />,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    PREMIUM: {
      label: "Premium",
      icon: <Lock className="h-3 w-3" />,
      color: "bg-amber-50 text-amber-700 border-amber-200",
    },
    VIP: {
      label: "VIP",
      icon: <Lock className="h-3 w-3" />,
      color: "bg-purple-50 text-purple-700 border-purple-200",
    },
  };

function formatSecondes(s: number | null) {
  if (!s) return null;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function formatDuree(minutes: number) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? m : ""}` : `${m}min`;
}

// ─────────────────────────────────────────────
// DIALOG : Aperçu vidéo
// ─────────────────────────────────────────────

function VideoPreviewDialog({
  open,
  onOpenChange,
  support,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  support: Support;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{support.titre}</DialogTitle>
          {support.description && <DialogDescription>{support.description}</DialogDescription>}
        </DialogHeader>
        <video src={support.urlFichier} controls autoPlay className="w-full rounded-md bg-black" />
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT : Carte support (lecture apprenant)
// ─────────────────────────────────────────────

function SupportRow({ support, locked }: { support: Support; locked: boolean }) {
  const [previewOpen, setPreviewOpen] = useState(false);

  const cfg = TYPE_SUPPORT_CONFIG[support.type?.toUpperCase()] ?? {
    label: support.type,
    icon: <FileText className="h-4 w-4" />,
    color: "text-slate-600",
  };
  const accessCfg = ACCESS_LEVEL_CONFIG[support.accessLevel] ?? {
    label: support.accessLevel,
    icon: null,
    color: "",
  };

  const isVideo = support.type?.toUpperCase() === "VIDEO";
  const canPlay = isVideo && !locked;

  return (
    <>
      <div className="flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2">
        <span className={`shrink-0 ${cfg.color}`}>{cfg.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{support.titre}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground">{cfg.label}</span>
            {support.dureeSecondes && (
              <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                <Clock className="h-2.5 w-2.5" />
                {formatSecondes(support.dureeSecondes)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {locked ? (
            <span title="Verrouillé" className="text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
            </span>
          ) : canPlay ? (
            <button
              type="button"
              title="Lire la vidéo"
              onClick={() => setPreviewOpen(true)}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          ) : !isVideo ? (
            <a
              href={support.urlFichier}
              target="_blank"
              rel="noopener noreferrer"
              title="Ouvrir le fichier"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
            </a>
          ) : null}
          <Badge variant="outline" className={`text-xs gap-1 ${accessCfg.color}`}>
            {accessCfg.icon}
            {accessCfg.label}
          </Badge>
        </div>
      </div>

      {canPlay && (
        <VideoPreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} support={support} />
      )}
    </>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT : Ligne cours + ses supports
// ─────────────────────────────────────────────

function CoursRow({ cours }: { cours: CoursDetail }) {
  const locked = !cours.estDebloque && !cours.estGratuit;

  return (
    <div className="p-3">
      <div className="flex items-center gap-2 mb-2">
        {locked ? (
          <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <PlayCircle className="h-4 w-4 text-primary shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{cours.titre}</p>
          {cours.resume && <p className="text-xs text-muted-foreground truncate">{cours.resume}</p>}
        </div>
        <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
          <Clock className="h-3 w-3" />
          {formatDuree(cours.dureeMinutes)}
        </span>
        {cours.estGratuit && (
          <Badge
            variant="outline"
            className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 shrink-0"
          >
            <Gift className="h-2.5 w-2.5" /> Gratuit
          </Badge>
        )}
      </div>

      {cours.supports && cours.supports.length > 0 ? (
        <div className="space-y-1.5 pl-6">
          {[...cours.supports]
            .sort((a, b) => a.ordre - b.ordre)
            .map((s) => (
              <SupportRow key={s.id} support={s} locked={locked} />
            ))}
        </div>
      ) : (
        <p className="pl-6 text-xs text-muted-foreground">Aucun support attaché.</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE PRINCIPALE
// ─────────────────────────────────────────────

function FormationDetail() {
  const { id } = Route.useLoaderData() as { id: string };

  const isModuleChild = Boolean(
    useMatch({
      from: "/app/formations/$id/modules/$moduleId",
      shouldThrow: false,
    }),
  );

  const [formation, setFormation] = useState<FormationSummary | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [coursByModule, setCoursByModule] = useState<Record<string, CoursDetail[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isModuleChild) return;
    let mounted = true;

    async function fetchAll() {
      setLoading(true);
      setError(null);
      try {
        const summaries = await listFormationsSummary();
        const found = summaries.find((s) => s.id === id) ?? null;
        if (!mounted) return;
        setFormation(found);

        const mods = await listModules(id);
        if (!mounted) return;
        setModules(mods);

        const entries = await Promise.all(
          mods.map(async (m) => {
            try {
              const cours = await listCoursByModule(m.id);
              const details = await Promise.all(
                [...cours]
                  .sort((a, b) => a.ordre - b.ordre)
                  .map((c) => getCoursDetail(c.id).catch(() => null)),
              );
              return [m.id, details.filter((d): d is CoursDetail => d !== null)] as const;
            } catch {
              return [m.id, []] as const;
            }
          }),
        );

        if (!mounted) return;
        setCoursByModule(Object.fromEntries(entries));
      } catch (err: unknown) {
        if (mounted)
          setError(err instanceof Error ? err.message : "Erreur lors du chargement des modules.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchAll();
    return () => {
      mounted = false;
    };
  }, [id, isModuleChild]);

  if (isModuleChild) {
    return <Outlet />;
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/app/formations">
          <ArrowLeft className="mr-1 h-4 w-4" /> Retour aux formations
        </Link>
      </Button>

      <PageHeader
        titre={formation?.titre ?? "Formation"}
        description={formation ? `${formation.volet ?? ""} • ${formation.niveau ?? ""}` : undefined}
      />

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Chargement...
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <Card>
          <CardContent className="p-2">
            <Accordion type="multiple" defaultValue={modules[0] ? [modules[0].id] : []}>
              {modules.map((module, i) => {
                const cours = coursByModule[module.id] ?? [];
                return (
                  <AccordionItem key={module.id} value={module.id}>
                    <AccordionTrigger className="px-3">
                      <div className="flex flex-1 items-center justify-between gap-3 pr-3">
                        <span className="font-medium">
                          Module {i + 1} — {module.titre}
                        </span>
                        <span className="text-xs text-muted-foreground">{cours.length} cours</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-3">
                      <div className="mb-3 flex justify-end">
                        <Button asChild size="sm" variant="outline">
                          <Link
                            to="/app/formations/$id/modules/$moduleId"
                            params={{ id, moduleId: module.id }}
                          >
                            <BookOpen className="mr-1 h-4 w-4" /> Lire ce module
                          </Link>
                        </Button>
                      </div>
                      {cours.length === 0 ? (
                        <p className="py-3 text-sm text-muted-foreground">
                          Aucun cours dans ce module.
                        </p>
                      ) : (
                        <div className="divide-y rounded-md border">
                          {cours.map((c) => (
                            <CoursRow key={c.id} cours={c} />
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </>
  );
}
