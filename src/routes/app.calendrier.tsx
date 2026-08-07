import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import {
  CalendarDays,
  MessageSquare,
  Video,
  Loader2,
  Trash2,
  Plus,
  CalendarClock,
} from "lucide-react";
import { toast } from "sonner";
import { useRole } from "@/lib/role-context";
import { formatDateTime } from "@/lib/format";
import {
  listConsignes,
  createConsigne,
  deleteConsigne,
  ConsignesApiError,
  type Consigne,
  type ConsigneType,
} from "@/api/consignes";

export const Route = createFileRoute("/app/calendrier")({
  head: () => ({ meta: [{ title: "Calendrier — Teach" }] }),
  component: Cal,
});

const TYPE_CONFIG: Record<
  ConsigneType,
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  CONSIGNE: { label: "Consigne", icon: MessageSquare, tone: "bg-primary/10 text-primary" },
  SESSION: { label: "Session", icon: Video, tone: "bg-accent/30 text-[oklch(0.3_0.1_190)]" },
  RDV: {
    label: "RDV",
    icon: CalendarDays,
    tone: "bg-[oklch(0.78_0.12_70_/_0.2)] text-[oklch(0.45_0.11_70)]",
  },
};

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function useConsignes() {
  const [consignes, setConsignes] = useState<Consigne[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listConsignes();
      setConsignes(data);
    } catch (err: any) {
      setError(
        err instanceof ConsignesApiError ? err.message : "Impossible de charger le calendrier.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return { consignes, loading, error, reload: load };
}

function Cal() {
  const { role } = useRole();
  const isMentor = role === "mentor" || role === "admin";

  return (
    <>
      <PageHeader
        titre="Calendrier"
        description={
          isMentor
            ? "Publie des consignes et des sessions pour tes apprenants."
            : "Tes prochaines sessions et consignes de mentors."
        }
      />
      {isMentor ? <CalendrierMentor /> : <CalendrierApprenant />}
    </>
  );
}

function CalendrierApprenant() {
  const { consignes, loading, error, reload } = useConsignes();
  const sorted = [...consignes].sort((a, b) => a.date.localeCompare(b.date));
  const now = new Date();
  const nextIndex = sorted.findIndex((e) => new Date(e.date) >= now);

  return (
    <Card>
      <CardContent className="p-0">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement du calendrier…
          </div>
        ) : error ? (
          <div className="p-6">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => reload()}>
              Réessayer
            </Button>
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <CalendarClock className="h-8 w-8" />
            Aucune consigne planifiée pour le moment.
          </div>
        ) : (
          <ul className="divide-y">
            {sorted.map((e, i) => {
              const cfg = TYPE_CONFIG[e.type] ?? TYPE_CONFIG.CONSIGNE;
              const Icon = cfg.icon;
              const isNext = i === nextIndex && nextIndex !== -1;
              return (
                <li
                  key={e.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4"
                >
                  <div
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${cfg.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.titre}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(e.date)}
                      {e.mentorNom ? ` · ${e.mentorNom}` : ""}
                      {e.formationTitre ? ` · ${e.formationTitre}` : ""}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge variant="secondary" className="capitalize">
                      {cfg.label}
                    </Badge>
                    {isNext && <Badge>Prochain</Badge>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function CalendrierMentor() {
  const { consignes, loading, error, reload } = useConsignes();

  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(toLocalInputValue(new Date(Date.now() + 86400000)));
  const [type, setType] = useState<ConsigneType>("CONSIGNE");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (titre.trim().length < 2) {
      toast.error("Le titre doit contenir au moins 2 caractères.");
      return;
    }
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      toast.error("Choisis une date et une heure valides.");
      return;
    }

    setSaving(true);
    try {
      await createConsigne({
        titre: titre.trim(),
        description: description.trim() || null,
        date: dateObj.toISOString(),
        type,
      });
      toast.success("Consigne publiée. Les apprenants ont été notifiés.");
      setTitre("");
      setDescription("");
      setDate(toLocalInputValue(new Date(Date.now() + 86400000)));
      setType("CONSIGNE");
      await reload();
    } catch (err: any) {
      toast.error(
        err instanceof ConsignesApiError ? err.message : "Erreur lors de la publication.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteConsigne(id);
      toast.success("Consigne supprimée.");
      await reload();
    } catch (err: any) {
      toast.error(
        err instanceof ConsignesApiError ? err.message : "Erreur lors de la suppression.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const sorted = [...consignes].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4" /> Publier une consigne
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="c-titre">Titre</Label>
              <Input
                id="c-titre"
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Ex. Consigne : rendre l'exercice positionnement"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-desc">Description</Label>
              <Textarea
                id="c-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Détails de la consigne…"
                rows={3}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-date">Date & heure</Label>
                <Input
                  id="c-date"
                  type="datetime-local"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as ConsigneType)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONSIGNE">Consigne</SelectItem>
                    <SelectItem value="SESSION">Session</SelectItem>
                    <SelectItem value="RDV">RDV</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex">
              <Button type="submit" disabled={saving} className="w-full sm:ml-auto sm:w-auto">
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                Publier
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mes consignes</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
            </div>
          ) : error ? (
            <div className="p-6">
              <p className="text-sm text-destructive">{error}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => reload()}>
                Réessayer
              </Button>
            </div>
          ) : sorted.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
              <CalendarClock className="h-8 w-8" />
              Tu n'as encore rien publié.
            </div>
          ) : (
            <ul className="divide-y">
              {sorted.map((e) => {
                const cfg = TYPE_CONFIG[e.type] ?? TYPE_CONFIG.CONSIGNE;
                const Icon = cfg.icon;
                return (
                  <li
                    key={e.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4"
                  >
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${cfg.tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-medium">{e.titre}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatDateTime(e.date)}
                        {e.description ? ` · ${e.description}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="capitalize">
                        {cfg.label}
                      </Badge>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(e.id)}
                        disabled={deletingId === e.id}
                        aria-label="Supprimer la consigne"
                      >
                        {deletingId === e.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
