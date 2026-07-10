import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { getProfile, type UserProfile } from "@/api/users";
import { useRole } from "@/lib/role-context";
import { toast } from "sonner";

export const Route = createFileRoute("/app/profil")({
  head: () => ({ meta: [{ title: "Profil — Teach" }] }),
  component: Profil,
});

function Profil() {
  const { userName } = useRole();
  const initials = userName.split(" ").map((p) => p[0]).slice(0, 2).join("");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getProfile();
        if (mounted) setProfile(data);
      } catch (err: any) {
        if (mounted) setError(err.message || "Impossible de charger le profil.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      <PageHeader titre="Mon profil" description="Gère tes informations personnelles." />

      <Card>
        <CardContent className="grid gap-6 p-6 sm:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-4">
            <Avatar className="h-24 w-24">
              {profile?.photoUrl ? (
                <AvatarImage src={profile.photoUrl} alt={`Photo de ${profile.prenom} ${profile.nom}`} />
              ) : (
                <AvatarFallback className="bg-primary/10 text-lg text-primary">{initials}</AvatarFallback>
              )}
            </Avatar>
            <div className="text-center">
              <p className="text-lg font-semibold">{profile ? `${profile.prenom} ${profile.nom}` : userName}</p>
              <p className="text-sm text-muted-foreground">{profile?.pseudo ? `@${profile.pseudo}` : ""}</p>
            </div>
          </div>

          <div className="space-y-6">
            {loading ? (
              <p className="text-sm text-muted-foreground">Chargement du profil…</p>
            ) : error ? (
              <p className="text-sm text-destructive">{error}</p>
            ) : profile ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Prénom</Label>
                  <Input readOnly value={profile.prenom ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Nom</Label>
                  <Input readOnly value={profile.nom ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Pseudo</Label>
                  <Input readOnly value={profile.pseudo ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input readOnly value={profile.email} />
                </div>
                <div className="space-y-1.5">
                  <Label>Téléphone</Label>
                  <Input readOnly value={profile.telephone ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Adresse</Label>
                  <Input readOnly value={profile.adresse ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>CIN</Label>
                  <Input readOnly value={profile.cin ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Date de naissance</Label>
                  <Input readOnly value={profile.dateNaissance ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Rôle</Label>
                  <Input readOnly value={profile.role} />
                </div>
                <div className="space-y-1.5">
                  <Label>Statut</Label>
                  <Input readOnly value={profile.statut} />
                </div>
                <div className="space-y-1.5">
                  <Label>Email vérifié</Label>
                  <Input readOnly value={profile.emailVerifie ? "Oui" : "Non"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Niveau global</Label>
                  <Input readOnly value={String(profile.niveauGlobal)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Note moyenne</Label>
                  <Input readOnly value={profile.noteMoyenne !== null ? String(profile.noteMoyenne) : "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Dernière connexion</Label>
                  <Input readOnly value={profile.derniereConnexion ?? "-"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Inscrit depuis</Label>
                  <Input readOnly value={profile.createdAt} />
                </div>
                <div className="space-y-1.5">
                  <Label>Mis à jour le</Label>
                  <Input readOnly value={profile.updatedAt ?? "-"} />
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Aucun profil trouvé.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
