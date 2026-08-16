import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listFeedbacks, type CoachFeedback } from "@/api/coach";
import { formatDateTime } from "@/lib/format";
import { toast } from "sonner";
import { MessageSquare } from "lucide-react";
import { translate, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/mentor/feedback")({
  head: () => ({ meta: [{ title: `${translate("Feedback")} — Teach` }] }),
  component: FeedbackPage,
});

function FeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<CoachFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useI18n();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listFeedbacks()
      .then((data) => {
        if (!cancelled) setFeedbacks(data);
      })
      .catch((err) => {
        if (!cancelled) toast.error(err.message || t("Erreur lors du chargement des retours"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader
        titre={t("Retours envoyés")}
        description={t("Historique des retours personnalisés adressés à vos apprenants.")}
      />
      <Card>
        <CardContent className="p-0">
          {loading && <p className="p-6 text-center text-sm text-muted-foreground">{t("Chargement…")}</p>}
          {!loading && feedbacks.length === 0 && (
            <div className="flex flex-col items-center gap-2 p-10 text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {t("Aucun retour envoyé pour l'instant.")}
              </p>
            </div>
          )}
          {!loading && feedbacks.length > 0 && (
            <ul className="divide-y">
              {feedbacks.map((f) => (
                <li
                  key={f.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/app/mentor/apprenants/$id"
                        params={{ id: f.apprenantId }}
                        className="font-medium hover:underline"
                      >
                        {f.apprenantNom}
                      </Link>
                      {f.formationTitre && <Badge variant="secondary">{t(f.formationTitre)}</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{t(f.contenu)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateTime(f.createdAt)}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/app/mentor/apprenants/$id" params={{ id: f.apprenantId }}>
                      {t("Voir l'apprenant")}
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
