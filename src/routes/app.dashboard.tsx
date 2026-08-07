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
  feedbacks,
  progression,
} from "@/lib/mock/data";
import { formatFCFA, formatDateTime } from "@/lib/format";
import { listConsignes, type Consigne } from "@/api/consignes";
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

const voletBadge: Record<string, "amber" | "blue" | "teal"> = {
  Freelance: "amber",
  Business: "blue",
  Student: "teal",
};

function Dashboard() {
  const { role, userName } = useRole();

  if (role === "apprenant") return <DashApprenant userName={userName} />;
  if (role === "mentor") return <DashMentor />;
  return <DashAdmin />;
}

function DashApprenant({ userName }: { userName: string }) {
  const prog = progression.u1;
  const moyenne = Math.round(prog.reduce((a, p) => a + p.pourcentage, 0) / prog.length);
  const formationsSuivies = prog.map((p) => formations.find((f) => f.id === p.formationId)!);
  const prochain = calendrier[0];
  const [nextConsigne, setNextConsigne] = useState<Consigne | null>(null);
  const [prochainLoading, setProchainLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    listConsignes()
      .then((list) => {
        if (!mounted) return;
        const now = new Date();
        const upcoming = [...list]
          .sort((a, b) => a.date.localeCompare(b.date))
          .find((e) => new Date(e.date) >= now);
        setNextConsigne(upcoming ?? null);
      })
      .catch(() => {
        if (mounted) setNextConsigne(null);
      })
      .finally(() => {
        if (mounted) setProchainLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const prochainReel = nextConsigne ?? null;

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
        <Stat label="Formations suivies" value={String(prog.length)} icon={BookOpen} tone="blue" />
        <Stat label="Progression moyenne" value={`${moyenne}%`} icon={TrendingUp} tone="teal" />
        <Stat label="Modules complétés" value="7" icon={CheckCircle2} tone="emerald" />
        <Stat label="Heures cumulées" value="14h" icon={Clock} tone="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Continuer l'apprentissage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {formationsSuivies.map((f, i) => (
              <div key={f.id} className="space-y-2 rounded-lg border p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={voletBadge[f.volet] ?? "secondary"}>{f.volet}</Badge>
                      {f.nouveau && <Badge>Nouveau</Badge>}
                    </div>
                    <div className="mt-1 truncate font-medium">{f.titre}</div>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/app/formations/$id" params={{ id: f.id }}>
                      Continuer <ArrowRight className="ml-1 h-3 w-3" />
                    </Link>
                  </Button>
                </div>
                <Progress value={prog[i].pourcentage} />
                <div className="text-xs text-muted-foreground">
                  {prog[i].pourcentage}% — mentor : {f.mentor}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Prochain événement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {prochainLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
                </div>
              ) : prochainReel ? (
                <>
                  <div className="font-medium">{prochainReel.titre}</div>
                  <div className="text-sm text-muted-foreground">
                    {formatDateTime(prochainReel.date)}
                  </div>
                  {prochainReel.mentorNom ? (
                    <div className="text-xs text-muted-foreground">
                      Par {prochainReel.mentorNom}
                    </div>
                  ) : null}
                </>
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
              {notifications.slice(0, 3).map((n) => (
                <div key={n.id} className="text-sm">
                  <div className="font-medium">{n.titre}</div>
                  <div className="text-muted-foreground">{n.message}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function DashMentor() {
  const apprenants = users.filter((u) => u.role === "apprenant");
  return (
    <>
      <WelcomeBanner
        titre="Espace mentor"
        description="Suivi de tes apprenants et feedback en cours."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Apprenants suivis"
          value={String(apprenants.length)}
          icon={Users}
          tone="teal"
        />
        <Stat label="Feedback à donner" value="4" icon={Bell} tone="amber" />
        <Stat label="Sessions cette semaine" value="3" icon={Clock} tone="blue" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Apprenants récents</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {apprenants.slice(0, 5).map((a) => (
            <div
              key={a.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{a.nom}</div>
                <div className="text-xs text-muted-foreground">Volet {a.volet}</div>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link to="/app/mentor/apprenants/$id" params={{ id: a.id }}>
                  Voir
                </Link>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Derniers feedback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {feedbacks.map((f) => (
            <div key={f.id} className="rounded-lg border p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {users.find((u) => u.id === f.apprenantId)?.nom}
                </span>
                <Badge variant="secondary">{f.type}</Badge>
              </div>
              <div className="mt-1 text-muted-foreground">{f.message}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}

function DashAdmin() {
  const totalRevenu = paiements
    .filter((p) => p.statut === "payé")
    .reduce((a, p) => a + p.montant, 0);
  const enAttente = paiements.filter((p) => p.statut === "en attente").length;
  const apprenants = users.filter((u) => u.role === "apprenant").length;

  const chartConfig = {
    inscriptions: { label: "Inscriptions", color: "var(--chart-1)" },
  };

  return (
    <>
      <WelcomeBanner titre="Tableau de bord admin" description="Vue d'ensemble de la plateforme." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Apprenants"
          value={String(apprenants)}
          icon={Users}
          hint="+12% ce mois"
          tone="blue"
        />
        <Stat label="Formations" value={String(formations.length)} icon={BookOpen} tone="teal" />
        <Stat
          label="Revenus encaissés"
          value={formatFCFA(totalRevenu)}
          icon={CreditCard}
          tone="emerald"
        />
        <Stat label="Paiements en attente" value={String(enAttente)} icon={Bell} tone="amber" />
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
