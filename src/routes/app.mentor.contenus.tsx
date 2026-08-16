import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Badge } from "@/components/ui/badge";
import { Megaphone, Link2, Loader2, Plus, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";
import {
  listAnnonces,
  createAnnonce,
  deleteAnnonce,
  AnnonceApiError,
  type Annonce,
  type AnnonceType,
} from "@/api/annonces";
import { translate, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/mentor/contenus")({
  head: () => ({ meta: [{ title: `${translate("Publier un contenu")} — Teach` }] }),
  component: ContenusMentor,
});

function useAnnonces() {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAnnonces();
      setAnnonces(data);
    } catch (err: any) {
      setError(
        err instanceof AnnonceApiError ? err.message : t("Impossible de charger les publications."),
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

const ANNONCE_TYPE_LABEL: Record<AnnonceType, string> = {
  ANNONCE: "Annonce",
  RESSOURCE: "Ressource",
};

function ContenusMentor() {
  const { annonces, loading, error, reload } = useAnnonces();
  const { t } = useI18n();

  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [type, setType] = useState<AnnonceType>("ANNONCE");
  const [lien, setLien] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (titre.trim().length < 2) {
      toast.error(t("Le titre doit contenir au moins 2 caractères."));
      return;
    }
    if (contenu.trim().length < 2) {
      toast.error(t("Le contenu est requis."));
      return;
    }

    setSaving(true);
    try {
      await createAnnonce({
        titre: titre.trim(),
        contenu: contenu.trim(),
        type,
        lien: type === "RESSOURCE" && lien.trim() ? lien.trim() : null,
      });
      toast.success(type === "RESSOURCE" ? t("Ressource publiée.") : t("Annonce publiée."));
      setTitre("");
      setContenu("");
      setLien("");
      setType("ANNONCE");
      await reload();
    } catch (err: any) {
      toast.error(
        err instanceof AnnonceApiError ? err.message : t("Erreur lors de la publication."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteAnnonce(id);
      toast.success(t("Publication supprimée."));
      await reload();
    } catch (err: any) {
      toast.error(
        err instanceof AnnonceApiError ? err.message : t("Erreur lors de la suppression."),
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <PageHeader
        titre={t("Publier un contenu")}
        description={t("Publie une annonce ou partage une ressource complémentaire à tes apprenants.")}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4" /> {t("Nouvelle publication")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <Label htmlFor="a-titre">{t("Titre")}</Label>
                <Input
                  id="a-titre"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  placeholder={t("Ex: Nouvelle session de coaching")}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("Type")}</Label>
                <Select
                  value={type}
                  onValueChange={(v) => setType(v as AnnonceType)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("Type")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ANNONCE">{t("Annonce")}</SelectItem>
                    <SelectItem value="RESSOURCE">{t("Ressource complémentaire")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="a-contenu">{t("Contenu")}</Label>
                <Textarea
                  id="a-contenu"
                  value={contenu}
                  onChange={(e) => setContenu(e.target.value)}
                  placeholder={t("Détails de la publication…")}
                  rows={4}
                  required
                />
              </div>
              {type === "RESSOURCE" && (
                <div className="space-y-1.5">
                  <Label htmlFor="a-lien">{t("Lien (optionnel)")}</Label>
                  <Input
                    id="a-lien"
                    value={lien}
                    onChange={(e) => setLien(e.target.value)}
                    placeholder="https://…"
                    type="url"
                  />
                </div>
              )}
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
            <CardTitle className="text-base">{t("Mes publications")}</CardTitle>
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
            ) : annonces.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
                <Megaphone className="h-8 w-8" />
                {t("Tu n'as encore rien publié.")}
              </div>
            ) : (
              <ul className="divide-y">
                {annonces.map((a) => (
                  <li key={a.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-medium">{t(a.titre)}</span>
                          <Badge variant="secondary" className="capitalize">
                            {t(ANNONCE_TYPE_LABEL[a.type])}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{t(a.contenu)}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span>{formatDate(a.createdAt)}</span>
                          {a.formationTitre ? <span>· {t(a.formationTitre)}</span> : null}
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
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(a.id)}
                        disabled={deletingId === a.id}
                        aria-label={t("Supprimer la publication")}
                      >
                        {deletingId === a.id ? (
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
      </div>
    </>
  );
}
