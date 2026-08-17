import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Search,
  Loader2,
  MoreHorizontal,
  Ban,
  RotateCcw,
  XCircle,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate, formatFCFA } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import {
  listPendingPayments,
  confirmPayment,
  cancelPayment,
  suspendEnrollment,
  reactivateEnrollment,
  exportStatsCsv,
  StatsApiError,
  type PendingPayment,
} from "@/api/stats";

export const Route = createFileRoute("/app/admin/paiements")({
  head: () => ({ meta: [{ title: `${translate("Suivi des paiements")} — Admin Teach` }] }),
  component: AdminPaiements,
});

function Stat({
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

function AdminPaiements() {
  const { t } = useI18n();
  const [payments, setPayments] = useState<PendingPayment[]>([]);
  const [total, setTotal] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [exporting, setExporting] = useState(false);

  // Dialog confirmation
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [target, setTarget] = useState<PendingPayment | null>(null);
  const [action, setAction] = useState<"confirm" | "cancel" | "suspend" | "reactivate">("confirm");
  const [transactionId, setTransactionId] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listPendingPayments({ page, limit: 20 });
      const rows = data.payments.filter(
        (p) =>
          !q.trim() ||
          p.formationTitre.toLowerCase().includes(q.toLowerCase()) ||
          p.id.toLowerCase().includes(q.toLowerCase()),
      );
      setPayments(rows);
      setTotal(data.total);
      setTotalAmount(data.totalAmount);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Erreur lors du chargement."));
    } finally {
      setLoading(false);
    }
  }, [page, q]);

  useEffect(() => {
    load();
  }, [load]);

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

  const openAction = (p: PendingPayment, act: "confirm" | "cancel" | "suspend" | "reactivate") => {
    setTarget(p);
    setAction(act);
    setTransactionId("");
    setReason("");
    setConfirmOpen(true);
  };

  const handleSubmit = async () => {
    if (!target) return;
    setSubmitting(true);
    try {
      switch (action) {
        case "confirm":
          await confirmPayment(target.id, { transactionId: transactionId.trim() || undefined });
          toast.success(t("Paiement confirmé."));
          break;
        case "cancel":
          await cancelPayment(target.id, { reason: reason.trim() || undefined });
          toast.success(t("Paiement annulé."));
          break;
        case "suspend":
          await suspendEnrollment(target.id, { reason: reason.trim() || undefined });
          toast.success(t("Inscription suspendue."));
          break;
        case "reactivate":
          await reactivateEnrollment(target.id);
          toast.success(t("Inscription réactivée."));
          break;
      }
      setConfirmOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof StatsApiError ? err.message : t("Erreur lors de l'action."));
    } finally {
      setSubmitting(false);
    }
  };

  const stale = payments.filter((p) => p.daysSinceEnrollment > 30).length;

  return (
    <>
      <PageHeader
        titre={t("Suivi des paiements")}
        description={t("Paiements en attente de confirmation et inscriptions.")}
        action={
          <Button variant="outline" onClick={handleExport} disabled={exporting} className="gap-1.5">
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {t("Exporter les statistiques (CSV)")}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={t("Paiements en attente")}
          value={String(total)}
          hint={`${totalPages} page${totalPages > 1 ? "s" : ""} au total`}
          icon={<Clock className="h-4 w-4 text-amber-500" />}
        />
        <Stat
          label={t("Montant en attente")}
          value={formatFCFA(totalAmount)}
          hint={t("Somme des montants non confirmés")}
          icon={<CreditCard className="h-4 w-4 text-muted-foreground" />}
        />
        <Stat
          label={t("Demandes anciennes (> 30 j)")}
          value={String(stale)}
          hint={stale > 0 ? t("À traiter en priorité") : t("Aucune demande ancienne")}
          icon={<AlertCircle className="h-4 w-4 text-amber-500" />}
        />
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-4">
          <div className="relative max-w-xs flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("Rechercher (formation, id)…")}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement…")}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-destructive">
              <AlertCircle className="h-6 w-6" />
              <p className="text-sm">{t(error)}</p>
              <Button variant="outline" size="sm" onClick={load}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : payments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <CheckCircle2 className="h-8 w-8" />
              <p className="text-sm">{t("Aucun paiement en attente.")}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Formation")}</TableHead>
                  <TableHead>{t("Utilisateur")}</TableHead>
                  <TableHead>{t("Inscrit le")}</TableHead>
                  <TableHead>{t("Montant")}</TableHead>
                  <TableHead>{t("Mode")}</TableHead>
                  <TableHead>{t("En attente depuis")}</TableHead>
                  <TableHead className="text-right">{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{t(p.formationTitre)}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {p.userId.slice(0, 8)}…
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(p.enrolledAt)}
                    </TableCell>
                    <TableCell className="font-medium">{formatFCFA(p.amountPaid ?? 0)}</TableCell>
                    <TableCell>
                      {p.paymentMethod ? (
                        <Badge variant="outline">{p.paymentMethod}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          p.daysSinceEnrollment > 30
                            ? "border-amber-300 text-amber-700 bg-amber-50"
                            : ""
                        }
                      >
                        {p.daysSinceEnrollment} j
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1 text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                          onClick={() => openAction(p, "confirm")}
                        >
                          <Check className="h-4 w-4" /> {t("Confirmer")}
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuLabel className="truncate text-xs font-normal text-muted-foreground">
                              {t(p.formationTitre)}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="gap-2"
                              onClick={() => openAction(p, "cancel")}
                            >
                              <XCircle className="h-4 w-4 text-rose-500" /> {t("Annuler le paiement")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="gap-2"
                              onClick={() => openAction(p, "suspend")}
                            >
                              <Ban className="h-4 w-4 text-amber-500" /> {t("Suspendre l'inscription")}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="gap-2"
                              onClick={() => openAction(p, "reactivate")}
                            >
                              <RotateCcw className="h-4 w-4 text-blue-500" /> {t("Réactiver l'inscription")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}

          {!loading && !error && totalPages > 1 && (
            <div className="flex items-center justify-between border-t px-4 py-3">
              <span className="text-sm text-muted-foreground">
                {total} transaction{total > 1 ? "s" : ""} — page {page}/{totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  {t("Précédent")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t("Suivant")}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Dialog d'action ─────────────────────────── */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {action === "confirm" && t("Confirmer le paiement")}
              {action === "cancel" && t("Annuler le paiement")}
              {action === "suspend" && t("Suspendre l'inscription")}
              {action === "reactivate" && t("Réactiver l'inscription")}
            </DialogTitle>
            <DialogDescription>
              {target && (
                <>
                  {t(target.formationTitre)} — {formatFCFA(target.amountPaid ?? 0)} —{" "}
                  {t("inscription du")} {formatDate(target.enrolledAt)}.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {action === "confirm" && (
            <div className="grid gap-2">
              <label className="text-sm font-medium" htmlFor="p-txid">
                {t("ID de transaction (optionnel)")}
              </label>
              <Input
                id="p-txid"
                placeholder={t("Référence de paiement")}
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
              />
            </div>
          )}

          {(action === "cancel" || action === "suspend") && (
            <div className="grid gap-2">
              <label className="text-sm font-medium" htmlFor="p-reason">
                {t("Motif (optionnel)")}
              </label>
              <Input
                id="p-reason"
                placeholder={t("Ex. : paiement échoué, doublon…")}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              {t("Annuler")}
            </Button>
            <Button
              variant={
                action === "confirm" ? "default" : action === "cancel" ? "destructive" : "outline"
              }
              onClick={handleSubmit}
              disabled={submitting}
              className={
                action === "suspend" || action === "reactivate"
                  ? "border-blue-300 text-blue-700 hover:bg-blue-50"
                  : ""
              }
            >
              {submitting && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {action === "confirm" && t("Confirmer le paiement")}
              {action === "cancel" && t("Annuler")}
              {action === "suspend" && t("Suspendre")}
              {action === "reactivate" && t("Réactiver")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
