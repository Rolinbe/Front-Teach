import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/app/admin/contenus")({
  head: () => ({ meta: [{ title: "Contenus — Admin Teach" }] }),
  component: ContenusAdmin,
});

const semaines = [
  { semaine: "Semaine 25", titre: "Design UI avec Figma — module avancé", statut: "publié" },
  { semaine: "Semaine 26", titre: "Rédaction web — atelier SEO", statut: "planifié" },
  { semaine: "Semaine 27", titre: "Marketing digital — Meta Ads", statut: "brouillon" },
  { semaine: "Semaine 28", titre: "Gestion financière — trésorerie", statut: "brouillon" },
];

function ContenusAdmin() {
  return (
    <>
      <PageHeader titre="Planification des contenus" description="Nouveaux cours publiés chaque semaine." />
      <Card>
        <CardContent className="space-y-4 p-5">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Contenu planifié");
            }}
          >
            <div className="flex-1 space-y-1.5 min-w-[200px]">
              <Label>Titre du contenu</Label>
              <Input placeholder="Ex: Atelier prospection" />
            </div>
            <div className="space-y-1.5">
              <Label>Date de publication</Label>
              <Input type="date" />
            </div>
            <Button type="submit">Planifier</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {semaines.map((s) => (
              <li key={s.semaine} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground">{s.semaine}</div>
                  <div className="truncate font-medium">{s.titre}</div>
                </div>
                <Badge variant={s.statut === "publié" ? "secondary" : "outline"} className="capitalize">{s.statut}</Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
