import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
  progression,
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
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Users,
  CreditCard,
  TrendingUp,
  ArrowRight,
  Loader2,
  MessageSquareText,
  Award,
  ClipboardList,
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: "Tableau de bord — Teach" }] }),
  component: Dashboard,
});

const statTones = {
  blue: "bg-primary/10 text-primary",
  teal: "bg-accent/30 text-[oklch(0.3_0.1_190)]",
  amber: "bg-[oklch(0.78_0.12_70_/_0.2)] text-[oklch(0.45_0.11_70)]",
  emerald: "bg-emerald-500/15 text-emerald-700",
  rose: "bg-rose-500/15 text-rose-700",
} as const;

type StatTone = keyof typeof statTones;

function Stat({
  label,
  value,
  icon: Icon,
  hint,
  tone = "blue",
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  tone?: StatTone;
}) {
  return (
    <Card className="group">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-110",
              statTones[tone],
            )}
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

function WelcomeBanner({
  titre,
  description,
  children,
}: {
  titre: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[oklch(0.24_0.045_255)] via-[oklch(0.45_0.17_258)] to-[oklch(0.62_0.16_230)] p-6 text-white shadow-lg shadow-primary/20 sm:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 animate-float rounded-full bg-accent/30 blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 right-24 h-44 w-44 animate-float-delay rounded-full bg-[oklch(0.78_0.12_70)]/20 blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-[150%] skew-x-[-15deg] animate-sheen bg-gradient-to-r from-transparent via-white/15 to-transparent"
        style={{ animationDelay: "2s" }}
      />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{titre}</h1>
          <p className="mt-1 text-sm text-white/80">{description}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

const voletLabel = (v: string): string =>
  v === "BUSINESS" ? "Business" : v === "FREELANCE" ? "Freelance" : v;

const voletBadge: Record<string, "amber" | "blue" | "teal"> = {
  Freelance: "amber",
  Business: "blue",
  Student: "teal",
};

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
  const prog = progression.u1;
  const moyenne = Math.round(prog.reduce((a, p) => a + p.pourcentage, 0) / prog.length);
  const formationsSuivies = prog.map((p) => formations.find((f) => f.id === p.formationId)!);
  const prochain = calendrier[0];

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
    : formationsSuivies.map((f, i) => ({
        id: f.id,
        titre: f.titre,
        volet: f.volet,
        progress: prog[i].pourcentage,
        mentor: f.mentor,
        nouveau: f.nouveau,
      }));

  const notifItems = notifs
    ? notifs.slice(0, 3).map((n) => ({ id: n.id, titre: n.title, message: n.message }))
    : notifications.slice(0, 3).map((n) => ({ id: n.id, titre: n.titre, message: n.message }));

  return (
    <>
      <WelcomeBanner
        titre={`Bonjour, ${userName.split(" ")[0]}`}
        description="Voici un aperçu de ton parcours d'apprentissage."
      >
        <Button asChild size="sm" className="bg-white text-primary shadow hover:bg-white/90">
          <Link to="/app/formations">
            Explorer les formations <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </WelcomeBanner>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Formations suivies"
          value={enrollments ? String(enrollments.length) : String(prog.length)}
          icon={BookOpen}
          tone="blue"
        />
        <Stat
          label="Progression moyenne"
          value={moyenneReelle !== null ? `${moyenneReelle}%` : `${moyenne}%`}
          icon={TrendingUp}
          tone="teal"
        />
        <Stat
          label="Modules complétés"
          value={totalModules !== null ? String(totalModules) : "7"}
          icon={CheckCircle2}
          tone="emerald"
          hint={totalModules !== null ? "Estimation d'après ta progression" : undefined}
        />
        <Stat
          label="Heures cumulées"
          value={totalHeures !== null ? `${totalHeures}h` : "14h"}
          icon={Clock}
          tone="amber"
          hint={totalHeures !== null ? "Estimation d'après ta progression" : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Continuer l'apprentissage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {continuerItems.length ? (
              continuerItems.map((c) => (
                <div key={c.id} className="space-y-2 rounded-lg border p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant={voletBadge[c.volet] ?? "secondary"}>{c.volet}</Badge>
                        {c.nouveau && <Badge>Nouveau</Badge>}
                      </div>
                      <div className="mt-1 truncate font-medium">{c.titre}</div>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/app/formations/$id" params={{ id: c.id }}>
                        Continuer <ArrowRight className="ml-1 h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                  <Progress value={c.progress} />
                  <div className="text-xs text-muted-foreground">
                    {c.progress}%{c.mentor ? ` — mentor : ${c.mentor}` : ""}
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

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Prochain événement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
                </div>
              ) : consignesLoaded ? (
                nextConsigne ? (
                  <>
                    <div className="font-medium">{nextConsigne.titre}</div>
                    <div className="text-sm text-muted-foreground">
                      {formatDateTime(nextConsigne.date)}
                    </div>
                    {nextConsigne.mentorNom ? (
                      <div className="text-xs text-muted-foreground">
                        Par {nextConsigne.mentorNom}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="text-sm text-muted-foreground">Aucun événement à venir.</div>
                )
              ) : (
                <>
                  <div className="font-medium">{prochain.titre}</div>
                  <div className="text-sm text-muted-foreground">
                    {formatDateTime(prochain.date)}
                  </div>
                </>
              )}
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link to="/app/calendrier">Voir le calendrier</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Bell className="h-4 w-4" /> Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {notifItems.length ? (
                notifItems.map((n) => (
                  <div key={n.id} className="text-sm">
                    <div className="font-medium">{n.titre}</div>
                    <div className="text-muted-foreground">{n.message}</div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground">Aucune notification.</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquareText className="h-4 w-4" /> Retours de mon mentor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {feedbacks && feedbacks.length ? (
                feedbacks.slice(0, 3).map((f) => (
                  <div key={f.id} className="rounded-lg border p-3 text-sm">
                    <div className="font-medium">{f.coachNom}</div>
                    {f.formationTitre ? (
                      <div className="text-xs text-muted-foreground">{f.formationTitre}</div>
                    ) : null}
                    <p className="mt-1 text-muted-foreground">{f.contenu}</p>
                    <div className="mt-1 text-xs text-muted-foreground/70">
                      {formatDateTime(f.createdAt)}
                    </div>
                  </div>
                ))
              ) : feedbacks ? (
                <div className="text-sm text-muted-foreground">Aucun retour pour l'instant.</div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function DashMentor() {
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

  const myFormationsList: {
    id: string;
    titre: string;
    volet: string;
    niveau: string;
    totalInscrits: number;
  }[] = myFormations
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
      <WelcomeBanner
        titre="Espace mentor"
        description="Vue d'ensemble de tes formations et de tes apprenants."
      >
        <Button asChild size="sm" className="bg-white text-primary shadow hover:bg-white/90">
          <Link to="/app/mentor/formations">
            Gérer mes formations <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </WelcomeBanner>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Apprenants suivis"
          value={apprenants !== null ? String(apprenants.length) : "…"}
          icon={Users}
          tone="teal"
          hint={apprenants !== null ? "Liés par consigne, formation ou assignation" : undefined}
        />
        <Stat
          label="Formations"
          value={myFormations !== null ? String(myFormations.length) : "…"}
          icon={BookOpen}
          tone="blue"
        />
        <Stat
          label="Sessions cette semaine"
          value={sessionsSemaine !== null ? String(sessionsSemaine) : "…"}
          icon={Clock}
          tone="amber"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Statistiques de ma cohorte</CardTitle>
        </CardHeader>
        <CardContent>
          {stats === null ? (
            <div className="text-sm text-muted-foreground">Chargement…</div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat
                  label="Progression moyenne"
                  value={`${stats.progressionMoyenne}%`}
                  icon={TrendingUp}
                  tone="teal"
                />
                <Stat
                  label="Réussite aux quiz"
                  value={`${stats.tauxReussiteQuiz}%`}
                  icon={Award}
                  tone="blue"
                />
                <Stat
                  label="Validations en attente"
                  value={String(stats.validationsEnAttente)}
                  icon={ClipboardList}
                  tone="amber"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">Consignes envoyées</div>
                  <div className="mt-1 text-xl font-semibold">{stats.consignesEnvoyees}</div>
                </div>
                <div className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">Retours envoyés</div>
                  <div className="mt-1 text-xl font-semibold">{stats.feedbacksEnvoyes}</div>
                </div>
              </div>

              <div>
                <div className="mb-2 text-sm font-medium">Prochains rendez-vous</div>
                {stats.prochainsRdvs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun RDV à venir.</p>
                ) : (
                  <ul className="space-y-2">
                    {stats.prochainsRdvs.map((r) => (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                      >
                        <div>
                          <div className="font-medium">{r.abonneNom}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatDateTime(r.dateRdv)} · {r.dureeMinute} min
                          </div>
                        </div>
                        <Badge
                          className={
                            r.statut === "CONFIRME"
                              ? "bg-emerald-500/15 text-emerald-700"
                              : "bg-[oklch(0.78_0.12_70_/_0.2)] text-[oklch(0.45_0.11_70)]"
                          }
                        >
                          {r.statut === "CONFIRME" ? "Confirmé" : "En attente"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mes formations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {myFormations === null ? (
            <div className="text-sm text-muted-foreground">Chargement…</div>
          ) : myFormationsList.length ? (
            myFormationsList.map((f) => (
              <div
                key={f.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={voletBadge[f.volet] ?? "secondary"}>{f.volet}</Badge>
                    <Badge variant="secondary">{f.niveau}</Badge>
                  </div>
                  <div className="mt-1 truncate font-medium">{f.titre}</div>
                  <div className="text-xs text-muted-foreground">{f.totalInscrits} inscrit(s)</div>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to="/app/formations/$id" params={{ id: f.id }}>
                    Voir
                  </Link>
                </Button>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-4 text-muted-foreground">
              <p className="text-sm">Tu n'as pas encore de formation.</p>
              <Button asChild size="sm" variant="outline">
                <Link to="/app/mentor/formations">Créer ta première formation</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function DashFormateur() {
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

  return (
    <>
      <WelcomeBanner
        titre="Espace formateur"
        description="Vue d'ensemble de tes formations et de tes inscrits."
      >
        <Button asChild size="sm" className="bg-white text-primary shadow hover:bg-white/90">
          <Link to="/app/formateur/formations">
            Gérer mes formations <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </WelcomeBanner>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Formations"
          value={myFormations !== null ? String(myFormations.length) : "…"}
          icon={BookOpen}
          tone="blue"
        />
        <Stat
          label="Inscrits cumulés"
          value={totalInscrits !== null ? String(totalInscrits) : "…"}
          icon={Users}
          tone="teal"
        />
        <Stat
          label="Note moyenne"
          value={noteMoyenne !== null ? noteMoyenne.toFixed(1) : "…"}
          icon={TrendingUp}
          tone="amber"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mes formations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {myFormations === null ? (
            <div className="text-sm text-muted-foreground">Chargement…</div>
          ) : myFormations.length ? (
            myFormations.slice(0, 5).map((f) => (
              <div
                key={f.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={voletBadge[voletLabel(f.volet)] ?? "secondary"}>
                      {voletLabel(f.volet)}
                    </Badge>
                    <Badge variant="secondary">{f.niveau}</Badge>
                  </div>
                  <div className="mt-1 truncate font-medium">{f.titre}</div>
                  <div className="text-xs text-muted-foreground">{f.totalInscrits} inscrit(s)</div>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to="/app/formateur/formations">Gérer</Link>
                </Button>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-4 text-muted-foreground">
              <p className="text-sm">Tu n'as pas encore de formation.</p>
              <Button asChild size="sm" variant="outline">
                <Link to="/app/formateur/formations">Créer ta première formation</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function DashAdmin() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [nbFormations, setNbFormations] = useState<number | null>(null);
  const [pending, setPending] = useState<PendingPaymentsResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      getUserStats(),
      listFormations({ page: 1, limit: 1 }),
      listPendingPayments({ page: 1, limit: 1 }),
    ]).then((results) => {
      if (!mounted) return;
      const [sRes, fRes, pRes] = results;
      if (sRes.status === "fulfilled") setStats(sRes.value);
      if (fRes.status === "fulfilled") setNbFormations(fRes.value.total);
      if (pRes.status === "fulfilled") setPending(pRes.value);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const enAttente = paiements.filter((p) => p.statut === "en attente").length;
  const apprenantsMock = users.filter((u) => u.role === "apprenant").length;
  const actifsMock = users.filter((u) => u.statut === "actif").length;

  const chartConfig = {
    inscriptions: { label: "Inscriptions", color: "var(--chart-1)" },
  };

  return (
    <>
      <WelcomeBanner titre="Tableau de bord admin" description="Vue d'ensemble de la plateforme." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Apprenants"
          value={stats ? String(stats.byRole.ABONNE ?? 0) : String(apprenantsMock)}
          icon={Users}
          hint={stats ? `+${stats.newThisMonth} nouveaux ce mois` : "+12% ce mois"}
          tone="blue"
        />
        <Stat
          label="Formations"
          value={nbFormations !== null ? String(nbFormations) : String(formations.length)}
          icon={BookOpen}
          tone="teal"
        />
        <Stat
          label="Utilisateurs actifs"
          value={stats ? String(stats.activeLastMonth) : String(actifsMock)}
          icon={TrendingUp}
          hint={stats ? "au cours du dernier mois" : undefined}
          tone="emerald"
        />
        <Stat
          label="Paiements en attente"
          value={pending ? String(pending.total) : String(enAttente)}
          icon={CreditCard}
          hint={pending ? `${formatFCFA(pending.totalAmount)} à confirmer` : undefined}
          tone="amber"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Inscriptions sur 6 mois</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[280px] w-full">
            <ResponsiveContainer>
              <AreaChart data={inscriptionsMensuelles}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mois" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="inscriptions"
                  stroke="var(--color-inscriptions)"
                  fill="var(--color-inscriptions)"
                  fillOpacity={0.15}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </>
  );
}
