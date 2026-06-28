import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formations } from "@/lib/mock/data";
import { BookOpen, Clock, User } from "lucide-react";

export const Route = createFileRoute("/app/formations/")({
  head: () => ({ meta: [{ title: "Formations — Teach" }] }),
  component: FormationsList,
});

function FormationsList() {
  const [q, setQ] = useState("");
  const [volet, setVolet] = useState<string>("tous");
  const [niveau, setNiveau] = useState<string>("tous");

  const filtered = formations.filter(
    (f) =>
      (volet === "tous" || f.volet === volet) &&
      (niveau === "tous" || f.niveau === niveau) &&
      f.titre.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <PageHeader titre="Catalogue de formations" description="Nouveaux contenus ajoutés chaque semaine." />
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-4">
          <Input
            placeholder="Rechercher…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-xs"
          />
          <Select value={volet} onValueChange={setVolet}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Volet" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous les volets</SelectItem>
              <SelectItem value="Freelance">Freelance</SelectItem>
              <SelectItem value="Business">Business</SelectItem>
            </SelectContent>
          </Select>
          <Select value={niveau} onValueChange={setNiveau}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Niveau" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous niveaux</SelectItem>
              <SelectItem value="Débutant">Débutant</SelectItem>
              <SelectItem value="Intermédiaire">Intermédiaire</SelectItem>
              <SelectItem value="Avancé">Avancé</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((f) => (
          <Link key={f.id} to="/app/formations/$id" params={{ id: f.id }}>
            <Card className="h-full transition-colors hover:border-primary/40">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{f.volet}</Badge>
                  <Badge variant="outline">{f.niveau}</Badge>
                  {f.nouveau && <Badge>Nouveau</Badge>}
                </div>
                <h3 className="font-semibold leading-snug">{f.titre}</h3>
                <p className="line-clamp-2 text-sm text-muted-foreground">{f.description}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {f.modules.length} modules</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {f.duree}</span>
                  <span className="flex items-center gap-1"><User className="h-3 w-3" /> {f.mentor}</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">Aucune formation ne correspond.</p>
      )}
    </>
  );
}
