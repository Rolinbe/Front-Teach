import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { users, progression } from "@/lib/mock/data";

export const Route = createFileRoute("/app/mentor/apprenants/")({
  head: () => ({ meta: [{ title: "Mes apprenants — Teach" }] }),
  component: ApprenantsList,
});

function ApprenantsList() {
  const apprenants = users.filter((u) => u.role === "apprenant");
  return (
    <>
      <PageHeader titre="Mes apprenants" description="Suivi et accompagnement individuel." />
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {apprenants.map((a) => {
              const prog = progression[a.id]?.[0]?.pourcentage ?? 0;
              const initials = a.nom.split(" ").map((p) => p[0]).slice(0, 2).join("");
              return (
                <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 p-4">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{a.nom}</div>
                    <div className="text-xs text-muted-foreground">{a.email}</div>
                  </div>
                  <Badge variant="secondary">{a.volet}</Badge>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/app/mentor/apprenants/$id" params={{ id: a.id }}>Voir ({prog}%)</Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
