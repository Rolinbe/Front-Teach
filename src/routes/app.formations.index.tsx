import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
import { listFormations, Formation } from "@/api/formations";
import { BookOpen, Clock, User } from "lucide-react";

export const Route = createFileRoute("/app/formations/")({
  head: () => ({ meta: [{ title: "Formations — Teach" }] }),
  component: FormationsList,
});

function FormationsList() {
  const [q, setQ] = useState("");
  const [volet, setVolet] = useState<string>("tous");
  const [niveau, setNiveau] = useState<string>("tous");

  const [formations, setFormations] = useState<Formation[]>([]);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(12);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function fetch() {
      setLoading(true);
      setError(null);
      try {
        const params = {
          page,
          limit,
          search: q || undefined,
          volet: volet !== "tous" ? volet : undefined,
          niveau: niveau !== "tous" ? niveau : undefined,
        } as any;

        const resp = await listFormations(params);
        if (!mounted) return;
        setFormations(resp.data ?? resp.data);
        setTotalPages(resp.totalPages ?? Math.max(1, Math.ceil((resp.total ?? 0) / limit)));
      } catch (err: any) {
        setError(err.message || "Erreur lors du chargement des formations.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetch();
    return () => {
      mounted = false;
    };
  }, [page, limit, q, volet, niveau]);

  const filtered = formations.filter(
    (f) =>
      (volet === "tous" || String(f.volet) === volet) &&
      (niveau === "tous" || String(f.niveau) === niveau) &&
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
              <SelectItem value="FREELANCE">Freelance</SelectItem>
              <SelectItem value="BUSINESS">Business</SelectItem>
            </SelectContent>
          </Select>
          <Select value={niveau} onValueChange={setNiveau}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Niveau" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous niveaux</SelectItem>
              <SelectItem value="DEBUTANT">Débutant</SelectItem>
              <SelectItem value="INTERMEDIAIRE">Intermédiaire</SelectItem>
              <SelectItem value="AVANCE">Avancé</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading && <p className="text-center py-8">Chargement des formations…</p>}
      {error && <p className="text-center py-8 text-destructive">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((f) => (
          <Link key={f.id} to="/app/formations/$id" params={{ id: f.id }}>
            <Card className="h-full transition-colors hover:border-primary/40">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{String(f.volet)}</Badge>
                  <Badge variant="outline">{String(f.niveau)}</Badge>
                </div>
                <h3 className="font-semibold leading-snug">{f.titre}</h3>
                <p className="line-clamp-2 text-sm text-muted-foreground">{f.description}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {f.nombreModules ?? "—"} modules</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {f.dureeEstimee ?? "—"} min</span>
                  <span className="flex items-center gap-1"><User className="h-3 w-3" /> {f.totalInscrits ?? 0} inscrits</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && !loading && (
        <p className="text-center text-sm text-muted-foreground">Aucune formation ne correspond.</p>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 py-6">
          <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn">Préc.</button>
          <span>Page {page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="btn">Suiv.</button>
        </div>
      )}
    </>
  );
}
