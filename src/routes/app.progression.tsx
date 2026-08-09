import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Award, CheckCircle2, TrendingUp, ArrowRight, BookOpen } from "lucide-react";
import { listMyEnrollments, type MyEnrollment } from "@/api/enrollments";
import { listCertificats, type Certificat } from "@/api/certificats";
import { listFormations, type Formation } from "@/api/formations";

export const Route = createFileRoute("/app/progression")({
  head: () => ({ meta: [{ title: "Progression — Teach" }] }),
  component: ProgressionPage,
});

const statTones = {
  blue: "bg-primary/10 text-primary",
  teal: "bg-accent/30 text-[oklch(0.3_0.1_190)]",
  emerald: "bg-emerald-500/15 text-emerald-700",
} as const;

function Stat({
  label,
  value,
  icon: Icon,
  hint,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  tone: keyof typeof statTones;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${statTones[tone]}`}>
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 text-2xl font-semibold">{value}</div>
        {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
      </CardContent>
    </Card>
  );
}

function ProgressionPage() {
  const [enrollments, setEnrollments] = useState<MyEnrollment[] | null>(null);
  const [certificats, setCertificats] = useState<Certificat[] | null>(null);
  const [formationsById, setFormationsById] = useState<Record<string, Formation>>({});
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    const [enrollRes, certRes, formRes] = await Promise.allSettled([
      listMyEnrollments({ page: 1, limit: 50 }),
      listCertificats(),
      listFormations({ page: 1, limit: 100 }),
    ]);
    if (enrollRes.status === "fulfilled") {
      setEnrollments(enrollRes.value.enrollments);
    } else {
      setEnrollments([]);
      setError(
        enrollRes.reason instanceof Error
          ? enrollRes.reason.message
          : "Impossible de charger ta progression.",
      );
    }
    if (certRes.status === "fulfilled") setCertificats(certRes.value);
    if (formRes.status === "fulfilled") {
      setFormationsById(Object.fromEntries(formRes.value.data.map((f) => [f.id, f])));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const enCours = (enrollments ?? []).filter((e) => e.progressPercent < 100);
  const terminees = (enrollments ?? []).filter((e) => e.progressPercent >= 100);
  const moyenne = enrollments && enrollments.length
    ? Math.round(enrollments.reduce((a, e) => a + e.progressPercent, 0) / enrollments.length)
    : null;

  if (enrollments === null && !error) {
    return (
      <>
        <PageHeader titre="Ma progression" description="Suivi de tes formations et compétences validées." />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement de ta progression…
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader titre="Ma progression" description="Suivi de tes formations et compétences validées." />

      {error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => load()}>
              Réessayer
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Stat
              label="Formations suivies"
              value={String(enrollments?.length ?? 0)}
              icon={BookOpen}
              tone="blue"
            />
            <Stat
              label="Progression moyenne"
              value={moyenne !== null ? `${moyenne}%` : "—"}
              icon={TrendingUp}
              tone="teal"
            />
            <Stat
              label="Certificats obtenus"
              value={String(certificats?.length ?? 0)}
              icon={Award}
              tone="emerald"
              hint="Consulte tes certificats dans l'espace dédié"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Formations en cours</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {enCours.length ? (
                  enCours.map((e) => {
                    const f = formationsById[e.formationId];
                    return (
                      <div key={e.id} className="space-y-2 rounded-lg border p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium">
                            {f?.titre ?? e.formationTitre}
                          </span>
                          <span className="text-xs text-muted-foreground">{e.progressPercent}%</span>
                        </div>
                        <Progress value={e.progressPercent} />
                        <div className="flex justify-end">
                          <Button asChild size="sm" variant="outline">
                            <Link to="/app/formations/$id" params={{ id: e.formationId }}>
                              Continuer <ArrowRight className="ml-1 h-3 w-3" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-sm text-muted-foreground">
                    Tu n'es encore inscrit à aucune formation.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Formations terminées</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {terminees.length ? (
                  terminees.map((e) => {
                    const f = formationsById[e.formationId];
                    return (
                      <div
                        key={e.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            <span className="truncate text-sm font-medium">
                              {f?.titre ?? e.formationTitre}
                            </span>
                          </div>
                          <Badge variant="secondary" className="mt-1.5">
                            Terminée à 100%
                          </Badge>
                        </div>
                        <Button asChild size="sm" variant="outline">
                          <Link to="/app/certificats">Certificat</Link>
                        </Button>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-sm text-muted-foreground">
                    Aucune formation terminée pour le moment.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
