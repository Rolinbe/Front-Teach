import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { listModules, listCoursByModule, listFormationsSummary, FormationSummary } from "@/api/cours";
import { ArrowRight, FileText, PlayCircle } from "lucide-react";

export const Route = createFileRoute("/app/formations/$id")({
  head: ({ params }) => ({ meta: [{ title: `Formation — Teach` }] }),
  loader: ({ params }) => {
    return { id: params.id };
  },
  component: FormationDetail,
  notFoundComponent: () => <p>Formation introuvable.</p>,
});

function FormationDetail() {
  const { id } = Route.useLoaderData() as { id: string };

  const [formation, setFormation] = useState<FormationSummary | null>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState<string | null>(null);

  useEffect(() => {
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

        // For each module, fetch its cours (to get supports)
        const withCours = await Promise.all(
          mods.map(async (m: any) => {
            try {
              const cours = await listCoursByModule(m.id);
              return { module: m, cours };
            } catch (e) {
              return { module: m, cours: [] };
            }
          })
        );

        if (!mounted) return;
        setModules(withCours);
      } catch (err: any) {
        setError(err.message || "Erreur lors du chargement des modules.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchAll();
    return () => {
      mounted = false;
    };
  }, [id]);

  function openSupport(s: any) {
    if (!s || !s.urlFichier) return;
    if (s.type === "video") {
      setVideoTitle(s.titre || "Vidéo");
      setVideoUrl(s.urlFichier);
      return;
    }
    // for non-video (pdf, doc), open in new tab
    window.open(s.urlFichier, "_blank", "noopener,noreferrer");
  }

  const firstModuleId = modules[0]?.module?.id;

  return (
    <>
      <PageHeader
        titre={formation?.titre ?? "Formation"}
        description={formation ? `${formation.volet ?? ""} • ${formation.niveau ?? ""}` : undefined}
        action={
          firstModuleId ? (
            <Button asChild>
              <Link to="/app/formations/$id/modules/$moduleId" params={{ id, moduleId: firstModuleId }}>
                Continuer <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          ) : null
        }
      />

      {loading && <p className="text-center py-8">Chargement…</p>}
      {error && <p className="text-center py-8 text-destructive">{error}</p>}

      <Card>
        <CardContent className="p-2">
          <Accordion type="multiple" defaultValue={[firstModuleId]}>
            {modules.map(({ module, cours }: any, i: number) => (
              <AccordionItem key={module.id ?? `module-${i}`} value={module.id ?? `module-${i}`}>
                <AccordionTrigger className="px-3">
                  <div className="flex flex-1 items-center justify-between gap-3 pr-3">
                    <span className="font-medium">Module {i + 1} — {module.titre}</span>
                    <span className="text-xs text-muted-foreground">{cours.length} cours</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-3">
                  <p className="mb-3 text-sm text-muted-foreground">{module.description}</p>
                  <ul className="divide-y rounded-md border">
                    {cours.map((c: any, j: number) => (
                      <li key={c.id ?? `cours-${j}`} className="flex items-center gap-3 p-3 text-sm">
                        <div className="flex-1">
                          <div className="font-medium">{c.titre}</div>
                          <div className="text-xs text-muted-foreground">{c.resume ?? ""}</div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {Array.isArray(c.supports) && c.supports.map((s: any, k: number) => (
                            <div key={s.id ?? `support-${k}`} className="flex items-center gap-2">
                              {s.type === "video" ? (
                                <PlayCircle className="h-4 w-4 text-primary" />
                              ) : (
                                <FileText className="h-4 w-4 text-primary" />
                              )}
                              <button onClick={() => openSupport(s)} className="text-sm underline">{s.titre || (s.type === "video" ? "Vidéo" : "Fichier")}</button>
                            </div>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3">
                    <Button asChild size="sm" variant="outline">
                      <Link to="/app/formations/$id/modules/$moduleId" params={{ id, moduleId: module.id }}>
                        Ouvrir le module
                      </Link>
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
      {/* Video modal */}
      {videoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-3xl p-4">
            <div className="bg-card rounded shadow-lg overflow-hidden">
              <div className="flex items-center justify-between p-2 border-b">
                <div className="font-medium">{videoTitle}</div>
                <button onClick={() => { setVideoUrl(null); setVideoTitle(null); }} className="px-3 py-1">Fermer</button>
              </div>
              <div className="p-2">
                <video controls className="w-full h-[480px] bg-black">
                  <source src={videoUrl} />
                  Votre navigateur ne supporte pas la vidéo.
                </video>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
