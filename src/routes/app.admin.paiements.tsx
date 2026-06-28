import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreditCard, AlertCircle, CheckCircle2, Download } from "lucide-react";
import { paiements } from "@/lib/mock/data";
import { formatFCFA, formatDate } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/app/admin/paiements")({
  head: () => ({ meta: [{ title: "Suivi des paiements — Admin Teach" }] }),
  component: AdminPaiements,
});

function Stat({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "warn" | "ok" }) {
  const Icon = tone === "warn" ? AlertCircle : tone === "ok" ? CheckCircle2 : CreditCard;
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{label}</span>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="mt-2 text-2xl font-semibold">{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}

function AdminPaiements() {
  const [q, setQ] = useState("");
  const [statut, setStatut] = useState("tous");
  const [mode, setMode] = useState("tous");

  const filtered = paiements.filter(
    (p) =>
      (statut === "tous" || p.statut === statut) &&
      (mode === "tous" || p.mode === mode) &&
      (p.apprenantNom.toLowerCase().includes(q.toLowerCase()) ||
        p.formationTitre.toLowerCase().includes(q.toLowerCase()))
  );

  const totalPaye = paiements.filter((p) => p.statut === "payé").reduce((a, p) => a + p.montant, 0);
  const totalAttente = paiements.filter((p) => p.statut === "en attente").reduce((a, p) => a + p.montant, 0);
  const totalEchoue = paiements.filter((p) => p.statut === "échoué").length;

  return (
    <>
      <PageHeader
        titre="Suivi des paiements"
        description="Transactions, statuts et revenus. (Paiement non encore activé)"
        action={
          <Button variant="outline" onClick={() => toast.success("Export CSV simulé")}>
            <Download className="mr-1 h-4 w-4" /> Exporter
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Revenus encaissés" value={formatFCFA(totalPaye)} tone="ok" />
        <Stat label="En attente" value={formatFCFA(totalAttente)} tone="warn" hint={`${paiements.filter(p=>p.statut==="en attente").length} transactions`} />
        <Stat label="Paiements échoués" value={String(totalEchoue)} tone="warn" />
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-4">
          <Input placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
          <Select value={statut} onValueChange={setStatut}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous statuts</SelectItem>
              <SelectItem value="payé">Payé</SelectItem>
              <SelectItem value="en attente">En attente</SelectItem>
              <SelectItem value="échoué">Échoué</SelectItem>
            </SelectContent>
          </Select>
          <Select value={mode} onValueChange={setMode}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous modes</SelectItem>
              <SelectItem value="1x">1×</SelectItem>
              <SelectItem value="2x">2×</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Apprenant</TableHead>
                <TableHead>Formation</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Réduction</TableHead>
                <TableHead>Montant</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.apprenantNom}</TableCell>
                  <TableCell className="text-muted-foreground">{p.formationTitre}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(p.date)}</TableCell>
                  <TableCell>{p.mode}</TableCell>
                  <TableCell>{p.reduction > 0 ? `${p.reduction}%` : "—"}</TableCell>
                  <TableCell className="font-medium">{formatFCFA(p.montant)}</TableCell>
                  <TableCell>
                    <Badge
                      variant={p.statut === "payé" ? "secondary" : "outline"}
                      className={p.statut === "échoué" ? "border-destructive text-destructive" : ""}
                    >
                      {p.statut}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {p.statut !== "payé" ? (
                      <Button size="sm" variant="ghost" onClick={() => toast.success("Marqué comme payé")}>Marquer payé</Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
