import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useRole } from "@/lib/role-context";
import {
  getForumPost,
  createForumReply,
  toggleForumLike,
  moderateForumContent,
  ForumApiError,
  type ForumPost,
} from "@/api/forum";
import { formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import { ArrowLeft, Loader2, ShieldAlert, ThumbsUp } from "lucide-react";

export const Route = createFileRoute("/app/forum/$postId")({
  head: () => ({ meta: [{ title: `${translate("Post")} — ${translate("Forum TEACH")}` }] }),
  component: ForumDetail,
});

function initials(prenom?: string, nom?: string): string {
  return `${prenom?.[0] ?? ""}${nom?.[0] ?? ""}`.toUpperCase() || "?";
}

function ForumDetail() {
  const { t } = useI18n();
  const { postId } = Route.useParams();
  const navigate = useNavigate();
  const { role } = useRole();

  const [post, setPost] = useState<ForumPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reponse, setReponse] = useState("");
  const [sending, setSending] = useState(false);
  const [liking, setLiking] = useState(false);
  const [moderating, setModerating] = useState(false);

  const canModerate = role === "admin" || role === "mentor";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getForumPost(postId);
      setPost(data);
      setError(null);
    } catch (err: any) {
      setError(err instanceof ForumApiError ? err.message : t("Impossible de charger le post."));
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleReply() {
    if (!reponse.trim() || reponse.trim().length < 2) {
      toast.error(t("La réponse doit contenir au moins 2 caractères."));
      return;
    }
    setSending(true);
    try {
      await createForumReply(postId, reponse.trim());
      toast.success(t("Réponse publiée !"));
      setReponse("");
      load();
    } catch (err: any) {
      toast.error(err instanceof ForumApiError ? err.message : t("Erreur lors de l'envoi."));
    } finally {
      setSending(false);
    }
  }

  async function handleLike(replyId?: string) {
    setLiking(true);
    try {
      await toggleForumLike(postId, true, replyId);
      load();
    } catch (err: any) {
      toast.error(err instanceof ForumApiError ? err.message : t("Erreur lors du like."));
    } finally {
      setLiking(false);
    }
  }

  async function handleModerate(replyId?: string) {
    if (!window.confirm(t("Confirmer la suppression de ce contenu (modération) ?"))) return;
    setModerating(true);
    try {
      await moderateForumContent(postId, replyId);
      toast.success(replyId ? t("Réponse supprimée.") : t("Post supprimé."));
      if (replyId) {
        load();
      } else {
        navigate({ to: "/app/forum" });
      }
    } catch (err: any) {
      toast.error(err instanceof ForumApiError ? err.message : t("Erreur lors de la modération."));
    } finally {
      setModerating(false);
    }
  }

  return (
    <>
      <Link
        to="/app/forum"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> {t("Retour au forum")}
      </Link>

      {loading ? (
        <div className="mt-4 space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : error ? (
        <Card className="mt-4">
          <CardContent className="p-6 text-sm text-muted-foreground">{error}</CardContent>
        </Card>
      ) : post ? (
        <>
          <PageHeader
            titre={t(post.titre)}
            description={
              post.auteur
                ? `${t("Publié par")} ${post.auteur.prenom} ${post.auteur.nom} ${t("le")} ${formatDate(post.createdAt)}`
                : undefined
            }
          />

          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {initials(post.auteur?.prenom, post.auteur?.nom)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="text-sm font-medium">
                      {post.auteur ? `${post.auteur.prenom} ${post.auteur.nom}` : t("Anonyme")}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(post.createdAt)}
                    </div>
                  </div>
                </div>
                {post.tags?.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {t(post.contenu)}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => handleLike()}
                  disabled={liking}
                >
                  <ThumbsUp className="h-4 w-4" /> {post.likes}
                </Button>
                {canModerate && (
                  <Button
                    variant="destructive"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => handleModerate()}
                    disabled={moderating}
                  >
                    <ShieldAlert className="h-4 w-4" /> {t("Supprimer le post")}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <h2 className="mt-6 text-lg font-semibold">{t("Réponses")} ({post.replies?.length ?? 0})</h2>
          <div className="mt-3 space-y-3">
            {(post.replies?.length ?? 0) === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-muted-foreground">
                  {t("Aucune réponse pour le moment. Sois le premier à répondre !")}
                </CardContent>
              </Card>
            ) : (
              post.replies?.map((reply) => (
                <Card key={reply.id}>
                  <CardContent className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {initials(reply.auteur?.prenom, reply.auteur?.nom)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">
                          {reply.auteur ? `${reply.auteur.prenom} ${reply.auteur.nom}` : t("Anonyme")}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(reply.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-1"
                          onClick={() => handleLike(reply.id)}
                          disabled={liking}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" /> {reply.likes}
                        </Button>
                        {canModerate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1 text-destructive hover:text-destructive"
                            onClick={() => handleModerate(reply.id)}
                            disabled={moderating}
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                      {t(reply.contenu)}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <Card className="mt-6">
            <CardContent className="space-y-3 p-5">
              <Textarea
                rows={3}
                placeholder={t("Écris ta réponse…")}
                value={reponse}
                onChange={(e) => setReponse(e.target.value)}
              />
              <div className="flex justify-end">
                <Button onClick={handleReply} disabled={sending} className="gap-1.5">
                  {sending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("Répondre")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </>
  );
}
