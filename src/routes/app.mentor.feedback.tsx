import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { feedbacks, users } from "@/lib/mock/data";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/app/mentor/feedback")({
  head: () => ({ meta: [{ title: "Feedback — Teach" }] }),
  component: FeedbackPage,
});

function FeedbackPage() {
  return (
    <>
      <PageHeader titre="Feedback à donner" description="Travaux récents en attente de retour." />
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {feedbacks.map((f) => {
              const u = users.find((x) => x.id === f.apprenantId);
              return (
                <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{u?.nom}</span>
                      <Badge variant="secondary">{f.type}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{f.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(f.date)}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => toast.success("Traité")}>Marquer traité</Button>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
