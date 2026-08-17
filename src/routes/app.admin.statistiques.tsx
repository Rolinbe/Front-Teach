import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Tooltip,
} from "recharts";
import { Users, UserPlus, Activity, MailCheck, Download, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { translate, useI18n } from "@/lib/i18n";
import { getUserStats, exportStatsCsv, StatsApiError, type UserStats } from "@/api/stats";
import { InsertionRapportSection } from "@/components/insertion-rapport";

export const Route = createFileRoute("/app/admin/statistiques")({
  head: () => ({ meta: [{ title: `${translate("Statistiques")} — Admin Teach` }] }),
  component: Stats,
});

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admins",
  PEDAGOGIQUE: "Pédagogues",
  FORMATEUR: "Formateurs",
  MENTOR: "Mentors",
  ABONNE: "Apprenants",
};

const STATUS_LABELS: Record<string, string> = {
  ACTIF: "Actifs",
  SUSPENDU: "Suspendus",
  BLOQUE: "Bloqués",
  INACTIF: "Inactifs",
};

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="min-w-0 overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{label}</span>
          {icon}
        </div>
        <div className="mt-2 text-2xl font-semibold">{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}

function Stats() {
  const { t } = useI18n();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    getUserStats()
      .then(setStats)
      .catch((err) => {
        setError(err instanceof Error ? err.message : t("Erreur lors du chargement."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportStatsCsv();
      toast.success(t("Export CSV téléchargé."));
    } catch (err) {
      toast.error(err instanceof StatsApiError ? err.message : t("Erreur lors de l'export."));
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader titre={t("Statistiques")} description={t("Performance globale de la plateforme.")} />
        <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement…")}
        </div>
      </>
    );
  }

  if (error || !stats) {
    return (
      <>
        <PageHeader titre={t("Statistiques")} description={t("Performance globale de la plateforme.")} />
        <div className="flex flex-col items-center justify-center gap-3 py-24 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{t(error ?? "")}</p>
          <Button variant="outline" size="sm" onClick={load}>
            {t("Réessayer")}
          </Button>
        </div>
      </>
    );
  }

  const roleData = Object.entries(stats.byRole)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: t(ROLE_LABELS[k] ?? k), value: v }));

  const statusData = Object.entries(stats.byStatus)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: t(STATUS_LABELS[k] ?? k), value: v }));

  const voletData = Object.entries(stats.byVolet)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({
      name:
        k === "BUSINESS"
          ? t("Business Academy")
          : k === "FREELANCE"
          ? t("Freelance Academy")
          : k,
      value: v,
    }));

  return (
    <>
      <PageHeader
        titre={t("Statistiques")}
        description={t("Performance globale de la plateforme.")}
        action={
          <Button variant="outline" onClick={handleExport} disabled={exporting} className="gap-1.5">
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {t("Exporter CSV")}
          </Button>
        }
      />

      <div className="grid min-w-0 gap-4 overflow-hidden sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("Utilisateurs (total)")}
          value={String(stats.total)}
          hint={t("Tous rôles confondus")}
          icon={<Users className="h-4 w-4 text-blue-500" />}
        />
        <StatCard
          label={t("Nouveaux ce mois")}
          value={String(stats.newThisMonth)}
          hint={t("Inscrits depuis le 1er du mois")}
          icon={<UserPlus className="h-4 w-4 text-emerald-500" />}
        />
        <StatCard
          label={t("Actifs (30 j)")}
          value={String(stats.activeLastMonth)}
          hint={t("Connectés au cours du dernier mois")}
          icon={<Activity className="h-4 w-4 text-amber-500" />}
        />
        <StatCard
          label={t("Emails vérifiés")}
          value={`${stats.emailVerified}/${stats.total}`}
          hint={
            stats.total > 0
              ? `${Math.round((stats.emailVerified / stats.total) * 100)}% ${t("du total")}`
              : t("Aucun utilisateur")
          }
          icon={<MailCheck className="h-4 w-4 text-purple-500" />}
        />
      </div>

      <div className="grid min-w-0 gap-4 overflow-hidden lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">{t("Répartition par rôle")}</CardTitle>
          </CardHeader>
          <CardContent className="min-w-0">
            {roleData.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">{t("Aucune donnée")}</p>
            ) : (
              <ChartContainer
                config={{ valeur: { label: t("Utilisateurs"), color: "var(--chart-1)" } }}
                className="h-[260px] w-full min-w-0"
              >
                <BarChart data={roleData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" fill="var(--color-valeur)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">{t("Répartition par statut")}</CardTitle>
          </CardHeader>
          <CardContent className="min-w-0">
            {statusData.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">{t("Aucune donnée")}</p>
            ) : (
              <ChartContainer
                config={{ valeur: { label: t("Comptes"), color: "var(--chart-2)" } }}
                className="h-[260px] w-full min-w-0"
              >
                <BarChart data={statusData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" fill="var(--color-valeur)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid min-w-0 gap-4 overflow-hidden lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">{t("Répartition par volet")}</CardTitle>
          </CardHeader>
          <CardContent className="min-w-0">
            {voletData.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">{t("Aucune donnée")}</p>
            ) : (
              <div className="flex h-[240px] w-full min-w-0 items-center gap-4">
                <ResponsiveContainer width="55%" height="100%">
                  <PieChart>
                    <Pie
                      data={voletData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {voletData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {voletData.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                        {d.name}
                      </span>
                      <Badge variant="outline">{d.value}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <InsertionRapportSection />
    </>
  );
}
