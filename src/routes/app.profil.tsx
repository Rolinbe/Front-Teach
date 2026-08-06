import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { getProfile, updateProfile, UsersApiError, type UserProfile } from "@/api/users";
import { uploadImageToCloudinary } from "@/api/cloudinary";
import { useRole } from "@/lib/role-context";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/app/profil")({
  head: () => ({ meta: [{ title: "Profil — Teach" }] }),
  component: Profil,
});

const VOLET_LABELS: Record<string, string> = {
  FREELANCE: "Freelance",
  BUSINESS: "Business",
};

const STATUT_LABELS: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" }
> = {
  ACTIF: { label: "Actif", variant: "default" },
  SUSPENDU: { label: "Suspendu", variant: "destructive" },
  BLOQUE: { label: "Bloqué", variant: "destructive" },
  INACTIF: { label: "Inactif", variant: "secondary" },
};

function Profil() {
  const { user, userName, setUser } = useRole();
  const initials = userName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await getProfile();
        if (!mounted) return;
        setProfile(data);
        setPrenom(data.prenom ?? "");
        setNom(data.nom ?? "");
        setEmail(data.email ?? "");
      } catch (err: any) {
        if (mounted) setLoadError(err.message || "Impossible de charger le profil.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSaveInfo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const updated = await updateProfile({ prenom, nom, email });
      setProfile((prev) => (prev ? { ...prev, ...updated } : updated));
      syncSession(updated);
      toast.success("Profil mis à jour avec succès.");
    } catch (err: any) {
      toast.error(
        err instanceof UsersApiError ? err.message : "Erreur lors de la mise à jour du profil.",
      );
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleSavePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("La confirmation du mot de passe ne correspond pas.");
      return;
    }
    setSavingPassword(true);
    try {
      await updateProfile({ currentPassword, newPassword });
      toast.success("Mot de passe modifié avec succès.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(
        err instanceof UsersApiError ? err.message : "Erreur lors du changement de mot de passe.",
      );
    } finally {
      setSavingPassword(false);
    }
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const result = await uploadImageToCloudinary(file);
      const updated = await updateProfile({ photoUrl: result.url });
      setProfile((prev) => (prev ? { ...prev, ...updated } : updated));
      syncSession(updated);
      toast.success("Photo de profil mise à jour.");
    } catch (err: any) {
      toast.error(
        err instanceof UsersApiError ? err.message : "Impossible de mettre à jour la photo.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  function syncSession(updated: Partial<UserProfile> & { id: string }) {
    if (!user) return;
    setUser({
      ...user,
      id: updated.id ?? user.id,
      email: updated.email ?? user.email,
      nom: updated.nom ?? user.nom,
      prenom: updated.prenom ?? user.prenom,
    });
  }

  const statutInfo = STATUT_LABELS[profile?.statut ?? ""] ?? {
    label: profile?.statut ?? "-",
    variant: "secondary" as const,
  };
  const voletLabel = profile?.volet ? (VOLET_LABELS[profile.volet] ?? profile.volet) : "-";

  return (
    <>
      <PageHeader titre="Mon profil" description="Gère tes informations personnelles." />

      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-col items-start gap-6 p-6 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <Avatar className="h-24 w-24">
                {profile?.photoUrl ? (
                  <AvatarImage
                    src={profile.photoUrl}
                    alt={`Photo de ${profile.prenom} ${profile.nom}`}
                  />
                ) : (
                  <AvatarFallback className="bg-primary/10 text-lg text-primary">
                    {initials}
                  </AvatarFallback>
                )}
              </Avatar>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-50"
                aria-label="Changer la photo de profil"
              >
                {uploadingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold">
                {profile ? `${profile.prenom} ${profile.nom}` : userName}
              </p>
              <p className="text-sm text-muted-foreground">
                {profile?.pseudo ? `@${profile.pseudo}` : profile?.email}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="outline">Volet {voletLabel}</Badge>
                <Badge variant={statutInfo.variant}>Abonnement : {statutInfo.label}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informations personnelles</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-muted-foreground">Chargement du profil…</p>
              ) : loadError ? (
                <p className="text-sm text-destructive">{loadError}</p>
              ) : profile ? (
                <form className="space-y-4" onSubmit={handleSaveInfo}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="prenom">Prénom</Label>
                      <Input
                        id="prenom"
                        value={prenom}
                        onChange={(e) => setPrenom(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="nom">Nom</Label>
                      <Input
                        id="nom"
                        value={nom}
                        onChange={(e) => setNom(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={savingInfo}>
                    {savingInfo ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Enregistrer
                  </Button>
                </form>
              ) : (
                <p className="text-sm text-muted-foreground">Aucun profil trouvé.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Changer le mot de passe</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSavePassword}>
                <div className="space-y-1.5">
                  <Label htmlFor="currentPassword">Mot de passe actuel</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirmer le nouveau mot de passe</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" disabled={savingPassword}>
                  {savingPassword ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Changer le mot de passe
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mes informations</CardTitle>
          </CardHeader>
          <CardContent>
            {profile ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Volet de formation</Label>
                  <p className="font-medium">{voletLabel}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Date d'inscription</Label>
                  <p className="font-medium">
                    {profile.createdAt ? formatDate(profile.createdAt) : "-"}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Statut de l'abonnement</Label>
                  <p className="font-medium">{statutInfo.label}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Rôle</Label>
                  <p className="font-medium capitalize">{profile.role.toLowerCase()}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Email vérifié</Label>
                  <p className="font-medium">{profile.emailVerifie ? "Oui" : "Non"}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Téléphone</Label>
                  <p className="font-medium">{profile.telephone ?? "-"}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Aucune information disponible.</p>
            )}
            <Separator className="my-4" />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
