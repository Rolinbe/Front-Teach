import { createFileRoute, Link, notFound } from "@tanstack/react-router";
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
import { formations, progression } from "@/lib/mock/data";
import { ArrowRight, FileText, PlayCircle } from "lucide-react";

export const Route = createFileRoute("/app/formations/$id")({
  head: ({ params }) => {
    const f = formations.find((x) => x.id === params.id);
    return { meta: [{ title: `${f?.titre ?? "Formation"} — Teach` }] };
  },
  loader: ({ params }): { formation: (typeof formations)[number] } => {
    const f = formations.find((x) => x.id === params.id);
    if (!f) throw notFound();
    return { formation: f };
  },
  component: FormationDetail,
  notFoundComponent: () => <p>Formation introuvable.</p>,
});

function FormationDetail() {
  const { formation } = Route.useLoaderData() as { formation: (typeof formations)[number] };
  const prog = progression.u1?.find((p) => p.formationId === formation.id)?.pourcentage ?? 0;
  const firstModule = formation.modules[0];


  return (
    <>
      <PageHeader
        titre={formation.titre}
        description={formation.description}
        action={
          firstModule ? (
            <Button asChild>
              <Link
                to="/app/formations/$id/modules/$moduleId"
                params={{ id: formation.id, moduleId: firstModule.id }}
              >
                Continuer <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{formation.volet}</Badge>
            <Badge variant="outline">{formation.niveau}</Badge>
            <span className="text-sm text-muted-foreground">Durée : {formation.duree}</span>
            <span className="text-sm text-muted-foreground">Mentor : {formation.mentor}</span>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span>Progression</span>
              <span className="text-muted-foreground">{prog}%</span>
            </div>
            <Progress value={prog} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-2">
          <Accordion type="multiple" defaultValue={[formation.modules[0]?.id]}>
            {formation.modules.map((m, i) => (
              <AccordionItem key={m.id} value={m.id}>
                <AccordionTrigger className="px-3">
                  <div className="flex flex-1 items-center justify-between gap-3 pr-3">
                    <span className="font-medium">Module {i + 1} — {m.titre}</span>
                    <span className="text-xs text-muted-foreground">{m.lecons.length} leçons</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-3">
                  <p className="mb-3 text-sm text-muted-foreground">{m.description}</p>
                  <ul className="divide-y rounded-md border">
                    {m.lecons.map((l) => (
                      <li key={l.id} className="flex items-center gap-3 p-3 text-sm">
                        {l.type === "video" ? (
                          <PlayCircle className="h-4 w-4 text-primary" />
                        ) : (
                          <FileText className="h-4 w-4 text-primary" />
                        )}
                        <span className="flex-1">{l.titre}</span>
                        <span className="text-xs text-muted-foreground">{l.duree} min</span>
                        {l.complete && <Badge variant="secondary">Fait</Badge>}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3">
                    <Button asChild size="sm" variant="outline">
                      <Link
                        to="/app/formations/$id/modules/$moduleId"
                        params={{ id: formation.id, moduleId: m.id }}
                      >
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
    </>
  );
}
