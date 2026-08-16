import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, AlertCircle, ClipboardCheck, Upload, FileText, CheckCircle2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useRole } from "@/lib/role-context";
import { formatDateTime } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import {
  listRendus,
  soumettreRendu,
  corrigerRendu,
  RenduApiError,
  type Rendu,
} from "@/api/rendus";
import { listConsignes, type Consigne } from "@/api/consignes";

export const Route = createFileRoute("/app/rendus")({
  head: () => ({ meta: [{ title: `${translate("Rendus")} — Teach` }] }),
  component: Rendus,
});

function initials(nom: string | null, prenom: string | null): string {
  return `${prenom?.[0] ?? ""}${nom?.[0] ?? ""}`.toUpperCase() || "?";
}

function Rendus() {
  const { t } = useI18n();
  const { role } = useRole();
  const isMentor = role !== "apprenant";

  const [rendus, setRendus] = useState<Rendu[]>([]);
  const [consignes, setConsignes] = useState<Consigne[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Soumission (apprenant)
  const [showSubmit, setShowSubmit] = useState(false);
  const [sTitre, setSTitre] = useState("");
  const [sDescription, setSDescription] = useState("");
  const [sLien, setSLien] = useState("");
  const [sConsigneId, setSConsigneId] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // Correction (mentor)
  const [correction, setCorrection] = useState<Rendu | null>(null);
  const [cNote, setCNote] = useState("");
  const [cFeedback, setCFeedback] = useState("");
  const [corrigeSaving, setCorrigeSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRendus(await listRendus());
    } catch (err) {
      setError(err instanceof RenduApiError ? err.message : t("Erreur lors du chargement."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    if (!isMentor) {
      listConsignes()
        .then(setConsignes)
        .catch(() => undefined);
    }
  }, [load, isMentor]);

  const enAttente = rendus.filter((r) => r.statut === "SOUMIS");
  const corriges = rendus.filter((r) => r.statut === "CORRIGE");
  const moyCorriges =
    corriges.length > 0
      ? (corriges.reduce((a, r) => a + (r.note ?? 0), 0) / corriges.length).toFixed(1)
      : null;

  const handleSubmit = async () => {
    if (!sTitre.trim()) return toast.error(t("Le titre du rendu est requis."));
    if (!sLien.trim() && !sDescription.trim())
      return toast.error(t("Fournis un lien ou une description de ton travail."));
    setSaving(true);
    try {
      await soumettreRendu({
        titre: sTitre.trim(),
        description: sDescription.trim() || null,
        lien: sLien.trim() || null,
        consigneId: sConsigneId || null,
      });
      toast.success(t("Rendu soumis. Ton mentor a été notifié."));
      setShowSubmit(false);
      setSTitre("");
      setSDescription("");
      setSLien("");
      setSConsigneId("");
      await load();
    } catch (err) {
      toast.error(err instanceof RenduApiError ? err.message : t("Erreur lors de la soumission."));
    } finally {
      setSaving(false);
    }
  };

  const openCorrection = (r: Rendu) => {
    setCorrection(r);
    setCNote(r.note != null ? String(r.note) : "");
    setCFeedback(r.feedback ?? "");
  };

  const handleCorriger = async () => {
    if (!correction) return;
    const note = Number(cNote);
    if (Number.isNaN(note) || note < 0 || note > 20)
      return toast.error(t("La note doit être comprise entre 0 et 20."));
    setCorrigeSaving(true);
    try {
      await corrigerRendu(correction.id, { note, feedback: cFeedback.trim() });
      toast.success(t("Rendu corrigé et notifié à l'apprenant."));
      setCorrection(null);
      await load();
    } catch (err) {
      toast.error(err instanceof RenduApiError ? err.message : t("Erreur lors de la correction."));
    } finally {
      setCorrigeSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        titre={t("Rendus")}
        description={
          isMentor
            ? t("Corrige les travaux soumis par tes apprenants.")
            : t("Soumets tes travaux et suis les corrections de ton mentor.")
        }
        action={
          !isMentor ? (
            <Button onClick={() => setShowSubmit(true)} className="gap-1.5">
              <Upload className="h-4 w-4" /> {t("Soumettre un rendu")}
            </Button>
          ) : undefined
        }
      />

      {loading && !rendus.length ? (
        <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement…")}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            {t("Réessayer")}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {isMentor && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardContent className="p-4">
                  <div className="text-sm text-muted-foreground">{t("Rendus en attente")}</div>
                  <div className="mt-1 text-2xl font-semibold">{enAttente.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-sm text-muted-foreground">{t("Rendus corrigés")}</div>
                  <div className="mt-1 text-2xl font-semibold">{corriges.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-sm text-muted-foreground">{t("Note moyenne")}</div>
                  <div className="mt-1 text-2xl font-semibold">
                    {moyCorriges !== null ? `${moyCorriges}/20` : "—"}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardCheck className="h-4 w-4" />
                {isMentor ? t("Travaux de mes apprenants") : t("Mes rendus")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {rendus.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
                  <FileText className="h-8 w-8" />
                  <p className="text-sm">
                    {isMentor
                      ? t("Aucun rendu soumis pour le moment.")
                      : t("Aucun rendu soumis. Soumets ton premier travail.")}
                  </p>
                </div>
              ) : (
                <ul className="divide-y">
                  {rendus.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-start gap-3 p-4">
                      {isMentor && (
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {initials(r.apprenantNom?.split(" ")[1] ?? null, r.apprenantNom?.split(" ")[0] ?? null)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{t(r.titre)}</span>
                          <Badge
                            variant="outline"
                            className={
                              r.statut === "CORRIGE"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }
                          >
                            {r.statut === "CORRIGE" ? t("Corrigé") : t("En attente")}
                          </Badge>
                          {r.statut === "CORRIGE" && r.note != null && (
                            <Badge className="bg-primary/10 text-primary">
                              {r.note.toFixed(1)}/20
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          {isMentor && r.apprenantNom ? `${r.apprenantNom} · ` : ""}
                          {t("Soumis le")} {formatDateTime(r.dateSoumission)}
                          {r.consigneTitre ? ` · Consigne : ${t(r.consigneTitre)}` : ""}
                        </div>
                        {r.description ? (
                          <p className="mt-1 text-sm">{t(r.description)}</p>
                        ) : null}
                        {r.lien ? (
                          <a
                            href={r.lien}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> {t("Voir le document")}
                          </a>
                        ) : null}
                        {r.statut === "CORRIGE" && r.feedback ? (
                          <div className="mt-2 rounded-lg border bg-muted/40 p-3 text-sm">
                            <div className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> {t("Retour du mentor")}
                              {r.dateCorrection ? ` · ${formatDateTime(r.dateCorrection)}` : ""}
                            </div>
                            {t(r.feedback)}
                          </div>
                        ) : null}
                      </div>
                      {isMentor && r.statut === "SOUMIS" && (
                        <Button size="sm" onClick={() => openCorrection(r)}>
                          {t("Corriger")}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Soumission (apprenant) ─────────────── */}
      <Dialog open={showSubmit} onOpenChange={setShowSubmit}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("Soumettre un rendu")}</DialogTitle>
            <DialogDescription>{t("Ton mentor sera notifié et corrigera ton travail.")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="r-titre">{t("Titre *")}</Label>
              <Input
                id="r-titre"
                value={sTitre}
                onChange={(e) => setSTitre(e.target.value)}
                placeholder={t("Ex. Exercice 2 — Structures de données")}
              />
            </div>
            {consignes.length > 0 && (
              <div className="grid gap-1.5">
                <Label htmlFor="r-consigne">{t("Lier à une consigne (optionnel)")}</Label>
                <select
                  id="r-consigne"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                  value={sConsigneId}
                  onChange={(e) => setSConsigneId(e.target.value)}
                >
                  <option value="">{t("Aucune consigne")}</option>
                  {consignes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {t(c.titre)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="r-lien">{t("Lien du travail (optionnel)")}</Label>
              <Input
                id="r-lien"
                type="url"
                value={sLien}
                onChange={(e) => setSLien(e.target.value)}
                placeholder="https://docs.google.com/…"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="r-desc">{t("Description (optionnel)")}</Label>
              <Textarea
                id="r-desc"
                rows={3}
                value={sDescription}
                onChange={(e) => setSDescription(e.target.value)}
                placeholder={t("Décris brièvement ce que tu as fait…")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSubmit(false)}>
              {t("Annuler")}
            </Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {t("Soumettre")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Correction (mentor) ────────────────── */}
      <Dialog open={correction !== null} onOpenChange={(o) => !o && setCorrection(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("Corriger")} — {t(correction?.titre ?? "")}</DialogTitle>
            <DialogDescription>
              {correction?.apprenantNom} · {t("soumis le")}{" "}
              {correction ? formatDateTime(correction.dateSoumission) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="c-note">{t("Note / 20 *")}</Label>
              <Input
                id="c-note"
                type="number"
                min={0}
                max={20}
                step={0.5}
                value={cNote}
                onChange={(e) => setCNote(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="c-feedback">{t("Retour (optionnel)")}</Label>
              <Textarea
                id="c-feedback"
                rows={4}
                value={cFeedback}
                onChange={(e) => setCFeedback(e.target.value)}
                placeholder={t("Points forts, points à améliorer…")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCorrection(null)}>
              {t("Annuler")}
            </Button>
            <Button onClick={handleCorriger} disabled={corrigeSaving}>
              {corrigeSaving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {t("Valider la correction")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
