import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { feedbacks } from "@/lib/mock/data";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/app/mentorat")({
  head: () => ({ meta: [{ title: "Mentorat — Teach" }] }),
  component: Mentorat,
});

function Mentorat() {
  const mine = feedbacks.filter((f) => f.apprenantId === "u1");
  return (
    <>
      <PageHeader titre="Mentorat" description="Ton mentor t'accompagne tout au long du parcours." />
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 p-5">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-primary/10 text-primary">SC</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Sékou Camara</div>
            <div className="text-sm text-muted-foreground">Mentor — Freelance & Entrepreneuriat</div>
          </div>
          <Button onClick={() => toast.success("Demande de RDV envoyée")}>Demander un RDV</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Historique des feedback</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {mine.map((f) => (
            <div key={f.id} className="rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{f.mentorNom}</span>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{f.type}</Badge>
                  <span className="text-xs text-muted-foreground">{formatDate(f.date)}</span>
                </div>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{f.message}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Envoyer un message</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Textarea placeholder="Pose une question à ton mentor…" rows={4} />
          <div className="flex justify-end">
            <Button onClick={() => toast.success("Message envoyé")}>Envoyer</Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
