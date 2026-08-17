import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, AlertCircle, Search, UserRound, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { translate, useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role-context";
import {
  listMentorAssignments,
  assignMentor,
  MentorAssignApiError,
  type MentorAssignmentsData,
} from "@/api/mentor-assignments";

export const Route = createFileRoute("/app/admin/mentors")({
  head: () => ({ meta: [{ title: `${translate("Assignation mentors")} — Admin Teach` }] }),
  component: AdminMentors,
});

function initials(nom: string, prenom: string): string {
  return `${(prenom || nom).charAt(0)}${nom.charAt(0)}`.toUpperCase();
}

function AdminMentors() {
  const { user: currentUser } = useRole();
  const { t } = useI18n();
  const [data, setData] = useState<MentorAssignmentsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [mentorFilter, setMentorFilter] = useState<string>("tous");
  const [saving, setSaving] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await listMentorAssignments());
    } catch (err) {
      setError(
        err instanceof MentorAssignApiError ? err.message : t("Erreur lors du chargement."),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const mentors = useMemo(() => data?.mentors ?? [], [data]);
  const mentorMap = useMemo(() => new Map(mentors.map((m) => [m.id, m])), [mentors]);

  const apprenants = useMemo(() => {
    const list = data?.apprenants ?? [];
    const filtered = list.filter((a) => {
      const matchesQuery =
        !q ||
        `${a.prenom} ${a.nom} ${a.email}`.toLowerCase().includes(q.toLowerCase());
      const matchesMentor =
        mentorFilter === "tous" ||
        (mentorFilter === "sans" && !a.mentorId) ||
        a.mentorId === mentorFilter;
      return matchesQuery && matchesMentor;
    });
    return [...filtered].sort((a, b) => `${a.prenom} ${a.nom}`.localeCompare(`${b.prenom} ${b.nom}`));
  }, [data, q, mentorFilter]);

  const handleAssign = async (apprenantId: string, mentorId: string) => {
    const value = mentorId === "sans" ? null : mentorId;
    setSaving(apprenantId);
    try {
      await assignMentor(apprenantId, value);
      toast.success(value ? t("Mentor assigné.") : t("Assignation retirée."));
      await load();
    } catch (err) {
      toast.error(
        err instanceof MentorAssignApiError ? err.message : t("Erreur lors de l'assignation."),
      );
    } finally {
      setSaving(null);
    }
  };

  const mentores = apprenants.filter((a) => a.mentorId).length;

  return (
    <>
      <PageHeader
        titre={t("Assignation des mentors")}
        description={t("Attribue un mentor à chaque apprenant pour le suivi pédagogique.")}
      />

      {loading && !data ? (
        <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement…")}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            {t("Réessayer")}
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <div className="text-sm text-muted-foreground">{t("Mentors disponibles")}</div>
                <div className="mt-1 text-2xl font-semibold">{mentors.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-sm text-muted-foreground">{t("Apprenants")}</div>
                <div className="mt-1 text-2xl font-semibold">{data?.apprenants.length ?? 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-sm text-muted-foreground">{t("Assignés à un mentor")}</div>
                <div className="mt-1 text-2xl font-semibold">{mentores}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="flex flex-wrap items-center gap-2 p-4">
              <div className="relative max-w-xs flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("Rechercher (nom, email)…")}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={mentorFilter} onValueChange={setMentorFilter}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tous">{t("Tous les mentors")}</SelectItem>
                  <SelectItem value="sans">{t("Sans mentor")}</SelectItem>
                  {mentors.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.prenom} {m.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {apprenants.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
                  <UsersRound className="h-8 w-8" />
                  <p className="text-sm">{t("Aucun apprenant trouvé.")}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Apprenant")}</TableHead>
                      <TableHead>{t("Email")}</TableHead>
                      <TableHead>{t("Mentor actuel")}</TableHead>
                      <TableHead className="text-right">{t("Assigner")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {apprenants.map((a) => {
                      const isSelf = a.id === currentUser?.id;
                      return (
                        <TableRow key={a.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9">
                                {a.photoUrl ? <AvatarImage src={a.photoUrl} alt={a.nom} /> : null}
                                <AvatarFallback>{initials(a.nom, a.prenom)}</AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">
                                  {a.prenom} {a.nom}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {a.mentorNom ? `Suivi par ${a.mentorNom}` : t("Sans mentor")}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{a.email}</TableCell>
                          <TableCell>
                            {a.mentorId ? (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                <UserRound className="mr-1 h-3 w-3" />
                                {a.mentorNom}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-muted text-muted-foreground">
                                {t("Aucun")}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Select
                              value={a.mentorId ?? "sans"}
                              onValueChange={(v) => void handleAssign(a.id, v)}
                              disabled={isSelf || saving === a.id}
                            >
                              <SelectTrigger className="ml-auto w-full sm:w-[190px]">
                                <SelectValue placeholder={t("Choisir…")} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="sans">{t("Sans mentor")}</SelectItem>
                                {mentors.map((m) => (
                                  <SelectItem key={m.id} value={m.id}>
                                    {m.prenom} {m.nom}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
