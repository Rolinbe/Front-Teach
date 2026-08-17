import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { translate, useI18n } from "@/lib/i18n";
import { listAuditLogs, exportAuditCsv, AuditApiError, type AuditLogEntry } from "@/api/audit";
import { formatDateTime } from "@/lib/format";
import { Download, Loader2, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/app/admin/audit")({
  head: () => ({ meta: [{ title: `${translate("Journal d'audit")} — Admin Teach` }] }),
  component: AdminAudit,
});

type BadgeVariant =
  "default" | "destructive" | "outline" | "secondary" | "blue" | "teal" | "amber" | "success";

function actionColor(action: string): BadgeVariant {
  const up = action.toUpperCase();
  if (up.includes("LOGIN") || up.includes("LOGOUT")) return "secondary";
  if (up.includes("DELETE") || up.includes("MODERATE")) return "destructive";
  if (up.includes("CREATE") || up.includes("PASS")) return "outline";
  return "default";
}

function AdminAudit() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listAuditLogs(1, 100, {
        action: action || undefined,
        from: from || undefined,
        to: to || undefined,
      });
      setLogs(data.logs ?? []);
      setTotal(data.total ?? 0);
    } catch (err: any) {
      toast.error(
        err instanceof AuditApiError ? err.message : t("Erreur lors du chargement du journal."),
      );
    } finally {
      setLoading(false);
    }
  }, [action, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleExport() {
    setExporting(true);
    try {
      await exportAuditCsv();
      toast.success(t("Export CSV téléchargé."));
    } catch (err: any) {
      toast.error(err instanceof AuditApiError ? err.message : t("Erreur lors de l'export."));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <PageHeader
        titre={t("Journal d'audit")}
        description={t("Traçabilité des actions sensibles sur la plateforme (RBAC : réservé aux administrateurs).")}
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

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t("Action")}</label>
            <Input
              placeholder={t("Ex : LOGIN, QUIZ_PASS, PORTFOLIO_CREATE")}
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="w-full sm:w-64"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t("Du")}</label>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full sm:w-40"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t("Au")}</label>
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full sm:w-40"
            />
          </div>
          <Button variant="outline" onClick={load} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> {t("Filtrer")}
          </Button>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <>
              <div className="border-b p-4 text-sm text-muted-foreground">
                {total} événement{total > 1 ? "s" : ""} journalisé{total > 1 ? "s" : ""}
              </div>
              <div className="max-h-[560px] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Date")}</TableHead>
                      <TableHead>{t("Action")}</TableHead>
                      <TableHead>{t("Utilisateur")}</TableHead>
                      <TableHead>{t("Cible")}</TableHead>
                      <TableHead>{t("IP")}</TableHead>
                      <TableHead>{t("Détails")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                          {t("Aucun événement pour ces filtres.")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      logs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="whitespace-nowrap text-xs">
                            {formatDateTime(log.createdAt)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={actionColor(log.action)} className="font-mono text-xs">
                              {log.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {log.userId.slice(0, 8)}…
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {log.cible ?? "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {log.ip ?? "—"}
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate text-xs text-muted-foreground">
                            {log.details ? JSON.stringify(log.details) : "—"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}
