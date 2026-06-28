import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { users, progression, formations, competences, feedbacks } from "@/lib/mock/data";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/mentor/apprenants/$id")({
  head: () => ({ meta: [{ title: "Apprenant — Teach" }] }),
  loader: ({ params }): { apprenant: (typeof users)[number] } => {
    const u = users.find((x) => x.id === params.id);
    if (!u) throw notFound();
    return { apprenant: u };
  },
  component: ApprenantDetail,
  notFoundComponent: () => <p>Apprenant introuvable.</p>,
});

function ApprenantDetail() {
  const { apprenant } = Route.useLoaderData() as { apprenant: (typeof users)[number] };
  const prog = progression[apprenant.id] ?? [];
  const mine = feedbacks.filter((f) => f.apprenantId === apprenant.id);
  return (
    <>
      <PageHeader titre={apprenant.nom} description={`${apprenant.email} · Volet ${apprenant.volet ?? "—"}`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Progression</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {prog.length === 0 && <p className="text-sm text-muted-foreground">Aucune formation en cours.</p>}
            {prog.map((p) => {
              const f = formations.find((x) => x.id === p.formationId)!;
              return (
                <div key={p.formationId} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span>{f.titre}</span>
                    <span className="text-muted-foreground">{p.pourcentage}%</span>
                  </div>
                  <Progress value={p.pourcentage} />
                </div>
              );
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Compétences</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {competences.map((c) => (
              <div key={c.nom} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <span>{c.nom}</span>
                {c.validee ? (
                  <Badge variant="secondary">Validée</Badge>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => toast.success("Compétence validée")}>
                    <CheckCircle2 className="mr-1 h-4 w-4" /> Valider
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Feedback</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {mine.map((f) => (
            <div key={f.id} className="rounded-md border p-3 text-sm">
              <div className="font-medium">{f.mentorNom}</div>
              <div className="text-muted-foreground">{f.message}</div>
            </div>
          ))}
          <Textarea placeholder="Laisser un feedback…" rows={3} />
          <div className="flex justify-end">
            <Button onClick={() => toast.success("Feedback envoyé")}>Envoyer</Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
