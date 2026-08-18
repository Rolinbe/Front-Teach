import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarDays,
  MessageSquare,
  Video,
  Loader2,
  Trash2,
  Plus,
  CalendarClock,
  Megaphone,
  Clock,
  Link2,
} from "lucide-react";
import { toast } from "sonner";
import { useRole } from "@/lib/role-context";
import { formatDateTime, formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import {
  listConsignes,
  createConsigne,
  deleteConsigne,
  ConsignesApiError,
  type Consigne,
  type ConsigneType,
} from "@/api/consignes";
import {
  listRdvs,
  updateRdvStatut,
  genererLienVisio,
  RdvApiError,
  type Rdv,
  type RdvStatut,
} from "@/api/rdv";
import { listAnnonces, AnnonceApiError, type Annonce } from "@/api/annonces";
import {
  listDisponibilites,
  createDisponibilite,
  deleteDisponibilite,
  DisponibiliteApiError,
  type Disponibilite,
} from "@/api/disponibilites";
import { searchApprenants, type CoachApprenant } from "@/api/coach";

export const Route = createFileRoute("/app/calendrier")({
  head: () => ({ meta: [{ title: `${translate("Calendrier")} — Teach` }] }),
  component: Cal,
});

const TYPE_CONFIG: Record<
  ConsigneType,
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  CONSIGNE: { label: "Consigne", icon: MessageSquare, tone: "bg-primary/10 text-primary" },
  SESSION: { label: "Session", icon: Video, tone: "bg-teal-500/10 text-teal-700" },
  RDV: {
    label: "RDV",
    icon: CalendarDays,
    tone: "bg-amber-500/15 text-amber-700",
  },
};

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function useConsignes() {
  const { t } = useI18n();
  const [consignes, setConsignes] = useState<Consigne[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listConsignes();
      setConsignes(data);
    } catch (err: any) {
      setError(
        err instanceof ConsignesApiError ? err.message : t("Impossible de charger le calendrier."),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return { consignes, loading, error, reload: load };
}

const RDV_STATUT_LABEL: Record<RdvStatut, string> = {
  EN_ATTENTE: "En attente",
  CONFIRME: "Confirmé",
  ANNULE: "Annulé",
  TERMINE: "Terminé",
  EXPIRE: "Expiré",
};

function useRdvs() {
  const { t } = useI18n();
  const [rdvs, setRdvs] = useState<Rdv[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listRdvs();
      setRdvs(data);
    } catch (err: any) {
      setError(err instanceof RdvApiError ? err.message : t("Impossible de charger les rendez-vous."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return { rdvs, loading, error, reload: load };
}

function useDisponibilites() {
  const { t } = useI18n();
  const [dispos, setDispos] = useState<Disponibilite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listDisponibilites();
      setDispos(data);
    } catch (err: any) {
      setError(
        err instanceof DisponibiliteApiError
          ? err.message
          : t("Impossible de charger les disponibilités."),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return { dispos, loading, error, reload: load };
}

function useAnnonces() {
  const { t } = useI18n();
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAnnonces();
      setAnnonces(data);
    } catch (err: any) {
      setError(
        err instanceof AnnonceApiError ? err.message : t("Impossible de charger les annonces."),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return { annonces, loading, error, reload: load };
}

function Cal() {
  const { t } = useI18n();
  const { role } = useRole();
  const isMentor = role === "mentor" || role === "admin";

  return (
    <>
      <PageHeader
        titre={t("Calendrier")}
        description={
          isMentor
            ? t("Publie des consignes et des sessions pour tes apprenants.")
            : t("Tes prochaines sessions et consignes de mentors.")
        }
      />
      {isMentor ? <CalendrierMentor /> : <CalendrierApprenant />}
    </>
  );
}

function CalendrierApprenant() {
  const { t } = useI18n();
  const { consignes, loading, error, reload } = useConsignes();
  const {
    annonces,
    loading: annoncesLoading,
    error: annoncesError,
    reload: reloadAnnonces,
  } = useAnnonces();
  const sorted = [...consignes].sort((a, b) => a.date.localeCompare(b.date));
  const now = new Date();
  const nextIndex = sorted.findIndex((e) => new Date(e.date) >= now);

  return (
    <div className="grid gap-6">
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement du calendrier…")}
            </div>
          ) : error ? (
            <div className="p-6">
              <p className="text-sm text-destructive">{error}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => reload()}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : sorted.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
              <CalendarClock className="h-8 w-8" />
              {t("Aucune consigne planifiée pour le moment.")}
            </div>
          ) : (
            <ul className="divide-y">
              {sorted.map((e, i) => {
                const cfg = TYPE_CONFIG[e.type] ?? TYPE_CONFIG.CONSIGNE;
                const Icon = cfg.icon;
                const isNext = i === nextIndex && nextIndex !== -1;
                return (
                  <li
                    key={e.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4"
                  >
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${cfg.tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-medium">{t(e.titre)}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatDateTime(e.date)}
                        {e.mentorNom ? ` · ${e.mentorNom}` : ""}
                        {e.formationTitre ? ` · ${t(e.formationTitre)}` : ""}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge variant="secondary" className="capitalize">
                        {t(cfg.label)}
                      </Badge>
                      {isNext && <Badge>{t("Prochain")}</Badge>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Megaphone className="h-4 w-4" /> {t("Annonces de tes mentors")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {annoncesLoading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement des annonces…")}
            </div>
          ) : annoncesError ? (
            <div className="p-6">
              <p className="text-sm text-destructive">{annoncesError}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => reloadAnnonces()}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : annonces.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
              <Megaphone className="h-8 w-8" />
              {t("Aucune annonce de tes mentors pour le moment.")}
            </div>
          ) : (
            <ul className="divide-y">
              {annonces.map((a) => (
                <li key={a.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{t(a.titre)}</span>
                    <Badge variant="secondary" className="capitalize">
                      {a.type === "RESSOURCE" ? t("Ressource") : t("Annonce")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{t(a.contenu)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {a.mentorNom} · {formatDate(a.createdAt)}
                    </span>
                    {a.lien ? (
                      <a
                        href={a.lien}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <Link2 className="h-3.5 w-3.5" /> {t("Voir la ressource")}
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CalendrierMentor() {
  const { t } = useI18n();
  const { consignes, loading, error, reload } = useConsignes();
  const { rdvs, loading: rdvsLoading, error: rdvsError, reload: reloadRdvs } = useRdvs();
  const {
    dispos,
    loading: disposLoading,
    error: disposError,
    reload: reloadDispos,
  } = useDisponibilites();
  const [updatingRdv, setUpdatingRdv] = useState<string | null>(null);
  const [generatingVisioId, setGeneratingVisioId] = useState<string | null>(null);
  const [savingDispo, setSavingDispo] = useState(false);
  const [deletingDispoId, setDeletingDispoId] = useState<string | null>(null);

  const [dispoDate, setDispoDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  const [dispoDebut, setDispoDebut] = useState("09:00");
  const [dispoFin, setDispoFin] = useState("11:00");

  const [apprenantQ, setApprenantQ] = useState("");
  const [apprenantResults, setApprenantResults] = useState<CoachApprenant[]>([]);
  const [apprenantSel, setApprenantSel] = useState<CoachApprenant | null>(null);
  const [searchingApp, setSearchingApp] = useState(false);

  useEffect(() => {
    if (apprenantSel || apprenantQ.trim().length < 2) {
      setApprenantResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingApp(true);
      try {
        const results = await searchApprenants(apprenantQ.trim());
        setApprenantResults(results);
      } catch {
        setApprenantResults([]);
      } finally {
        setSearchingApp(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [apprenantQ, apprenantSel]);

  const [titre, setTitre] = useState("");
  const [titreMg, setTitreMg] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionMg, setDescriptionMg] = useState("");
  const [date, setDate] = useState(toLocalInputValue(new Date(Date.now() + 86400000)));
  const [type, setType] = useState<ConsigneType>("CONSIGNE");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (titre.trim().length < 2) {
      toast.error(t("Le titre doit contenir au moins 2 caractères."));
      return;
    }
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      toast.error(t("Choisis une date et une heure valides."));
      return;
    }

    setSaving(true);
    try {
      await createConsigne({
        titre: titre.trim(),
        titreMg: titreMg.trim() || undefined,
        description: description.trim() || null,
        descriptionMg: descriptionMg.trim() || undefined,
        date: dateObj.toISOString(),
        type,
        apprenantId: apprenantSel?.id ?? null,
      });
      toast.success(t("Consigne publiée. Les apprenants ont été notifiés."));
      setTitre("");
      setTitreMg("");
      setDescription("");
      setDescriptionMg("");
      setDate(toLocalInputValue(new Date(Date.now() + 86400000)));
      setType("CONSIGNE");
      setApprenantSel(null);
      setApprenantQ("");
      await reload();
    } catch (err: any) {
      toast.error(
        err instanceof ConsignesApiError ? err.message : t("Erreur lors de la publication."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteConsigne(id);
      toast.success(t("Consigne supprimée."));
      await reload();
    } catch (err: any) {
      toast.error(
        err instanceof ConsignesApiError ? err.message : t("Erreur lors de la suppression."),
      );
    } finally {
      setDeletingId(null);
    }
  }

  const sorted = [...consignes].sort((a, b) => a.date.localeCompare(b.date));

  const handleRdvStatut = async (id: string, statut: RdvStatut) => {
    setUpdatingRdv(id);
    try {
      await updateRdvStatut(id, statut);
      toast.success(t("Rendez-vous mis à jour."));
      await reloadRdvs();
    } catch (err: any) {
      toast.error(
        err instanceof RdvApiError ? err.message : t("Erreur lors de la mise à jour du RDV."),
      );
    } finally {
      setUpdatingRdv(null);
    }
  };

  const handleGenererVisio = async (id: string) => {
    setGeneratingVisioId(id);
    try {
      const rdv = await genererLienVisio(id);
      toast.success(t("Lien de visioconférence créé."));
      await reloadRdvs();
    } catch (err: any) {
      toast.error(
        err instanceof RdvApiError ? err.message : t("Erreur lors de la génération du lien."),
      );
    } finally {
      setGeneratingVisioId(null);
    }
  };

  const handleCopierVisio = async (lien: string) => {
    try {
      await navigator.clipboard.writeText(lien);
      toast.success(t("Lien de visio copié."));
    } catch {
      toast.error(t("Impossible de copier le lien."));
    }
  };

  const sortedRdvs = [...rdvs].sort((a, b) => a.dateRdv.localeCompare(b.dateRdv));

  async function handleAddDispo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dispoDate) {
      toast.error(t("Choisis une date."));
      return;
    }
    if (dispoFin <= dispoDebut) {
      toast.error(t("L'heure de fin doit être postérieure à l'heure de début."));
      return;
    }

    setSavingDispo(true);
    try {
      await createDisponibilite({
        date: dispoDate,
        heureDebut: dispoDebut,
        heureFin: dispoFin,
      });
      toast.success(t("Disponibilité ajoutée."));
      setDispoDebut("09:00");
      setDispoFin("11:00");
      await reloadDispos();
    } catch (err: any) {
      toast.error(err instanceof DisponibiliteApiError ? err.message : t("Erreur lors de l'ajout."));
    } finally {
      setSavingDispo(false);
    }
  }

  async function handleDeleteDispo(id: string) {
    setDeletingDispoId(id);
    try {
      await deleteDisponibilite(id);
      toast.success(t("Disponibilité supprimée."));
      await reloadDispos();
    } catch (err: any) {
      toast.error(
        err instanceof DisponibiliteApiError ? err.message : t("Erreur lors de la suppression."),
      );
    } finally {
      setDeletingDispoId(null);
    }
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4" /> {t("Publier une consigne")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <Label htmlFor="c-titre">{t("Titre")}</Label>
                <Input
                  id="c-titre"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  placeholder={t("Ex. Consigne : rendre l'exercice positionnement")}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-desc">{t("Description")}</Label>
                <Textarea
                  id="c-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t("Détails de la consigne…")}
                  rows={3}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="c-date">{t("Date & heure")}</Label>
                  <Input
                    id="c-date"
                    type="datetime-local"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("Type")}</Label>
                  <Select value={type} onValueChange={(v) => setType(v as ConsigneType)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={t("Type")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CONSIGNE">{t("Consigne")}</SelectItem>
                      <SelectItem value="SESSION">{t("Session")}</SelectItem>
                      <SelectItem value="RDV">{t("RDV")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("Apprenant ciblé (optionnel)")}</Label>
                {apprenantSel ? (
                  <div className="flex items-center justify-between rounded-md border px-3 py-2">
                    <span className="text-sm">
                      {apprenantSel.prenom} {apprenantSel.nom}{" "}
                      <span className="text-muted-foreground">({apprenantSel.email})</span>
                    </span>
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        setApprenantSel(null);
                        setApprenantQ("");
                        setApprenantResults([]);
                      }}
                    >
                      {t("Retirer")}
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <Input
                      value={apprenantQ}
                      onChange={(e) => setApprenantQ(e.target.value)}
                      placeholder={t("Rechercher un apprenant (nom, prénom, email)…")}
                    />
                    {searchingApp && (
                      <p className="mt-1 text-xs text-muted-foreground">{t("Recherche…")}</p>
                    )}
                    {!searchingApp && apprenantResults.length > 0 && (
                      <div className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-md border bg-background shadow-md">
                        {apprenantResults.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-accent"
                            onClick={() => {
                              setApprenantSel(a);
                              setApprenantQ("");
                              setApprenantResults([]);
                            }}
                          >
                            <span>
                              {a.prenom} {a.nom}
                            </span>
                            <span className="text-xs text-muted-foreground">{a.email}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex">
                <Button type="submit" disabled={saving} className="w-full sm:ml-auto sm:w-auto">
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  {t("Publier")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Mes consignes")}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
              </div>
            ) : error ? (
              <div className="p-6">
                <p className="text-sm text-destructive">{error}</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={() => reload()}>
                  {t("Réessayer")}
                </Button>
              </div>
            ) : sorted.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
                <CalendarClock className="h-8 w-8" />
                {t("Tu n'as encore rien publié.")}
              </div>
            ) : (
              <ul className="divide-y">
                {sorted.map((e) => {
                  const cfg = TYPE_CONFIG[e.type] ?? TYPE_CONFIG.CONSIGNE;
                  const Icon = cfg.icon;
                  return (
                    <li
                      key={e.id}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4"
                    >
                      <div
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${cfg.tone}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-medium">{t(e.titre)}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatDateTime(e.date)}
                          {e.description ? ` · ${t(e.description)}` : ""}
                          {e.apprenantNom ? ` · ${t("pour")} ${e.apprenantNom}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">
                          {t(cfg.label)}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(e.id)}
                          disabled={deletingId === e.id}
                          aria-label={t("Supprimer la consigne")}
                        >
                          {deletingId === e.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("Rendez-vous de coaching")}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {rdvsLoading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement des rendez-vous…")}
            </div>
          ) : rdvsError ? (
            <div className="p-6">
              <p className="text-sm text-destructive">{rdvsError}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => reloadRdvs()}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : sortedRdvs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
              <CalendarClock className="h-8 w-8" />
              {t("Aucun rendez-vous planifié.")}
            </div>
          ) : (
            <ul className="divide-y">
              {sortedRdvs.map((r) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {r.abonneNom ?? t("Abonné")} · {formatDateTime(r.dateRdv)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {r.dureeMinute} min
                      {r.motif ? ` · ${t(r.motif)}` : ""}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <Badge
                      variant={r.statut === "EN_ATTENTE" ? "outline" : "secondary"}
                      className="capitalize"
                    >
                      {t(RDV_STATUT_LABEL[r.statut])}
                    </Badge>
                    {r.statut === "EN_ATTENTE" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updatingRdv === r.id}
                        onClick={() => handleRdvStatut(r.id, "CONFIRME")}
                      >
                        {t("Confirmer")}
                      </Button>
                    )}
                    {r.statut === "CONFIRME" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updatingRdv === r.id}
                        onClick={() => handleRdvStatut(r.id, "TERMINE")}
                      >
                        {t("Terminer")}
                      </Button>
                    )}
                    {(r.statut === "EN_ATTENTE" || r.statut === "CONFIRME") &&
                      (r.lienVisio ? (
                        <>
                          <Button size="sm" asChild variant="outline">
                            <a href={r.lienVisio} target="_blank" rel="noreferrer">
                              <Video className="mr-1 h-3.5 w-3.5" /> {t("Rejoindre")}
                            </a>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCopierVisio(r.lienVisio!)}
                          >
                            {t("Copier le lien")}
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={generatingVisioId === r.id}
                          onClick={() => handleGenererVisio(r.id)}
                        >
                          {generatingVisioId === r.id ? (
                            <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Video className="mr-1 h-3.5 w-3.5" />
                          )}
                          {t("Lien visio")}
                        </Button>
                      ))}
                    {(r.statut === "EN_ATTENTE" || r.statut === "CONFIRME") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={updatingRdv === r.id}
                        onClick={() => handleRdvStatut(r.id, "ANNULE")}
                      >
                        {t("Annuler")}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4" /> {t("Mes disponibilités")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-4" onSubmit={handleAddDispo}>
            <div className="space-y-1.5">
              <Label htmlFor="d-date">{t("Date")}</Label>
              <Input
                id="d-date"
                type="date"
                value={dispoDate}
                onChange={(e) => setDispoDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-debut">{t("Début")}</Label>
              <Input
                id="d-debut"
                type="time"
                value={dispoDebut}
                onChange={(e) => setDispoDebut(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-fin">{t("Fin")}</Label>
              <Input
                id="d-fin"
                type="time"
                value={dispoFin}
                onChange={(e) => setDispoFin(e.target.value)}
                required
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={savingDispo} className="w-full">
                {savingDispo ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                {t("Ajouter")}
              </Button>
            </div>
          </form>
        </CardContent>
        <CardContent className="p-0">
          {disposLoading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement…")}
            </div>
          ) : disposError ? (
            <div className="p-6">
              <p className="text-sm text-destructive">{disposError}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => reloadDispos()}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : dispos.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <Clock className="h-7 w-7" />
              {t("Aucune disponibilité définie.")}
            </div>
          ) : (
            <ul className="divide-y">
              {dispos.map((d) => (
                <li
                  key={d.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {formatDate(d.date)} · {d.heureDebut} – {d.heureFin}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {d.statut === "LIBRE" ? t("Libre") : t("Occupée")}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={d.statut === "LIBRE" ? "outline" : "secondary"}>
                      {d.statut === "LIBRE" ? t("Libre") : t("Occupée")}
                    </Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDeleteDispo(d.id)}
                      disabled={deletingDispoId === d.id}
                      aria-label={t("Supprimer la disponibilité")}
                    >
                      {deletingDispoId === d.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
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
