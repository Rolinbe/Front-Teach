import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  listMyProjects,
  listPublicProjects,
  createProject,
  updateProject,
  deleteProject,
  PortfolioApiError,
  type PortfolioProject,
} from "@/api/portfolio";
import { formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import { Eye, EyeOff, FolderPlus, Globe, Link2, Loader2, Pencil, Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/app/portfolio")({
  head: () => ({ meta: [{ title: translate("Portfolio") }] }),
  component: Portfolio,
});

interface ProjectDraft {
  titre: string;
  description: string;
  url: string;
  tags: string;
  estPublic: boolean;
}

const emptyDraft: ProjectDraft = { titre: "", description: "", url: "", tags: "", estPublic: true };

function Portfolio() {
  const { t } = useI18n();
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [publicProjects, setPublicProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mine, publics] = await Promise.all([listMyProjects(), listPublicProjects(1, 30)]);
      setProjects(mine);
      setPublicProjects(publics.projects ?? []);
      setError(null);
    } catch (err: any) {
      setError(
        err instanceof PortfolioApiError ? err.message : t("Impossible de charger le portfolio."),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditingId(null);
    setDraft(emptyDraft);
    setOpen(true);
  }

  function openEdit(p: PortfolioProject) {
    setEditingId(p.id);
    setDraft({
      titre: p.titre,
      description: p.description ?? "",
      url: p.url ?? "",
      tags: (p.tags ?? []).join(", "),
      estPublic: p.estPublic,
    });
    setOpen(true);
  }

  async function handleSave() {
    if (!draft.titre.trim() || draft.titre.trim().length < 3) {
      toast.error(t("Le titre doit contenir au moins 3 caractères."));
      return;
    }
    setSubmitting(true);
    const payload = {
      titre: draft.titre.trim(),
      description: draft.description.trim() || undefined,
      url: draft.url.trim() || undefined,
      tags: draft.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      estPublic: draft.estPublic,
    };
    try {
      if (editingId) {
        await updateProject(editingId, payload);
        toast.success(t("Projet mis à jour !"));
      } else {
        await createProject(payload);
        toast.success(t("Projet ajouté à ton portfolio !"));
      }
      setOpen(false);
      load();
    } catch (err: any) {
      toast.error(
        err instanceof PortfolioApiError ? err.message : t("Erreur lors de l'enregistrement."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleVisibility(p: PortfolioProject) {
    try {
      await updateProject(p.id, { estPublic: !p.estPublic });
      toast.success(
        p.estPublic ? t("Projet masqué du portfolio public.") : t("Projet visible publiquement."),
      );
      load();
    } catch (err: any) {
      toast.error(
        err instanceof PortfolioApiError ? err.message : t("Erreur lors de la mise à jour."),
      );
    }
  }

  async function handleDelete(p: PortfolioProject) {
    if (!window.confirm(`${t("Supprimer le projet «")} ${t(p.titre)} » ?`)) return;
    try {
      await deleteProject(p.id);
      toast.success(t("Projet supprimé."));
      load();
    } catch (err: any) {
      toast.error(
        err instanceof PortfolioApiError ? err.message : t("Erreur lors de la suppression."),
      );
    }
  }

  return (
    <>
      <PageHeader
        titre={t("Portfolio")}
        description={t("Mets en avant tes projets et partage-les avec la communauté.")}
        action={
          <Button onClick={openCreate} className="gap-1.5">
            <Plus className="h-4 w-4" /> {t("Ajouter un projet")}
          </Button>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">{error}</CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("Mes projets (")}{projects.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {projects.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <FolderPlus className="h-10 w-10 text-muted-foreground" />
                  <p className="text-sm font-medium">{t("Aucun projet")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("Ajoute ton premier projet pour enrichir ton portfolio.")}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {projects.map((p) => (
                    <Card key={p.id} className="flex flex-col">
                      <CardContent className="flex flex-1 flex-col gap-2 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold leading-snug">{t(p.titre)}</h3>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 shrink-0"
                            onClick={() => handleToggleVisibility(p)}
                            title={p.estPublic ? t("Masquer") : t("Rendre public")}
                          >
                            {p.estPublic ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        {p.description ? (
                          <p className="line-clamp-3 text-sm text-muted-foreground">
                            {t(p.description)}
                          </p>
                        ) : null}
                        {p.tags?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {p.tags.map((tag) => (
                              <Badge key={tag} variant="outline" className="text-xs">
                                #{tag}
                              </Badge>
                            ))}
                          </div>
                        ) : null}
                        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Globe className="h-3.5 w-3.5" />
                            {p.estPublic ? t("Public") : t("Privé")}
                          </div>
                          <div className="flex gap-1">
                            {p.url ? (
                              <a href={p.url} target="_blank" rel="noreferrer">
                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                  <Link2 className="h-4 w-4" />
                                </Button>
                              </a>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEdit(p)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(p)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-base">{t("Portfolio public de la communauté")}</CardTitle>
            </CardHeader>
            <CardContent>
              {publicProjects.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t("Aucun projet public pour le moment.")}
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {publicProjects.map((p) => (
                    <Card key={p.id} className="bg-muted/30">
                      <CardContent className="flex flex-col gap-2 p-5">
                        <h3 className="font-semibold leading-snug">{t(p.titre)}</h3>
                        {p.description ? (
                          <p className="line-clamp-3 text-sm text-muted-foreground">
                            {t(p.description)}
                          </p>
                        ) : null}
                        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {p.auteur ? `${p.auteur.prenom} ${p.auteur.nom}` : t("Membre")}
                          </span>
                          <span>{formatDate(p.createdAt)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? t("Modifier le projet") : t("Nouveau projet")}</DialogTitle>
            <DialogDescription>
              {t("Ajoute un projet à ton portfolio pour le présenter à la communauté.")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-titre">{t("Titre")}</Label>
              <Input
                id="p-titre"
                placeholder={t("Ex : Application de gestion de formations")}
                value={draft.titre}
                onChange={(e) => setDraft({ ...draft, titre: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-desc">{t("Description")}</Label>
              <Textarea
                id="p-desc"
                rows={3}
                placeholder={t("Décris ton projet, les technologies utilisées…")}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-url">{t("Lien (URL)")}</Label>
              <Input
                id="p-url"
                placeholder="https://…"
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-tags">{t("Tags (séparés par des virgules)")}</Label>
              <Input
                id="p-tags"
                placeholder={t("web, mobile, react")}
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-sm font-medium">{t("Public")}</div>
                <div className="text-xs text-muted-foreground">
                  {t("Visible par la communauté dans le portfolio public.")}
                </div>
              </div>
              <Switch
                checked={draft.estPublic}
                onCheckedChange={(v) => setDraft({ ...draft, estPublic: v })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("Annuler")}
            </Button>
            <Button onClick={handleSave} disabled={submitting} className="gap-1.5">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? t("Enregistrer") : t("Ajouter")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
