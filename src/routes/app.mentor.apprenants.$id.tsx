import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getApprenantDetail,
  sendFeedback,
  validateProgression,
  type CoachApprenantDetail,
  type ApprenantProgression,
} from "@/api/coach";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";
import { BadgeCheck, Send, MessageSquare } from "lucide-react";
import { translate, useI18n } from "@/lib/i18n";

function ApprenantNotFound() {
  const { t } = useI18n();
  return <p>{t("Apprenant introuvable.")}</p>;
}

export const Route = createFileRoute("/app/mentor/apprenants/$id")({
  head: () => ({ meta: [{ title: `${translate("Apprenant")} — Teach` }] }),
  component: ApprenantDetail,
  notFoundComponent: ApprenantNotFound,
});

const NIVEAUX: Record<string, string> = {
  NON_DEMARRE: "Non démarré",
  DEBUTANT: "Débutant",
  INTERMEDIAIRE: "Intermédiaire",
  AVANCE: "Avancé",
  COMPLETE: "Complet",
};

function initials(prenom: string, nom: string): string {
  return `${prenom?.[0] ?? ""}${nom?.[0] ?? ""}`.toUpperCase() || "?";
}

function ApprenantDetail() {
  const { id } = Route.useParams();
  const [apprenant, setApprenant] = useState<CoachApprenantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [contenu, setContenu] = useState("");
  const [formationId, setFormationId] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [validating, setValidating] = useState<string | null>(null);
  const { t } = useI18n();

  const load = () => {
    setLoading(true);
    getApprenantDetail(id)
      .then(setApprenant)
      .catch((err) => toast.error(err.message || t("Erreur lors du chargement de l'apprenant")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <p className="text-sm text-muted-foreground">{t("Chargement…")}</p>;
  if (!apprenant) throw notFound();

  const handleSubmit = async () => {
    if (contenu.trim().length < 3) {
      toast.error(t("Le feedback doit contenir au moins 3 caractères"));
      return;
    }
    setSending(true);
    try {
      await sendFeedback({
        apprenantId: apprenant.id,
        formationId: formationId || null,
        contenu: contenu.trim(),
      });
      toast.success(t("Feedback envoyé à l'apprenant"));
      setContenu("");
      setFormationId("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("Erreur lors de l'envoi du feedback"));
    } finally {
      setSending(false);
    }
  };

  const fullName = `${apprenant.prenom} ${apprenant.nom}`;

  const handleToggleValidation = async (p: ApprenantProgression) => {
    setValidating(p.progressionId);
    try {
      await validateProgression(p.progressionId, { valide: !p.validationMentor });
      toast.success(p.validationMentor ? t("Validation révoquée") : t("Niveau validé"));
      load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : t("Erreur lors de la validation de la progression"),
      );
    } finally {
      setValidating(null);
    }
  };

  return (
    <>
      <PageHeader
        titre={fullName}
        description={`${apprenant.email} · Volet ${apprenant.volet ?? "—"}`}
        action={
          <Button asChild size="sm" variant="outline">
            <Link
              to="/app/mentorat"
              search={{ avec: apprenant.id, nom: fullName }}
            >
              <MessageSquare className="mr-1 h-4 w-4" /> {t("Discuter")}
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">{t("Progression")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {apprenant.progressions.length === 0 && (
              <p className="text-sm text-muted-foreground">{t("Aucune formation en cours.")}</p>
            )}
            {apprenant.progressions.map((p) => (
              <div key={p.formationId} className="space-y-2 rounded-md border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">{t(p.formationTitre)}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{t(NIVEAUX[p.niveau] ?? p.niveau)}</Badge>
                    {p.validationMentor ? (
                      <Badge variant="secondary">{t("Validée")}</Badge>
                    ) : (
                      <Badge variant="outline">{t("À valider")}</Badge>
                    )}
                  </div>
                </div>
                <Progress value={p.pourcentage} className="h-2" />
                <div className="flex flex-wrap items-center justify-between text-xs text-muted-foreground">
                  <span>{p.pourcentage}%</span>
                  {p.dateDerniereActivite && (
                    <span>Actif le {formatDate(p.dateDerniereActivite)}</span>
                  )}
                  <span>{Math.round((p.tempsTotalPasse ?? 0) / 60)} min passées</span>
                </div>
                <Button
                  size="sm"
                  variant={p.validationMentor ? "outline" : "default"}
                  disabled={validating === p.progressionId}
                  onClick={() => handleToggleValidation(p)}
                >
                  <BadgeCheck className="mr-1 h-4 w-4" />
                  {validating === p.progressionId
                    ? t("Enregistrement…")
                    : p.validationMentor
                      ? t("Révoquer la validation")
                      : t("Valider le niveau")}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Profil")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-primary/10 text-primary">
                {initials(apprenant.prenom, apprenant.nom)}
              </AvatarFallback>
            </Avatar>
            <div className="text-sm">
              <p className="font-medium">{fullName}</p>
              <p className="text-muted-foreground">{apprenant.email}</p>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 text-sm">
              <div className="rounded-md border p-2">
                <p className="text-xs text-muted-foreground">{t("Niveau global")}</p>
                <p className="font-medium">{apprenant.niveauGlobal}</p>
              </div>
              <div className="rounded-md border p-2">
                <p className="text-xs text-muted-foreground">{t("Note moyenne")}</p>
                <p className="font-medium">{apprenant.noteMoyenne ?? "—"}</p>
              </div>
            </div>
            {apprenant.derniereConnexion && (
              <p className="text-xs text-muted-foreground">
                Dernière connexion : {formatDate(apprenant.derniereConnexion)}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Consignes reçues")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {apprenant.consignes.length === 0 && (
              <p className="text-sm text-muted-foreground">{t("Aucune consigne envoyée.")}</p>
            )}
            {apprenant.consignes.map((c) => (
              <div key={c.id} className="rounded-md border p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{t(c.titre)}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(c.date)}</span>
                </div>
                {c.description && (
                  <p className="mt-1 text-xs text-muted-foreground">{t(c.description)}</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Feedback")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {apprenant.feedbacks.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {t("Aucun retour envoyé pour l'instant.")}
              </p>
            )}
            {apprenant.feedbacks.map((f) => (
              <div key={f.id} className="rounded-md border p-3 text-sm">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {f.formationTitre ? t(f.formationTitre) : t("Retour global")} · {formatDate(f.createdAt)}
                  </span>
                </div>
                <p>{t(f.contenu)}</p>
              </div>
            ))}
            <div className="space-y-2">
              <Textarea
                placeholder={t("Laisser un retour personnalisé…")}
                rows={3}
                value={contenu}
                onChange={(e) => setContenu(e.target.value)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Select value={formationId} onValueChange={setFormationId}>
                  <SelectTrigger className="w-full sm:w-[220px]">
                    <SelectValue placeholder={t("Formation (optionnel)")} />
                  </SelectTrigger>
                  <SelectContent>
                    {apprenant.progressions.map((p) => (
                      <SelectItem key={p.formationId} value={p.formationId}>
                        {t(p.formationTitre)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleSubmit} disabled={sending}>
                  <Send className="mr-1 h-4 w-4" /> {t("Envoyer")}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("Résultats des quiz")}</CardTitle>
        </CardHeader>
        <CardContent>
          {apprenant.quizs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("Aucun quiz passé pour l'instant.")}
            </p>
          ) : (
            <ul className="divide-y">
              {apprenant.quizs.map((q) => (
                <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{t(q.quizTitre)}</div>
                    <div className="text-xs text-muted-foreground">
                      {q.formationTitre ? t(q.formationTitre) : "—"} · {formatDate(q.date)} · Tentative{" "}
                      {q.nbTentative}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{q.pourcentage}%</span>
                    <Badge variant={q.reussi ? "secondary" : "outline"}>
                      {q.reussi ? t("Réussi") : t("À retravailler")}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
