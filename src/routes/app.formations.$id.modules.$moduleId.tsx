import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  listModules,
  listCoursByModule,
  getCoursDetail,
  type Module,
  type Cours,
  type CoursDetail,
  type Support,
} from "@/api/cours";
import {
  FileText,
  PlayCircle,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Lock,
  FileAudio,
  Presentation,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/formations/$id/modules/$moduleId")({
  head: () => ({ meta: [{ title: "Module — Teach" }] }),
  loader: ({ params }) => {
    return { id: params.id, moduleId: params.moduleId };
  },
  component: ModulePage,
  notFoundComponent: () => <p>Module introuvable.</p>,
});

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function iconForSupportType(type: string | undefined) {
  switch ((type || "").toUpperCase()) {
    case "VIDEO":
      return <PlayCircle className="h-4 w-4 text-primary" />;
    case "AUDIO":
      return <FileAudio className="h-4 w-4 text-primary" />;
    case "SLIDES":
      return <Presentation className="h-4 w-4 text-primary" />;
    default:
      return <FileText className="h-4 w-4 text-primary" />;
  }
}

function primarySupport(supports: Support[] | undefined): Support | null {
  if (!supports || supports.length === 0) return null;
  const video = supports.find((s) => (s.type || "").toUpperCase() === "VIDEO");
  return video ?? [...supports].sort((a, b) => a.ordre - b.ordre)[0];
}

// ─────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────

function ModulePage() {
  const { id, moduleId } = Route.useLoaderData() as { id: string; moduleId: string };

  const [module, setModule] = useState<Module | null>(null);
  const [coursList, setCoursList] = useState<CoursDetail[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const modules = await listModules(id);
        const mod = modules.find((m) => m.id === moduleId) ?? null;
        if (!mounted) return;
        if (!mod) throw new Error("Module introuvable.");
        setModule(mod);

        const cours = await listCoursByModule(moduleId);
        const details = await Promise.all(
          [...cours]
            .sort((a, b) => a.ordre - b.ordre)
            .map((c) => getCoursDetail(c.id).catch(() => null))
        );
        if (!mounted) return;

        const valid = details.filter((d): d is CoursDetail => d !== null);
        setCoursList(valid);
        setActiveId(valid[0]?.id ?? null);
      } catch (err: any) {
        if (mounted) setError(err.message || "Erreur lors du chargement du module.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [id, moduleId]);

  const active = coursList.find((c) => c.id === activeId) ?? null;
  const activeSupport = active ? primarySupport(active.supports) : null;
  const isLocked = active ? !active.estDebloque && !active.estGratuit : false;

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/app/formations/$id" params={{ id }}>
          <ArrowLeft className="mr-1 h-4 w-4" /> Retour à la formation
        </Link>
      </Button>

      <PageHeader titre={module?.titre ?? "Module"} description={(module as any)?.description} />

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Chargement du module...
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardContent className="space-y-4 p-5">
              {!active ? (
                <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
                  <p className="text-sm">Aucun cours dans ce module.</p>
                </div>
              ) : isLocked ? (
                <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
                  <div className="text-center">
                    <Lock className="mx-auto h-10 w-10" />
                    <p className="mt-2 text-sm">Ce cours nécessite un abonnement.</p>
                  </div>
                </div>
              ) : activeSupport && (activeSupport.type || "").toUpperCase() === "VIDEO" ? (
                <video
                  key={activeSupport.id}
                  src={activeSupport.urlFichier}
                  controls
                  className="aspect-video w-full rounded-lg bg-black"
                />
              ) : activeSupport ? (
                <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
                  <div className="text-center">
                    <FileText className="mx-auto h-12 w-12" />
                    <p className="mt-2 text-sm">{activeSupport.titre}</p>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="mt-3"
                    >
                      <a href={activeSupport.urlFichier} target="_blank" rel="noopener noreferrer">
                        Ouvrir le fichier
                      </a>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
                  <p className="text-sm">Aucun support disponible pour ce cours.</p>
                </div>
              )}

              {active && (
                <>
                  <div>
                    <h2 className="text-lg font-semibold">{active.titre}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Durée : {active.dureeMinutes} min
                    </p>
                    {active.description && (
                      <p className="mt-2 text-sm text-muted-foreground">{active.description}</p>
                    )}
                  </div>
                  <Button
                    disabled={isLocked}
                    onClick={() => {
                      setCompleted((prev) => ({ ...prev, [active.id]: true }));
                      toast.success("Leçon marquée comme complétée");
                    }}
                  >
                    <CheckCircle2 className="mr-1 h-4 w-4" /> Marquer comme terminée
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-2">
              <ul className="divide-y">
                {coursList.map((c) => {
                  const support = primarySupport(c.supports);
                  const locked = !c.estDebloque && !c.estGratuit;
                  return (
                    <li key={c.id}>
                      <button
                        onClick={() => setActiveId(c.id)}
                        className={`flex w-full items-center gap-2 px-3 py-3 text-left text-sm hover:bg-muted ${
                          c.id === activeId ? "bg-muted" : ""
                        }`}
                      >
                        {locked ? (
                          <Lock className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          iconForSupportType(support?.type)
                        )}
                        <span className="flex-1 truncate">{c.titre}</span>
                        {completed[c.id] && <Badge variant="secondary">Fait</Badge>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}