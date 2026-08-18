import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useRole } from "@/lib/role-context";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge as BadgeUi } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trophy, Star, Medal, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import {
  getGamificationProfile,
  getGamificationBadges,
  getGamificationClassement,
  GamificationApiError,
  type GamificationProfile,
  type Badge,
  type ClassementEntry,
} from "@/api/gamification";

export const Route = createFileRoute("/app/gamification")({
  head: () => ({ meta: [{ title: `${translate("Récompenses")} — Teach` }] }),
  component: Gamification,
});

const classementTones = ["bg-amber-400/20 text-amber-600", "bg-slate-300/40 text-slate-600", "bg-orange-300/40 text-orange-700"];

function Gamification() {
  const { t } = useI18n();
  const { userName } = useRole();
  const [profile, setProfile] = useState<GamificationProfile | null>(null);
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [classement, setClassement] = useState<ClassementEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const [p, b, c] = await Promise.all([
        getGamificationProfile(),
        getGamificationBadges(),
        getGamificationClassement(10),
      ]);
      setProfile(p);
      setBadges(b);
      setClassement(c);
    } catch (err: any) {
      setError(
        err instanceof GamificationApiError ? err.message : t("Impossible de charger les récompenses."),
      );
      setProfile(null);
      setBadges([]);
      setClassement([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const prenom = userName.split(" ")[0] || userName;

  return (
    <>
      <PageHeader
        titre={t("Récompenses")}
        description={t("Ton XP, tes badges et le classement de la communauté.")}
      />

      {profile === null && badges === null && !error ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement de tes récompenses…")}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={load}>
              {t("Réessayer")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {profile ? (
            <Card className="overflow-hidden">
              <CardContent className="p-6">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
                    <Star className="h-8 w-8" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-muted-foreground">{prenom}, {t("tu es au niveau")}</div>
                    <div className="flex items-center gap-2">
                      <span className="text-3xl font-semibold">{profile.niveauXP}</span>
                      <BadgeUi className="ml-1">{profile.xpTotal} XP</BadgeUi>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <Progress value={profile.progressionPourcentage} className="h-2 flex-1" />
                      <span className="text-xs text-muted-foreground">
                        {profile.xpNiveauCourant} → {profile.xpProchainNiveau} XP
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("Mes badges")}</CardTitle>
              </CardHeader>
              <CardContent>
                {badges && badges.length ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {badges.map((b) => (
                      <div
                        key={b.id}
                        className={`flex flex-col items-center gap-2 rounded-lg border p-3 text-center ${
                          b.obtenu ? "border-primary/30 bg-primary/5" : "opacity-45 grayscale"
                        }`}
                        title={b.obtenu ? `${t("Obtenu le")} ${formatDate(b.dateObtention!)}` : t(b.description)}
                      >
                        {b.iconeUrl ? (
                          <img
                            src={b.iconeUrl}
                            alt={t(b.nom)}
                            className="h-10 w-10 object-contain"
                          />
                        ) : (
                          <Trophy
                            className={`h-10 w-10 ${b.obtenu ? "text-primary" : "text-muted-foreground"}`}
                          />
                        )}
                        <div className="text-xs font-medium leading-tight">{t(b.nom)}</div>
                        <div className="text-[11px] text-muted-foreground">{b.xpRequis} XP</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">{t("Aucun badge disponible.")}</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("Classement")}</CardTitle>
              </CardHeader>
              <CardContent>
                {classement && classement.length ? (
                  <ul className="divide-y">
                    {classement.map((c, i) => (
                      <li key={c.id} className="flex items-center gap-3 py-2">
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                            classementTones[i] ?? "bg-muted text-muted-foreground"
                          }`}
                        >
                          {i === 0 ? (
                            <Trophy className="h-4 w-4" />
                          ) : i === 1 ? (
                            <Medal className="h-4 w-4" />
                          ) : (
                            i + 1
                          )}
                        </span>
                        <div className="min-w-0 flex-1 truncate font-medium">
                          {c.prenom} {c.nom}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="text-sm font-medium text-foreground">{c.xpTotal} XP</span>
                          <BadgeUi variant="secondary">{t("Niv.")} {c.niveauXP}</BadgeUi>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    {t("Le classement n'est pas encore disponible.")}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
