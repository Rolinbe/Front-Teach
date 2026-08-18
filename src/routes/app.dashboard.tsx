import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { translate, useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formations,
  users,
  paiements,
  notifications,
  calendrier,
  inscriptionsMensuelles,
  courbeProgression,
} from "@/lib/mock/data";
import { formatFCFA, formatDateTime } from "@/lib/format";
import { listConsignes, type Consigne } from "@/api/consignes";
import {
  listApprenants,
  listMyFeedbacks,
  getCoachStats,
  type CoachApprenant,
  type CoachFeedback,
  type CoachStatsData,
} from "@/api/coach";
import { listMyEnrollments, type MyEnrollment } from "@/api/enrollments";
import { listNotifications, type AppNotification } from "@/api/notifications";
import { listFormations, listMyFormations, type Formation } from "@/api/formations";
import {
  getUserStats,
  listPendingPayments,
  type UserStats,
  type PendingPaymentsResponse,
} from "@/api/stats";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Loader2,
  MessageSquareText,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: `${translate("Tableau de bord")} — Teach` }] }),
  component: Dashboard,
});

const iconTones = {
  blue: "bg-primary/10 text-primary",
  teal: "bg-teal-500/10 text-teal-700",
  amber: "bg-amber-500/10 text-amber-700",
  emerald: "bg-emerald-500/10 text-emerald-700",
  rose: "bg-rose-500/10 text-rose-700",
  violet: "bg-violet-500/10 text-violet-700",
} as const;

type IconTone = keyof typeof iconTones;

function TrendBadge({ delta }: { delta: number }) {
  const up = delta >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold",
        up ? "bg-emerald-500/10 text-emerald-700" : "bg-rose-500/10 text-rose-700",
      )}
    >
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? "+" : ""}
      {delta}
    </span>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
  tone = "blue",
  trend,
  hint,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: IconTone;
  trend?: number;
  hint?: string;
}) {
  return (
    <Card className="hover:translate-y-0 hover:shadow-md">
      <CardContent className="p-5 pt-5">
        <div className="flex items-start justify-between gap-3">
          <span
            className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", iconTones[tone])}
          >
            <Icon className="h-5 w-5" />
          </span>
          {trend !== undefined ? <TrendBadge delta={trend} /> : null}
        </div>
        <div className="mt-4 text-3xl font-extrabold leading-none tracking-tight">{value}</div>
        <div className="mt-2 text-sm font-medium text-muted-foreground">{label}</div>
        {hint ? <div className="mt-1.5 text-xs text-muted-foreground/70">{hint}</div> : null}
      </CardContent>
    </Card>
  );
}

function FxHeader({
  eyebrow,
  titre,
  description,
  actions,
}: {
  eyebrow?: string;
  titre: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-[1.9rem]">{titre}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function FxChartCard({
  title,
  subtitle,
  action,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("min-w-0 overflow-hidden hover:translate-y-0 hover:shadow-md", className)}>
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 pb-2">
        <div className="min-w-0">
          <CardTitle className="text-base font-bold tracking-tight">{title}</CardTitle>
          {subtitle ? <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </CardHeader>
      <CardContent className="min-w-0 pb-5">{children}</CardContent>
    </Card>
  );
}

function Initials({ name, className }: { name: string; className?: string }) {
  const parts = (name ?? "?").split(" ").filter(Boolean);
  const initials = parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : (parts[0]?.[0] ?? "?");
  return (
    <span
      className={cn(
        "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary",
        className,
      )}
    >
      {initials.toUpperCase()}
    </span>
  );
}

const voletLabel = (v: string): string =>
  v === "BUSINESS" ? "Business" : v === "FREELANCE" ? "Freelance" : v;

const voletBadge: Record<string, "amber" | "blue" | "teal"> = {
  Freelance: "amber",
  Business: "blue",
  Student: "teal",
};

function StatusBadge({ statut }: { statut: string }) {
  const { t } = useI18n();
  const map: Record<
    string,
    { label: string; variant: "amber" | "success" | "destructive" | "secondary" }
  > = {
    PENDING: { label: t("En attente"), variant: "amber" },
    "en attente": { label: t("En attente"), variant: "amber" },
    PAID: { label: t("Payé"), variant: "success" },
    payé: { label: t("Payé"), variant: "success" },
    FAILED: { label: t("Échoué"), variant: "destructive" },
    échoué: { label: t("Échoué"), variant: "destructive" },
  };
  const hit = map[statut] ?? { label: statut, variant: "secondary" as const };
  return <Badge variant={hit.variant}>{hit.label}</Badge>;
}

const compactMoney = (v: number) => `${Math.round(v / 1000)}k`;

interface ContItem {
  id: string;
  titre: string;
  volet: string;
  progress: number;
  mentor?: string;
  nouveau?: boolean;
}

function Dashboard() {
  const { role, userName } = useRole();

  if (role === "apprenant") return <DashApprenant userName={userName} />;
  if (role === "mentor") return <DashMentor />;
  if (role === "formateur") return <DashFormateur />;
  return <DashAdmin />;
}

function DashApprenant({ userName }: { userName: string }) {
  const { t } = useI18n();
  const [enrollments, setEnrollments] = useState<MyEnrollment[] | null>(null);
  const [formationsById, setFormationsById] = useState<Record<string, Formation>>({});
  const [notifs, setNotifs] = useState<AppNotification[] | null>(null);
  const [feedbacks, setFeedbacks] = useState<CoachFeedback[] | null>(null);
  const [nextConsigne, setNextConsigne] = useState<Consigne | null>(null);
  const [consignesLoaded, setConsignesLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      listMyEnrollments({ page: 1, limit: 50 }),
      listFormations({ page: 1, limit: 100 }),
      listNotifications(),
      listConsignes(),
      listMyFeedbacks(),
    ]).then((results) => {
      if (!mounted) return;
      const [enrollRes, formRes, notifRes, consRes, feedbackRes] = results;
      if (enrollRes.status === "fulfilled") setEnrollments(enrollRes.value.enrollments);
      if (formRes.status === "fulfilled") {
        setFormationsById(Object.fromEntries(formRes.value.data.map((f) => [f.id, f])));
      }
      if (notifRes.status === "fulfilled") setNotifs(notifRes.value);
      if (feedbackRes.status === "fulfilled") setFeedbacks(feedbackRes.value);
      if (consRes.status === "fulfilled") {
        setConsignesLoaded(true);
        const now = new Date();
        const upcoming = [...consRes.value]
          .sort((a, b) => a.date.localeCompare(b.date))
          .find((e) => new Date(e.date) >= now);
        setNextConsigne(upcoming ?? null);
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const moyenneReelle = enrollments
    ? enrollments.length
      ? Math.round(enrollments.reduce((a, e) => a + e.progressPercent, 0) / enrollments.length)
      : 0
    : null;
  const totalModules = enrollments
    ? enrollments.reduce((acc, e) => {
        const f = formationsById[e.formationId];
        return acc + (f ? Math.round((f.nombreModules * e.progressPercent) / 100) : 0);
      }, 0)
    : null;
  const totalHeures = enrollments
    ? Math.round(
        enrollments.reduce((acc, e) => {
          const f = formationsById[e.formationId];
          return acc + (f ? (f.dureeEstimee / 60) * (e.progressPercent / 100) : 0);
        }, 0),
      )
    : null;

  const continuerItems: ContItem[] = enrollments
    ? enrollments
        .filter((e) => formationsById[e.formationId])
        .slice(0, 4)
        .map((e) => ({
          id: e.formationId,
          titre: formationsById[e.formationId].titre,
          volet: voletLabel(formationsById[e.formationId].volet),
          progress: e.progressPercent,
        }))
    : formations.map((f) => ({
        id: f.id,
        titre: f.titre,
        volet: f.volet,
        progress: 47,
        mentor: f.mentor,
        nouveau: f.nouveau,
      }));

  const notifItems = notifs
    ? notifs.slice(0, 3).map((n) => ({ id: n.id, titre: n.title, message: n.message }))
    : notifications.slice(0, 3).map((n) => ({ id: n.id, titre: n.titre, message: n.message }));

  const progTrend =
    courbeProgression.length >= 2
      ? courbeProgression[courbeProgression.length - 1].progression -
        courbeProgression[courbeProgression.length - 2].progression
      : 0;

  const prochain = calendrier[0];

  return (
    <>
      <FxHeader
        eyebrow={t("Espace apprenant")}
        titre={`${t("Bonjour")}, ${userName.split(" ")[0]}`}
        description={t("Voici un aperçu de ton parcours d'apprentissage.")}
        actions={
          <Button asChild>
            <Link to="/app/formations">
              {t("Explorer les formations")} <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={t("Formations suivies")}
          value={enrollments !== null ? String(enrollments.length) : String(formations.length)}
          icon={BookOpen}
          tone="blue"
        />
        <KpiCard
          label={t("Progression moyenne")}
          value={moyenneReelle !== null ? `${moyenneReelle}%` : "47%"}
          icon={TrendingUp}
          tone="teal"
          trend={progTrend}
          hint={t("vs la semaine dernière")}
        />
        <KpiCard
          label={t("Modules complétés")}
          value={totalModules !== null ? String(totalModules) : "7"}
          icon={CheckCircle2}
          tone="emerald"
          hint={totalModules !== null ? t("Estimation d'après ta progression") : undefined}
        />
        <KpiCard
          label={t("Heures cumulées")}
          value={totalHeures !== null ? `${totalHeures}h` : "14h"}
          icon={Clock}
          tone="amber"
          hint={totalHeures !== null ? t("Estimation d'après ta progression") : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <FxChartCard
          title={t("Ma progression")}
          subtitle={t("Sur les 7 dernières semaines")}
          className="lg:col-span-2"
          action={<TrendBadge delta={progTrend} />}
        >
          <ChartContainer
            config={{
              progression: { label: t("Progression (%)"), color: "var(--chart-1)" },
            }}
            className="h-[260px] w-full"
          >
            <ResponsiveContainer>
              <AreaChart data={courbeProgression}>
                <defs>
                  <linearGradient id="fxProg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="semaine" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="progression"
                  stroke="var(--color-progression)"
                  fill="url(#fxProg)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </FxChartCard>

        <FxChartCard title={t("Retours de mon mentor")} subtitle={t("Derniers retours reçus")}>
          {feedbacks === null ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
            </div>
          ) : feedbacks.length ? (
            <div className="space-y-3">
              {feedbacks.slice(0, 4).map((f) => (
                <div key={f.id} className="rounded-xl border p-3">
                  <div className="flex items-center gap-2">
                    <Initials name={f.coachNom} className="h-7 w-7 text-[10px]" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{f.coachNom}</div>
                      {f.formationTitre ? (
                        <div className="truncate text-xs text-muted-foreground">
                          {t(f.formationTitre)}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{t(f.contenu)}</p>
                  <div className="mt-1 text-xs text-muted-foreground/70">
                    {formatDateTime(f.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-sm text-muted-foreground">{t("Aucun retour pour l'instant.")}</p>
          )}
        </FxChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <FxChartCard
          title={t("Continuer l'apprentissage")}
          subtitle={t("Reprends là où tu t'es arrêté")}
          className="lg:col-span-2"
        >
          {continuerItems.length ? (
            <div className="space-y-3">
              {continuerItems.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border p-4 transition-colors hover:border-primary/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Badge variant={voletBadge[c.volet] ?? "secondary"}>{t(c.volet)}</Badge>
                      {c.nouveau ? <Badge variant="teal">{t("Nouveau")}</Badge> : null}
                      <span className="truncate font-semibold">{t(c.titre)}</span>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/app/formations/$id" params={{ id: c.id }}>
                        {t("Continuer")} <ArrowRight className="h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <Progress value={c.progress} className="h-2 flex-1" />
                    <span className="text-xs font-bold text-muted-foreground">{c.progress}%</span>
                  </div>
                  {c.mentor ? (
                    <div className="mt-1.5 text-xs text-muted-foreground">{t("Mentor")} : {c.mentor}</div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-sm text-muted-foreground">
              {t("Tu n'es encore inscrit à aucune formation.")}
            </p>
          )}
        </FxChartCard>

        <div className="space-y-4">
          <Card className="hover:translate-y-0 hover:shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
                  <CalendarDays className="h-4 w-4" />
                </span>
                {t("Prochain événement")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
                </div>
              ) : consignesLoaded && nextConsigne ? (
                <>
                  <div className="font-semibold">{t(nextConsigne.titre)}</div>
                  <div className="mt-0.5 text-sm text-muted-foreground">
                    {formatDateTime(nextConsigne.date)}
                  </div>
                  {nextConsigne.mentorNom ? (
                    <div className="mt-1 text-xs text-muted-foreground">
                      {t("Par")} {nextConsigne.mentorNom}
                    </div>
                  ) : null}
                </>
              ) : consignesLoaded ? (
                <div className="text-sm text-muted-foreground">{t("Aucun événement à venir.")}</div>
              ) : (
                <>
                  <div className="font-semibold">{t(prochain.titre)}</div>
                  <div className="mt-0.5 text-sm text-muted-foreground">
                    {formatDateTime(prochain.date)}
                  </div>
                  {prochain.mentor ? (
                    <div className="mt-1 text-xs text-muted-foreground">{t("Par")} {prochain.mentor}</div>
                  ) : null}
                </>
              )}
              <Button asChild size="sm" variant="outline" className="mt-3 w-full">
                <Link to="/app/calendrier">{t("Voir le calendrier")}</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:translate-y-0 hover:shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Bell className="h-4 w-4" />
                </span>
                {t("Notifications")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {notifItems.length ? (
                <div className="space-y-1">
                  {notifItems.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg px-2 py-2 transition-colors hover:bg-muted/50"
                    >
                      <div className="truncate text-sm font-medium">{t(n.titre)}</div>
                      <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {t(n.message)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">{t("Aucune notification.")}</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function DashMentor() {
  const { t } = useI18n();
  const [myFormations, setMyFormations] = useState<Formation[] | null>(null);
  const [sessions, setSessions] = useState<Consigne[] | null>(null);
  const [apprenants, setApprenants] = useState<CoachApprenant[] | null>(null);
  const [stats, setStats] = useState<CoachStatsData | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      listMyFormations({ page: 1, limit: 50 }),
      listConsignes(),
      listApprenants(),
      getCoachStats(),
    ]).then((results) => {
      if (!mounted) return;
      const [fRes, cRes, aRes, sRes] = results;
      if (fRes.status === "fulfilled") setMyFormations(fRes.value.data);
      if (cRes.status === "fulfilled") setSessions(cRes.value);
      if (aRes.status === "fulfilled") setApprenants(aRes.value);
      if (sRes.status === "fulfilled") setStats(sRes.value);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const sessionsSemaine = sessions
    ? sessions.filter((c) => {
        const d = new Date(c.date);
        const now = new Date();
        const debut = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const jour = debut.getDay();
        const diff = jour === 0 ? -6 : 1 - jour;
        debut.setDate(debut.getDate() + diff);
        const fin = new Date(debut);
        fin.setDate(debut.getDate() + 7);
        return d >= debut && d < fin;
      }).length
    : null;

  const topApprenants = apprenants
    ? [...apprenants].sort((a, b) => b.progressionMoyenne - a.progressionMoyenne).slice(0, 5)
    : [];

  const myFormationsList = myFormations
    ? myFormations.map((f) => ({
        id: f.id,
        titre: f.titre,
        volet: voletLabel(f.volet),
        niveau: f.niveau,
        totalInscrits: f.totalInscrits,
      }))
    : [];

  return (
    <>
      <FxHeader
        eyebrow={t("Espace mentor")}
        titre={t("Espace mentor")}
        description={t("Vue d'ensemble de tes formations et de tes apprenants.")}
        actions={
          <Button asChild>
            <Link to="/app/mentor/formations">
              {t("Gérer mes formations")} <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label={t("Apprenants suivis")}
          value={apprenants !== null ? String(apprenants.length) : "…"}
          icon={Users}
          tone="teal"
          hint={apprenants !== null ? t("Liés par consigne, formation ou assignation") : undefined}
        />
        <KpiCard
          label={t("Formations")}
          value={myFormations !== null ? String(myFormations.length) : "…"}
          icon={BookOpen}
          tone="blue"
        />
        <KpiCard
          label={t("Sessions cette semaine")}
          value={sessionsSemaine !== null ? String(sessionsSemaine) : "…"}
          icon={Clock}
          tone="amber"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-muted/30 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <TrendingUp className="h-3.5 w-3.5 text-teal-600" /> {t("Progression moyenne")}
          </div>
          <div className="mt-1.5 text-2xl font-extrabold">
            {stats !== null ? `${stats.progressionMoyenne}%` : "…"}
          </div>
        </div>
        <div className="rounded-xl border bg-muted/30 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Award className="h-3.5 w-3.5 text-primary" /> {t("Réussite aux quiz")}
          </div>
          <div className="mt-1.5 text-2xl font-extrabold">
            {stats !== null ? `${stats.tauxReussiteQuiz}%` : "…"}
          </div>
        </div>
        <div className="rounded-xl border bg-muted/30 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <ClipboardList className="h-3.5 w-3.5 text-amber-600" /> {t("Validations en attente")}
          </div>
          <div className="mt-1.5 text-2xl font-extrabold">
            {stats !== null ? stats.validationsEnAttente : "…"}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <FxChartCard
          title={t("Top apprenants")}
          subtitle={t("Classés par progression")}
          className="lg:col-span-2"
          action={
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-muted/50 px-3 py-2 text-center">
                <div className="text-xs text-muted-foreground">{t("Consignes")}</div>
                <div className="mt-0.5 text-sm font-extrabold">
                  {stats !== null ? stats.consignesEnvoyees : "…"}
                </div>
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2 text-center">
                <div className="text-xs text-muted-foreground">{t("Retours")}</div>
                <div className="mt-0.5 text-sm font-extrabold">
                  {stats !== null ? stats.feedbacksEnvoyes : "…"}
                </div>
              </div>
            </div>
          }
        >
          {apprenants === null ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
            </div>
          ) : topApprenants.length ? (
            <div className="space-y-4">
              {topApprenants.map((a) => (
                <div key={a.id}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Initials name={`${a.prenom} ${a.nom}`} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {a.prenom} {a.nom}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {a.volet ?? "—"} · {t("niveau")} {a.niveauGlobal}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground">
                      {a.progressionMoyenne}%
                    </span>
                  </div>
                  <Progress value={a.progressionMoyenne} className="mt-2 h-1.5" />
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-sm text-muted-foreground">{t("Aucun apprenant pour l'instant.")}</p>
          )}
        </FxChartCard>

        <FxChartCard title={t("Prochains rendez-vous")} subtitle={t("Tes sessions individuelles à venir")}>
          {stats === null ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
            </div>
          ) : stats.prochainsRdvs.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">{t("Aucun RDV à venir.")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {stats.prochainsRdvs.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{r.abonneNom}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(r.dateRdv)} · {r.dureeMinute} min
                    </div>
                  </div>
                  <Badge variant={r.statut === "CONFIRME" ? "success" : "amber"}>
                    {r.statut === "CONFIRME" ? t("Confirmé") : t("En attente")}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </FxChartCard>
      </div>

      <FxChartCard title={t("Mes formations")} subtitle={`${myFormationsList.length} ${t("formation(s)")}`}>
        {myFormations === null ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
          </div>
        ) : myFormationsList.length ? (
          <div className="space-y-3">
            {myFormationsList.map((f) => (
              <div
                key={f.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-4 transition-colors hover:border-primary/30"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={voletBadge[f.volet] ?? "secondary"}>{t(f.volet)}</Badge>
                    <Badge variant="secondary">{t(f.niveau)}</Badge>
                  </div>
                  <div className="mt-1 truncate font-semibold">{t(f.titre)}</div>
                  <div className="text-xs text-muted-foreground">{f.totalInscrits} {t("inscrit(s)")}</div>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to="/app/formations/$id" params={{ id: f.id }}>
                    {t("Voir")}
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground">
            <p className="text-sm">{t("Tu n'as pas encore de formation.")}</p>
            <Button asChild size="sm" variant="outline">
              <Link to="/app/mentor/formations">{t("Créer ta première formation")}</Link>
            </Button>
          </div>
        )}
      </FxChartCard>
    </>
  );
}

function DashFormateur() {
  const { t } = useI18n();
  const [myFormations, setMyFormations] = useState<Formation[] | null>(null);

  useEffect(() => {
    let mounted = true;
    listMyFormations({ page: 1, limit: 50 })
      .then((res) => {
        if (mounted) setMyFormations(res.data);
      })
      .catch(() => {
        if (mounted) setMyFormations([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const totalInscrits =
    myFormations !== null ? myFormations.reduce((acc, f) => acc + f.totalInscrits, 0) : null;
  const notes = myFormations !== null ? myFormations.filter((f) => f.noteMoyenne != null) : null;
  const noteMoyenne =
    notes !== null
      ? notes.length
        ? Math.round((notes.reduce((a, f) => a + (f.noteMoyenne ?? 0), 0) / notes.length) * 10) / 10
        : 0
      : null;

  const top = myFormations
    ? [...myFormations].sort((a, b) => (b.noteMoyenne ?? 0) - (a.noteMoyenne ?? 0))[0]
    : null;
  const maxInscrits = myFormations ? Math.max(0, ...myFormations.map((f) => f.totalInscrits)) : 0;

  return (
    <>
      <FxHeader
        eyebrow={t("Espace formateur")}
        titre={t("Espace formateur")}
        description={t("Vue d'ensemble de tes formations et de tes inscrits.")}
        actions={
          <Button asChild>
            <Link to="/app/formateur/formations">
              {t("Gérer mes formations")} <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label={t("Formations")}
          value={myFormations !== null ? String(myFormations.length) : "…"}
          icon={BookOpen}
          tone="blue"
        />
        <KpiCard
          label={t("Inscrits cumulés")}
          value={totalInscrits !== null ? String(totalInscrits) : "…"}
          icon={Users}
          tone="teal"
        />
        <KpiCard
          label={t("Note moyenne")}
          value={noteMoyenne !== null ? noteMoyenne.toFixed(1) : "…"}
          icon={Star}
          tone="amber"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <FxChartCard
          title={t("Inscriptions sur 6 mois")}
          subtitle={t("Évolution des inscriptions aux formations")}
          className="lg:col-span-2"
        >
          <ChartContainer
            config={{
              inscriptions: { label: t("Inscriptions"), color: "var(--chart-2)" },
            }}
            className="h-[260px] w-full"
          >
            <ResponsiveContainer>
              <AreaChart data={inscriptionsMensuelles}>
                <defs>
                  <linearGradient id="fxForm" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mois" tickLine={false} axisLine={false} tickFormatter={(v: string) => translate(v)} />
                <YAxis tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="inscriptions"
                  stroke="var(--color-inscriptions)"
                  fill="url(#fxForm)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </FxChartCard>

        <FxChartCard title={t("Meilleure formation")} subtitle={t("La mieux notée de ton catalogue")}>
          {top ? (
            <>
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-500/10 text-amber-700">
                  <Star className="h-4 w-4" />
                </span>
                <span className="text-sm font-semibold text-muted-foreground">{t("Meilleure note")}</span>
              </div>
              <div className="mt-3 line-clamp-2 text-lg font-extrabold tracking-tight">
                {t(top.titre)}
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold">
                  {top.noteMoyenne != null ? top.noteMoyenne.toFixed(1) : "—"}
                </span>
                <span className="text-xs text-muted-foreground">/ 5</span>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>{t("Inscriptions")}</span>
                <span className="font-bold text-foreground">{top.totalInscrits}</span>
              </div>
              <Progress
                value={maxInscrits ? Math.round((top.totalInscrits / maxInscrits) * 100) : 0}
                className="mt-1.5 h-2"
              />
              <div className="mt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("Palier")}
                </div>
                <Badge variant="teal" className="mt-1.5">
                  {t(top.niveau)}
                </Badge>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
            </div>
          )}
        </FxChartCard>
      </div>

      <FxChartCard title={t("Mes formations")} subtitle={`${myFormations?.length ?? "…"} ${t("formation(s)")}`}>
        {myFormations === null ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
          </div>
        ) : myFormations.length ? (
          <div className="space-y-3">
            {myFormations.slice(0, 5).map((f) => (
              <div
                key={f.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-4 transition-colors hover:border-primary/30"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={voletBadge[voletLabel(f.volet)] ?? "secondary"}>
                      {t(voletLabel(f.volet))}
                    </Badge>
                    <Badge variant="secondary">{t(f.niveau)}</Badge>
                    {f.noteMoyenne != null ? (
                      <Badge variant="amber">
                        <Star className="h-3 w-3" /> {f.noteMoyenne.toFixed(1)}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="mt-1 truncate font-semibold">{t(f.titre)}</div>
                  <div className="text-xs text-muted-foreground">{f.totalInscrits} {t("inscrit(s)")}</div>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to="/app/formateur/formations">{t("Gérer")}</Link>
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-muted-foreground">
            <p className="text-sm">{t("Tu n'as pas encore de formation.")}</p>
            <Button asChild size="sm" variant="outline">
              <Link to="/app/formateur/formations">{t("Créer ta première formation")}</Link>
            </Button>
          </div>
        )}
      </FxChartCard>
    </>
  );
}

function DashAdmin() {
  const { t } = useI18n();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [nbFormations, setNbFormations] = useState<number | null>(null);
  const [pending, setPending] = useState<PendingPaymentsResponse | null>(null);
  const [notifs, setNotifs] = useState<AppNotification[] | null>(null);
  const [metric, setMetric] = useState<"inscriptions" | "revenus">("inscriptions");

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      getUserStats(),
      listFormations({ page: 1, limit: 1 }),
      listPendingPayments({ page: 1, limit: 1 }),
      listNotifications(),
    ]).then((results) => {
      if (!mounted) return;
      const [sRes, fRes, pRes, nRes] = results;
      if (sRes.status === "fulfilled") setStats(sRes.value);
      if (fRes.status === "fulfilled") setNbFormations(fRes.value.total);
      if (pRes.status === "fulfilled") setPending(pRes.value);
      if (nRes.status === "fulfilled") setNotifs(nRes.value);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const enAttente = paiements.filter((p) => p.statut === "en attente").length;
  const apprenantsMock = users.filter((u) => u.role === "apprenant").length;
  const actifsMock = users.filter((u) => u.statut === "actif").length;
  const totalMock = users.length;

  const verifiedPct = stats
    ? Math.round((stats.emailVerified / Math.max(stats.total, 1)) * 100)
    : 78;
  const activePct = stats
    ? Math.round((stats.activeLastMonth / Math.max(stats.total, 1)) * 100)
    : Math.round((actifsMock / Math.max(totalMock, 1)) * 100);
  const newPct = stats ? Math.round((stats.newThisMonth / Math.max(stats.total, 1)) * 100) : 12;

  const pendingRows: {
    id: string;
    nom?: string;
    formation: string;
    montant: number;
    statut: string;
    date: string;
  }[] =
    pending && pending.payments.length
      ? pending.payments.map((p) => ({
          id: p.id,
          formation: p.formationTitre,
          montant: p.amountPaid ?? 0,
          statut: p.paymentStatus,
          date: p.enrolledAt,
        }))
      : paiements
          .filter((p) => p.statut === "en attente")
          .map((p) => ({
            id: p.id,
            nom: p.apprenantNom,
            formation: p.formationTitre,
            montant: p.montant,
            statut: p.statut,
            date: p.date,
          }));

  const notifItems = notifs
    ? notifs.slice(0, 4).map((n) => ({ id: n.id, titre: n.title, message: n.message }))
    : notifications.slice(0, 4).map((n) => ({ id: n.id, titre: n.titre, message: n.message }));

  const adminConfig = {
    inscriptions: { label: t("Inscriptions"), color: "var(--chart-1)" },
    revenus: { label: t("Revenus"), color: "var(--chart-3)" },
  };

  return (
    <>
      <FxHeader
        eyebrow={t("Administration")}
        titre={t("Tableau de bord admin")}
        description={t("Vue d'ensemble de la plateforme.")}
        actions={
          <Button asChild variant="outline">
            <Link to="/app/admin/statistiques">
              <Award className="h-4 w-4" /> {t("Voir les statistiques")}
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={t("Apprenants")}
          value={stats ? String(stats.byRole.ABONNE ?? 0) : String(apprenantsMock)}
          icon={Users}
          tone="blue"
          trend={stats ? undefined : 12}
          hint={stats ? `+${stats.newThisMonth} ${t("nouveaux ce mois")}` : t("vs le mois dernier")}
        />
        <KpiCard
          label={t("Formations")}
          value={nbFormations !== null ? String(nbFormations) : String(formations.length)}
          icon={BookOpen}
          tone="teal"
        />
        <KpiCard
          label={t("Utilisateurs actifs")}
          value={stats ? String(stats.activeLastMonth) : String(actifsMock)}
          icon={TrendingUp}
          tone="emerald"
          hint={stats ? t("au cours du dernier mois") : undefined}
        />
        <KpiCard
          label={t("Paiements en attente")}
          value={pending ? String(pending.total) : String(enAttente)}
          icon={CreditCard}
          tone="amber"
          hint={pending ? `${formatFCFA(pending.totalAmount)} ${t("à confirmer")}` : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <FxChartCard
          title={t("Revenue Flow")}
          subtitle={t("Inscriptions et revenus sur 6 mois")}
          className="lg:col-span-2"
          action={
            <div className="flex rounded-lg bg-muted/60 p-0.5">
              {(["inscriptions", "revenus"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                    metric === m
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "inscriptions" ? t("Inscriptions") : t("Revenus")}
                </button>
              ))}
            </div>
          }
        >
          <ChartContainer config={adminConfig} className="h-[280px] w-full">
            <ResponsiveContainer>
              <AreaChart data={inscriptionsMensuelles}>
                <defs>
                  <linearGradient id="fxIns" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="fxRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-3)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--chart-3)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mois" tickLine={false} axisLine={false} tickFormatter={(v: string) => translate(v)} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={metric === "revenus" ? compactMoney : undefined}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                {metric === "inscriptions" ? (
                  <Area
                    type="monotone"
                    dataKey="inscriptions"
                    stroke="var(--color-inscriptions)"
                    fill="url(#fxIns)"
                    strokeWidth={2.5}
                  />
                ) : (
                  <Area
                    type="monotone"
                    dataKey="revenus"
                    stroke="var(--color-revenus)"
                    fill="url(#fxRev)"
                    strokeWidth={2.5}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </FxChartCard>

        <FxChartCard
          title={t("Activité de la plateforme")}
          subtitle={t("État de la base utilisateurs")}
          action={<TrendBadge delta={newPct} />}
        >
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{t("Comptes vérifiés")}</span>
                <span className="text-xs font-bold text-muted-foreground">{verifiedPct}%</span>
              </div>
              <Progress value={verifiedPct} className="mt-1.5 h-2 [&>div]:bg-emerald-500" />
            </div>
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{t("Actifs sur 30 jours")}</span>
                <span className="text-xs font-bold text-muted-foreground">{activePct}%</span>
              </div>
              <Progress value={activePct} className="mt-1.5 h-2 [&>div]:bg-primary" />
            </div>
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{t("Nouveaux ce mois")}</span>
                <span className="text-xs font-bold text-muted-foreground">{newPct}%</span>
              </div>
              <Progress value={newPct} className="mt-1.5 h-2 [&>div]:bg-amber-500" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <div className="text-xs text-muted-foreground">{t("Apprenants")}</div>
                <div className="mt-0.5 text-lg font-extrabold">
                  {stats ? (stats.byRole.ABONNE ?? 0) : apprenantsMock}
                </div>
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <div className="text-xs text-muted-foreground">{t("Mentors")}</div>
                <div className="mt-0.5 text-lg font-extrabold">
                  {stats ? (stats.byRole.MENTOR ?? 0) : 0}
                </div>
              </div>
            </div>
          </div>
        </FxChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <FxChartCard
          title={t("Paiements en attente")}
          subtitle={t("Dernières demandes à confirmer")}
          className="lg:col-span-2"
          action={
            <Button asChild size="sm" variant="outline">
              <Link to="/app/admin/paiements">
                {t("Tout voir")} <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          }
        >
          {pendingRows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">{t("Apprenant")}</th>
                    <th className="px-4 py-3">{t("Formation")}</th>
                    <th className="px-4 py-3 text-right">{t("Montant")}</th>
                    <th className="px-4 py-3 text-right">{t("Statut")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pendingRows.slice(0, 5).map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-muted/40">
                      <td className="px-4 py-3">
                        {row.nom ? (
                          <span className="flex items-center gap-2">
                            <Initials name={row.nom} className="h-7 w-7 text-[10px]" />
                            {row.nom}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">{t("En attente")}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{t(row.formation)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatFCFA(row.montant)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <StatusBadge statut={row.statut} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("Aucun paiement en attente.")}
            </p>
          )}
        </FxChartCard>

        <FxChartCard title={t("Notifications")} subtitle={t("Dernières alertes de la plateforme")}>
          {notifItems.length ? (
            <div className="space-y-1">
              {notifItems.map((n) => (
                <div
                  key={n.id}
                  className="flex gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50"
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Bell className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{t(n.titre)}</div>
                    <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {t(n.message)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-sm text-muted-foreground">{t("Aucune notification.")}</p>
          )}
        </FxChartCard>
      </div>
    </>
  );
}
