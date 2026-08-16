import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { listForumPosts, createForumPost, ForumApiError, type ForumPost } from "@/api/forum";
import { formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import { MessageCircle, MessageSquarePlus, Plus, ThumbsUp } from "lucide-react";

export const Route = createFileRoute("/app/forum")({
  head: () => ({ meta: [{ title: `${translate("Forum Club TEACH")}` }] }),
  component: Forum,
});

function initials(prenom?: string, nom?: string): string {
  return `${prenom?.[0] ?? ""}${nom?.[0] ?? ""}`.toUpperCase() || "?";
}

function Forum() {
  const { t } = useI18n();
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [tags, setTags] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listForumPosts(1, 50);
      setPosts(data.posts ?? []);
      setError(null);
    } catch (err: any) {
      setError(err instanceof ForumApiError ? err.message : t("Impossible de charger le forum."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate() {
    if (!titre.trim() || titre.trim().length < 3) {
      toast.error(t("Le titre doit contenir au moins 3 caractères."));
      return;
    }
    if (!contenu.trim() || contenu.trim().length < 5) {
      toast.error(t("Le contenu doit contenir au moins 5 caractères."));
      return;
    }
    setSubmitting(true);
    try {
      await createForumPost({
        titre: titre.trim(),
        contenu: contenu.trim(),
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      toast.success(t("Post publié dans le Club TEACH !"));
      setOpen(false);
      setTitre("");
      setContenu("");
      setTags("");
      load();
    } catch (err: any) {
      toast.error(err instanceof ForumApiError ? err.message : t("Erreur lors de la publication."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        titre={t("Forum Club TEACH")}
        description={t("Échange avec la communauté : questions, conseils et projets.")}
        action={
          <Button onClick={() => setOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" /> {t("Nouveau post")}
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">{error}</CardContent>
        </Card>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <MessageCircle className="h-10 w-10 text-muted-foreground" />
            <p className="text-sm font-medium">{t("Aucun post pour le moment")}</p>
            <p className="text-sm text-muted-foreground">
              {t("Sois le premier à lancer une discussion !")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <Link key={post.id} to="/app/forum/$postId" params={{ postId: post.id }}>
              <Card className="transition-colors hover:border-primary/40 hover:bg-primary/5">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {initials(post.auteur?.prenom, post.auteur?.nom)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-semibold">{t(post.titre)}</h3>
                        {post.modere && <Badge variant="secondary">{t("Modéré")}</Badge>}
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {t(post.contenu)}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {post.auteur ? `${post.auteur.prenom} ${post.auteur.nom}` : t("Anonyme")}
                        </span>
                        <span>{formatDate(post.createdAt)}</span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          {post.nbReplies}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="h-3.5 w-3.5" />
                          {post.likes}
                        </span>
                        {post.tags?.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Nouveau post")}</DialogTitle>
            <DialogDescription>
              {t("Partage une question, un conseil ou ton expérience avec le Club TEACH.")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="post-titre">{t("Titre")}</Label>
              <Input
                id="post-titre"
                placeholder={t("Ex : Comment débuter sur le freelancing ?")}
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="post-contenu">{t("Contenu")}</Label>
              <Textarea
                id="post-contenu"
                rows={5}
                placeholder={t("Décris ton sujet en détail…")}
                value={contenu}
                onChange={(e) => setContenu(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="post-tags">{t("Tags (séparés par des virgules)")}</Label>
              <Input
                id="post-tags"
                placeholder={t("freelance, projet, aide")}
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("Annuler")}
            </Button>
            <Button onClick={handleCreate} disabled={submitting}>
              {submitting ? t("Publication…") : t("Publier")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
