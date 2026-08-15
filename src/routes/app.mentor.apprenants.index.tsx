import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { listApprenants, type CoachApprenant } from "@/api/coach";
import { toast } from "sonner";
import { Users, MessageSquare } from "lucide-react";
import { translate, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/mentor/apprenants/")({
  head: () => ({ meta: [{ title: `${translate("Mes apprenants")} — Teach` }] }),
  component: ApprenantsList,
});

function initials(prenom: string, nom: string): string {
  return `${prenom?.[0] ?? ""}${nom?.[0] ?? ""}`.toUpperCase() || "?";
}

function ApprenantsList() {
  const [q, setQ] = useState("");
  const [apprenants, setApprenants] = useState<CoachApprenant[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useI18n();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listApprenants()
      .then((data) => {
        if (!cancelled) setApprenants(data);
      })
      .catch((err) => {
        if (!cancelled) toast.error(err.message || t("Erreur lors du chargement des apprenants"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = apprenants.filter((a) => {
    const haystack = `${a.prenom} ${a.nom} ${a.email}`.toLowerCase();
    return haystack.includes(q.toLowerCase());
  });

  return (
    <>
      <PageHeader titre={t("Mes apprenants")} description={t("Suivi et accompagnement individuel.")} />
      <Card>
        <CardContent className="p-4">
          <Input
            placeholder={t("Rechercher un apprenant…")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-xs"
          />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0">
          {loading && <p className="p-6 text-center text-sm text-muted-foreground">{t("Chargement…")}</p>}
          {!loading && filtered.length === 0 && (
            <div className="flex flex-col items-center gap-2 p-10 text-center">
              <Users className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {t(
                  "Aucun apprenant trouvé. Les apprenants liés à vos consignes ou à vos formations apparaîtront ici.",
                )}
              </p>
            </div>
          )}
          {!loading && filtered.length > 0 && (
            <ul className="divide-y">
              {filtered.map((a) => (
                <li
                  key={a.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {initials(a.prenom, a.nom)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium">
                        {a.prenom} {a.nom}
                      </span>
                      {a.volet && <Badge variant="secondary">{a.volet}</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground">{a.email}</div>
                    <div className="mt-2 flex items-center gap-3">
                      <Progress value={a.progressionMoyenne} className="h-2 max-w-[180px]" />
                      <span className="text-xs text-muted-foreground">{a.progressionMoyenne}%</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="text-xs text-muted-foreground">
                      {a.nbFormations} formation{a.nbFormations > 1 ? "s" : ""}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link
                          to="/app/mentorat"
                          search={{ avec: a.id, nom: `${a.prenom} ${a.nom}` }}
                        >
                          <MessageSquare className="mr-1 h-3.5 w-3.5" /> {t("Discuter")}
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link to="/app/mentor/apprenants/$id" params={{ id: a.id }}>
                          {t("Voir")}
                        </Link>
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
