import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formations } from "@/lib/mock/data";
import { FileText, PlayCircle, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/formations/$id/modules/$moduleId")({
  head: () => ({ meta: [{ title: "Module — Teach" }] }),
  loader: ({ params }): { formation: (typeof formations)[number]; module: (typeof formations)[number]["modules"][number] } => {
    const f = formations.find((x) => x.id === params.id);
    const m = f?.modules.find((x) => x.id === params.moduleId);
    if (!f || !m) throw notFound();
    return { formation: f, module: m };
  },
  component: ModulePage,
  notFoundComponent: () => <p>Module introuvable.</p>,
});

function ModulePage() {
  const { formation, module } = Route.useLoaderData() as {
    formation: (typeof formations)[number];
    module: (typeof formations)[number]["modules"][number];
  };
  const [activeId, setActiveId] = useState(module.lecons[0]?.id);
  const active = module.lecons.find((l) => l.id === activeId)!;


  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/app/formations/$id" params={{ id: formation.id }}>
          <ArrowLeft className="mr-1 h-4 w-4" /> Retour à la formation
        </Link>
      </Button>
      <PageHeader titre={module.titre} description={module.description} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 p-5">
            <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
              {active.type === "video" ? (
                <div className="text-center">
                  <PlayCircle className="mx-auto h-12 w-12" />
                  <p className="mt-2 text-sm">Lecture vidéo (simulée)</p>
                </div>
              ) : (
                <div className="text-center">
                  <FileText className="mx-auto h-12 w-12" />
                  <p className="mt-2 text-sm">Support PDF (simulé)</p>
                </div>
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold">{active.titre}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Durée : {active.duree} min</p>
            </div>
            <Button onClick={() => toast.success("Leçon marquée comme complétée")}>
              <CheckCircle2 className="mr-1 h-4 w-4" /> Marquer comme terminée
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-2">
            <ul className="divide-y">
              {module.lecons.map((l) => (
                <li key={l.id}>
                  <button
                    onClick={() => setActiveId(l.id)}
                    className={`flex w-full items-center gap-2 px-3 py-3 text-left text-sm hover:bg-muted ${
                      l.id === activeId ? "bg-muted" : ""
                    }`}
                  >
                    {l.type === "video" ? (
                      <PlayCircle className="h-4 w-4 text-primary" />
                    ) : (
                      <FileText className="h-4 w-4 text-primary" />
                    )}
                    <span className="flex-1">{l.titre}</span>
                    {l.complete && <Badge variant="secondary">Fait</Badge>}
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
