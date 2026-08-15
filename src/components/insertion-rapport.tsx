import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import {
  ComposedChart,
  Bar,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { Loader2, Download, Send, AlertCircle, GraduationCap, UserCheck, Users, Award } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  getInsertionReport,
  exportInsertionCsv,
  sendInsertionReport,
  PERIODES_INSERTION,
  StatsApiError,
  type InsertionReport,
  type PeriodeInsertion,
} from "@/api/stats";

function KpiCard({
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
    <Card>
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

export function InsertionRapportSection() {
  const { t } = useI18n();
  const [periode, setPeriode] = useState<PeriodeInsertion>("6mois");
  const [rapport, setRapport] = useState<InsertionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [sending, setSending] = useState(false);

  const load = (p: PeriodeInsertion) => {
    setLoading(true);
    setError(null);
    getInsertionReport(p)
      .then(setRapport)
      .catch((err) => {
        setError(err instanceof Error ? err.message : t("Erreur lors du chargement du rapport."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(periode);
  }, [periode]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportInsertionCsv(periode);
      toast.success(t("Export CSV téléchargé."));
    } catch (err) {
      toast.error(err instanceof StatsApiError ? err.message : t("Erreur lors de l'export."));
    } finally {
      setExporting(false);
    }
  };

  const handleEnvoyer = async () => {
    setSending(true);
    try {
      await sendInsertionReport(periode);
      toast.success(t("Rapport envoyé au Product Owner."));
    } catch (err) {
      toast.error(err instanceof StatsApiError ? err.message : t("Erreur lors de l'envoi."));
    } finally {
      setSending(false);
    }
  };

  const chartData =
    rapport?.parMois.map((m) => ({
      name: m.libelle,
      inscrits: m.nbInscrits,
      certifies: m.nbCertifies,
      completion: m.tauxCompletion,
    })) ?? [];

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">{t("Rapport d'insertion professionnelle")}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Analyse de l'insertion professionnelle des apprenants.")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting || !rapport} className="gap-1.5">
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {t("Exporter le rapport")}
            </Button>
            <Button variant="outline" size="sm" onClick={handleEnvoyer} disabled={sending || !rapport} className="gap-1.5">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {t("Envoyer au Product Owner")}
            </Button>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PERIODES_INSERTION.map((p) => (
            <Badge
              key={p.value}
              variant={periode === p.value ? "default" : "outline"}
              className="cursor-pointer select-none"
              onClick={() => setPeriode(p.value)}
            >
              {t(p.label)}
            </Badge>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement…")}
          </div>
        ) : error || !rapport ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-destructive">
            <AlertCircle className="h-6 w-6" />
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={() => load(periode)}>
              {t("Réessayer")}
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label={t("Inscrits")}
                value={String(rapport.nbInscrits)}
                hint={`${rapport.dateDebut.slice(0, 10)} → ${rapport.dateFin.slice(0, 10)}`}
                icon={<Users className="h-4 w-4 text-blue-500" />}
              />
              <KpiCard
                label={t("Taux de complétion")}
                value={`${rapport.tauxCompletion}%`}
                hint={`${rapport.nbTermines} ${t("Terminés")}`}
                icon={<GraduationCap className="h-4 w-4 text-emerald-500" />}
              />
              <KpiCard
                label={t("Taux d'insertion")}
                value={`${rapport.tauxInsertion}%`}
                hint={`${rapport.nbCertifies} ${t("Certifiés")}`}
                icon={<UserCheck className="h-4 w-4 text-amber-500" />}
              />
              <KpiCard
                label={t("Validation mentor")}
                value={`${rapport.tauxValidationMentor}%`}
                hint={t("Certifiés")}
                icon={<Award className="h-4 w-4 text-purple-500" />}
              />
            </div>

            <div className="mt-4">
              {chartData.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">{t("Aucune donnée")}</p>
              ) : (
                <ChartContainer
                  config={{
                    inscrits: { label: t("Inscrits"), color: "var(--chart-1)" },
                    certifies: { label: t("Certifiés"), color: "var(--chart-2)" },
                    completion: { label: t("Taux de complétion"), color: "var(--chart-4)" },
                  }}
                  className="h-[260px] w-full"
                >
                  <ResponsiveContainer>
                    <ComposedChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} />
                      <YAxis yAxisId="left" tickLine={false} axisLine={false} allowDecimals={false} />
                      <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} unit="%" />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar yAxisId="left" dataKey="inscrits" fill="var(--color-inscrits)" radius={[4, 4, 0, 0]} />
                      <Bar yAxisId="left" dataKey="certifies" fill="var(--color-certifies)" radius={[4, 4, 0, 0]} />
                      <Line yAxisId="right" type="monotone" dataKey="completion" stroke="var(--color-completion)" strokeWidth={2} dot={{ r: 3 }} />
                      <ChartLegend content={<ChartLegendContent />} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
