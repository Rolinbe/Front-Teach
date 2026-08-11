import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell } from "recharts";
import {
  Loader2,
  Award,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  BookOpen,
  BookCheck,
  Clock,
  Target,
  History,
  UserPlus,
  FileCheck2,
  GraduationCap,
  Trophy,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatDateTime } from "@/lib/format";
import {
  getProgressionSynthese,
  ProgressionApiError,
  type ProgressionSynthese,
  type ProgressionObjectif,
  type ProgressionEvenement,
} from "@/api/progression";

export const Route = createFileRoute("/app/progression")({
  head: () => ({ meta: [{ title: "Progression — Teach" }] }),
  component: ProgressionPage,
});

const statTones = {
  blue: "bg-primary/10 text-primary",
  teal: "bg-accent/30 text-[oklch(0.3_0.1_190)]",
  emerald: "bg-emerald-500/15 text-emerald-700",
  amber: "bg-[oklch(0.78_0.12_70_/_0.2)] text-[oklch(0.45_0.11_70)]",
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
          <span
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${statTones[tone]}`}
          >
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 text-2xl font-semibold">{value}</div>
        {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
      </CardContent>
    </Card>
  );
}

const OBJECTIF_TONE: Record<string, string> = {
  FORMATIONS: "bg-primary/10 text-primary",
  FORMATION_TERMINEE: "bg-emerald-500/15 text-emerald-700",
  COURS_LUS: "bg-accent/30 text-[oklch(0.3_0.1_190)]",
  QUIZ_REUSSI: "bg-[oklch(0.78_0.12_70_/_0.2)] text-[oklch(0.45_0.11_70)]",
  PROGRESSION_MOYENNE: "bg-primary/10 text-primary",
  TEMPS_MIN: "bg-accent/30 text-[oklch(0.3_0.1_190)]",
};

const HISTORIQUE_ICON = {
  INSCRIPTION: { icon: UserPlus, tone: "bg-primary/10 text-primary" },
  COURS_LU: { icon: BookCheck, tone: "bg-accent/30 text-[oklch(0.3_0.1_190)]" },
  QUIZ: { icon: Target, tone: "bg-[oklch(0.78_0.12_70_/_0.2)] text-[oklch(0.45_0.11_70)]" },
  FORMATION_TERMINEE: { icon: GraduationCap, tone: "bg-emerald-500/15 text-emerald-700" },
  CERTIFICAT: {
    icon: Trophy,
    tone: "bg-[oklch(0.62_0.16_230_/_0.15)] text-[oklch(0.45_0.12_230)]",
  },
} as const;

function formatHeures(min: number): string {
  if (min <= 0) return "0 min";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return `${h}h${m > 0 ? ` ${m}min` : ""}`;
}

function ObjectifRow({ o }: { o: ProgressionObjectif }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm">
          <span
            className={`grid h-7 w-7 shrink-0 place-items-center rounded-md ${OBJECTIF_TONE[o.type] ?? "bg-muted text-muted-foreground"}`}
          >
            <Target className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">{o.libelle}</span>
        </span>
        {o.atteint ? (
          <Badge className="shrink-0 bg-emerald-600 text-white">
            <CheckCircle2 className="mr-1 h-3 w-3" /> Atteint
          </Badge>
        ) : (
          <span className="shrink-0 text-xs text-muted-foreground">
            {o.valeur}/{o.cible}
          </span>
        )}
      </div>
      <Progress value={o.progressionPct} />
    </div>
  );
}

function HistoriqueItem({ e }: { e: ProgressionEvenement }) {
  const cfg = HISTORIQUE_ICON[e.type] ?? HISTORIQUE_ICON.COURS_LU;
  const Icon = cfg.icon;
  return (
    <li className="flex items-start gap-3 p-4">
      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${cfg.tone}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{e.titre}</div>
        {e.detail ? <div className="text-xs text-muted-foreground">{e.detail}</div> : null}
        {e.formationTitre ? (
          <div className="mt-0.5 text-xs text-muted-foreground/80">{e.formationTitre}</div>
        ) : null}
      </div>
      <div className="shrink-0 text-xs text-muted-foreground">{formatDateTime(e.date)}</div>
    </li>
  );
}

const WEEKDAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const;

const ACTIVITY_DOT: Record<ProgressionEvenement["type"], string> = {
  INSCRIPTION: "bg-primary",
  COURS_LU: "bg-[oklch(0.55_0.12_190)]",
  QUIZ: "bg-[oklch(0.7_0.12_70)]",
  FORMATION_TERMINEE: "bg-emerald-600",
  CERTIFICAT: "bg-[oklch(0.55_0.15_230)]",
};

function dateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toLocalKey(iso: string): string {
  return dateKey(new Date(iso));
}

function ProgressionCalendar({ evenements }: { evenements: ProgressionEvenement[] }) {
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<string>(dateKey(today));

  const eventsByDay = useMemo(() => {
    const map: Record<string, ProgressionEvenement[]> = {};
    for (const e of evenements) {
      const key = toLocalKey(e.date);
      (map[key] ??= []).push(e);
    }
    return map;
  }, [evenements]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<number | null> = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel =
    firstDay
      .toLocaleDateString("fr-FR", { month: "long", year: "numeric" })
      .charAt(0)
      .toUpperCase() +
    firstDay.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).slice(1);

  const selectedEvents = selected ? (eventsByDay[selected] ?? []) : [];
  const selectedDate = selected ? new Date(`${selected}T00:00:00`) : null;

  const goPrev = () => setCursor(new Date(year, month - 1, 1));
  const goNext = () => setCursor(new Date(year, month + 1, 1));
  const goToday = () => {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(dateKey(now));
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarDays className="h-4 w-4" /> Calendrier d'activité
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={goPrev}
            aria-label="Mois précédent"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="w-40 font-medium" onClick={goToday}>
            {monthLabel}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={goNext}
            aria-label="Mois suivant"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((w) => (
            <div
              key={w}
              className="pb-2 text-center text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              {w}
            </div>
          ))}
          {cells.map((day, i) => {
            if (day === null) {
              return <div key={`blank-${i}`} className="min-h-16 rounded-md" />;
            }
            const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const events = eventsByDay[key] ?? [];
            const isToday = key === dateKey(today);
            const isSelected = key === selected;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                className={`flex min-h-16 flex-col items-center gap-1 rounded-md border p-1 text-sm transition-colors ${
                  isSelected
                    ? "border-primary bg-primary/10"
                    : isToday
                      ? "border-primary/40 bg-accent/40 hover:bg-accent"
                      : "border-transparent hover:bg-accent/50"
                }`}
              >
                <span
                  className={
                    isSelected
                      ? "grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                      : "text-xs"
                  }
                >
                  {day}
                </span>
                <span className="flex min-h-3 flex-wrap items-center justify-center gap-0.5">
                  {events.slice(0, 4).map((e, idx) => (
                    <span
                      key={`${e.type}-${idx}`}
                      className={`h-1.5 w-1.5 rounded-full ${ACTIVITY_DOT[e.type]}`}
                    />
                  ))}
                  {events.length > 4 && (
                    <span className="text-[10px] font-medium text-muted-foreground">
                      +{events.length - 4}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
          {(Object.keys(ACTIVITY_DOT) as Array<keyof typeof ACTIVITY_DOT>).map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 capitalize">
              <span className={`h-2 w-2 rounded-full ${ACTIVITY_DOT[t]}`} />
              {t === "FORMATION_TERMINEE"
                ? "Formation terminée"
                : t === "COURS_LU"
                  ? "Cours lu"
                  : t === "QUIZ"
                    ? "Quiz"
                    : t === "CERTIFICAT"
                      ? "Certificat"
                      : "Inscription"}
            </span>
          ))}
        </div>

        <div className="mt-4">
          <div className="mb-2 text-sm font-medium">
            {selectedDate
              ? selectedDate.toLocaleDateString("fr-FR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "Choisis un jour"}
          </div>
          {selectedEvents.length ? (
            <ul className="divide-y rounded-lg border">
              {selectedEvents.map((e, i) => (
                <HistoriqueItem key={`${e.type}-${e.date}-${i}`} e={e} />
              ))}
            </ul>
          ) : (
            <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              Aucune activité enregistrée ce jour.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ProgressionPage() {
  const [data, setData] = useState<ProgressionSynthese | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const synth = await getProgressionSynthese();
      setData(synth);
    } catch (err) {
      setError(
        err instanceof ProgressionApiError ? err.message : "Impossible de charger ta progression.",
      );
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (data === null && !error) {
    return (
      <>
        <PageHeader
          titre="Ma progression"
          description="Suivi de tes formations et compétences validées."
        />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement de ta progression…
        </div>
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <PageHeader
          titre="Ma progression"
          description="Suivi de tes formations et compétences validées."
        />
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => load()}>
              Réessayer
            </Button>
          </CardContent>
        </Card>
      </>
    );
  }

  const { stats, formations, graphique, objectifs, historique } = data;
  const enCours = formations.filter((f) => f.pourcentage < 100);
  const terminees = formations.filter((f) => f.pourcentage >= 100);

  const chartConfig = {
    pourcentage: { label: "Progression (%)", color: "var(--chart-1)" },
  };

  const chartData = graphique.parFormation.length
    ? graphique.parFormation.map((f) => ({ titre: f.titre, pourcentage: f.pourcentage }))
    : [{ titre: "Aucune formation", pourcentage: 0 }];

  return (
    <>
      <PageHeader
        titre="Ma progression"
        description="Suivi de tes formations et compétences validées."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Formations suivies"
          value={String(stats.totalFormationsSuivies)}
          icon={BookOpen}
          tone="blue"
        />
        <Stat
          label="Progression moyenne"
          value={`${stats.progressionMoyenne}%`}
          icon={TrendingUp}
          tone="teal"
        />
        <Stat
          label="Modules complétés"
          value={`${stats.totalModulesCompletes} / ${stats.totalModules}`}
          icon={BookCheck}
          tone="emerald"
          hint="Modules dont tous les cours sont lus"
        />
        <Stat
          label="Temps d'apprentissage"
          value={formatHeures(stats.totalTempsMin)}
          icon={Clock}
          tone="amber"
          hint={`${stats.totalCoursLus} cours lus · ${stats.totalQuizsReussis} quiz réussis`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Progression par formation</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <ResponsiveContainer>
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="titre"
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis tickLine={false} axisLine={false} domain={[0, 100]} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="pourcentage" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={
                          entry.pourcentage >= 100 ? "var(--chart-2)" : "var(--color-pourcentage)"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
            {!graphique.parFormation.length && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Inscris-toi à une formation pour voir ton graphique de progression.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4" /> Objectifs atteints
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {objectifs.length ? (
              objectifs.map((o) => <ObjectifRow key={o.type} o={o} />)
            ) : (
              <div className="text-sm text-muted-foreground">
                Lance-toi dans une formation pour débloquer tes premiers objectifs.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Formations en cours</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {enCours.length ? (
              enCours.map((f) => (
                <div key={f.formationId} className="space-y-2 rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{f.titre}</span>
                    <span className="text-xs text-muted-foreground">{f.pourcentage}%</span>
                  </div>
                  <Progress value={f.pourcentage} />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {f.coursLus}/{f.totalCours} cours lus · {f.modulesCompletes}/{f.totalModules}{" "}
                      modules
                    </span>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/app/formations/$id" params={{ id: f.formationId }}>
                        Continuer <ArrowRight className="ml-1 h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))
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
              terminees.map((f) => (
                <div
                  key={f.formationId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-sm font-medium">{f.titre}</span>
                    </div>
                    <Badge variant="secondary" className="mt-1.5">
                      Terminée à 100% · {f.modulesCompletes}/{f.totalModules} modules
                    </Badge>
                  </div>
                  {f.certificatObtenu ? (
                    <Button asChild size="sm" variant="outline">
                      <Link to="/app/certificats">Certificat</Link>
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline">
                      <Link to="/app/certificats">
                        <Award className="mr-1 h-3.5 w-3.5" /> Certificat
                      </Link>
                    </Button>
                  )}
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">
                Aucune formation terminée pour le moment.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ProgressionCalendar evenements={historique} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4" /> Historique d'apprentissage
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {historique.length ? (
            <ul className="divide-y">
              {historique.map((e, i) => (
                <HistoriqueItem key={`${e.type}-${e.date}-${i}`} e={e} />
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
              <FileCheck2 className="h-8 w-8" />
              Ton historique d'apprentissage apparaîtra ici dès que tu commenceras une formation.
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
