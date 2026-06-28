import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { courbeProgression, competences, progression, formations } from "@/lib/mock/data";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts";

export const Route = createFileRoute("/app/progression")({
  head: () => ({ meta: [{ title: "Progression — Teach" }] }),
  component: ProgressionPage,
});

function ProgressionPage() {
  const prog = progression.u1;
  return (
    <>
      <PageHeader titre="Ma progression" description="Suivi de tes formations et compétences validées." />
      <Card>
        <CardHeader><CardTitle className="text-base">Évolution sur 7 semaines</CardTitle></CardHeader>
        <CardContent>
          <ChartContainer config={{ progression: { label: "Progression", color: "var(--chart-1)" } }} className="h-[260px] w-full">
            <ResponsiveContainer>
              <LineChart data={courbeProgression}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="semaine" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} unit="%" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="progression" stroke="var(--color-progression)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Formations en cours</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {prog.map((p) => {
              const f = formations.find((x) => x.id === p.formationId)!;
              return (
                <div key={p.formationId} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{f.titre}</span>
                    <span className="text-xs text-muted-foreground">{p.pourcentage}%</span>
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
                <span className="flex items-center gap-2">
                  {c.validee ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                  {c.nom}
                </span>
                {c.validee ? <Badge variant="secondary">Validée</Badge> : <Badge variant="outline">À valider</Badge>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
