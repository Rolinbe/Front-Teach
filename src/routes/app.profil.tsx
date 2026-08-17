import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { translate, useI18n } from "@/lib/i18n";
import {
  Camera,
  Calendar,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Layers,
  Loader2,
  Mail,
  Phone,
  Save,
  Shield,
  Star,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getProfile, updateProfile, UsersApiError, type UserProfile } from "@/api/users";
import { uploadImageToCloudinary, getOptimizedImageUrl, CloudinaryError } from "@/api/cloudinary";
import { useRole } from "@/lib/role-context";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/app/profil")({
  head: () => ({ meta: [{ title: `${translate("Profil")} — Teach` }] }),
  component: Profil,
});

const TEAL = "oklch(0.696 0.17 162.5)";

const VOLET_LABELS: Record<string, string> = {
  FREELANCE: "Freelance",
  BUSINESS: "Business",
};

const STATUT_LABELS: Record<
  string,
  { label: string; badge: "default" | "secondary" | "destructive"; hero: string }
> = {
  ACTIF: { label: "Actif", badge: "default", hero: "bg-emerald-500 text-white" },
  SUSPENDU: { label: "Suspendu", badge: "destructive", hero: "bg-red-500 text-white" },
  BLOQUE: { label: "Bloqué", badge: "destructive", hero: "bg-red-500 text-white" },
  INACTIF: { label: "Inactif", badge: "secondary", hero: "bg-white/10 text-white/70" },
};

function HeroStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-3 text-center backdrop-blur-sm">
      <Icon className="mx-auto h-4 w-4" style={{ color: TEAL }} />
      <div className="mt-1.5 truncate text-sm font-semibold leading-tight">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-white/50">{label}</div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  tint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tint: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: tint }}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="truncate text-sm font-medium">{value}</div>
      </div>
    </div>
  );
}

function Profil() {
  const { t } = useI18n();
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
  const [telephone, setTelephone] = useState("");
  const [adresse, setAdresse] = useState("");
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
        setTelephone(data.telephone ?? "");
        setAdresse(data.adresse ?? "");
      } catch (err: any) {
        if (mounted) setLoadError(err.message || t("Impossible de charger le profil."));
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
      const updated = await updateProfile({ prenom, nom, email, telephone, adresse });
      setProfile((prev) => (prev ? { ...prev, ...updated } : updated));
      syncSession(updated);
      toast.success(t("Profil mis à jour avec succès."));
    } catch (err: any) {
      toast.error(
        err instanceof UsersApiError ? err.message : t("Erreur lors de la mise à jour du profil."),
      );
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleSavePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error(t("Le nouveau mot de passe doit contenir au moins 6 caractères."));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("La confirmation du mot de passe ne correspond pas."));
      return;
    }
    setSavingPassword(true);
    try {
      await updateProfile({ currentPassword, newPassword });
      toast.success(t("Mot de passe modifié avec succès."));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(
        err instanceof UsersApiError ? err.message : t("Erreur lors du changement de mot de passe."),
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
      toast.success(t("Photo de profil mise à jour."));
    } catch (err: any) {
      toast.error(
        err instanceof UsersApiError || err instanceof CloudinaryError
          ? err.message
          : t("Impossible de mettre à jour la photo."),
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
      photoUrl: updated.photoUrl ?? user.photoUrl,
    });
  }

  const statutInfo = STATUT_LABELS[profile?.statut ?? ""] ?? {
    label: profile?.statut ?? "-",
    badge: "secondary" as const,
    hero: "bg-white/10 text-white/70",
  };
  const voletLabel = profile?.volet ? (VOLET_LABELS[profile.volet] ?? profile.volet) : "-";
  const fullName = profile ? `${profile.prenom} ${profile.nom}` : userName;

  return (
    <>
      <PageHeader titre={t("Mon profil")} description={t("Gère tes informations personnelles.")} />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement du profil…")}
        </div>
      ) : loadError ? (
        <p className="text-sm text-destructive">{loadError}</p>
      ) : (
        <div className="space-y-6">
          {/* ── Carte héros (mobile-first) ── */}
          <Card className="overflow-hidden border-0 shadow-sm">
            <div className="relative overflow-hidden bg-[oklch(0.16_0.03_220)] px-5 py-8 text-white sm:px-8">
              <div
                className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full blur-[90px]"
                style={{ backgroundColor: "oklch(0.795 0.152 187 / 0.3)" }}
              />
              <div
                className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full blur-[80px]"
                style={{ backgroundColor: "oklch(0.696 0.17 162.5 / 0.45)" }}
              />

              <div className="relative flex flex-col items-center sm:flex-row sm:items-center">
                <div className="relative shrink-0">
                  <Avatar className="h-24 w-24 ring-4 ring-white/20">
                    {profile?.photoUrl ? (
                      <AvatarImage
                        src={getOptimizedImageUrl(profile.photoUrl) ?? profile.photoUrl}
                        alt={`Photo de ${profile.prenom} ${profile.nom}`}
                      />
                    ) : (
                      <AvatarFallback className="bg-white/10 text-xl text-white">
                        {initials}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-background text-foreground shadow-md ring-2 ring-white/20 transition-transform hover:scale-105 disabled:opacity-60"
                    aria-label={t("Changer la photo de profil")}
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

                <div className="mt-5 flex min-w-0 flex-1 flex-col items-center text-center sm:mt-0 sm:ml-6 sm:items-start sm:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <h2 className="text-2xl font-semibold tracking-tight">{fullName}</h2>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                        statutInfo.hero,
                      )}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {t(statutInfo.label)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-white/70">
                    {profile?.pseudo ? `@${profile.pseudo}` : ""}
                    {profile?.pseudo ? " · " : ""}
                    {profile?.email}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                    <Layers className="h-3.5 w-3.5" style={{ color: TEAL }} />
                    {t("Volet")} {t(voletLabel)}
                  </span>
                </div>
              </div>

              {/* Tuiles de stats */}
              <div className="relative mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                <HeroStat
                  icon={Calendar}
                  label={t("Inscrit le")}
                  value={profile?.createdAt ? formatDate(profile.createdAt) : "-"}
                />
                <HeroStat icon={Phone} label={t("Téléphone")} value={profile?.telephone ?? "—"} />
                <HeroStat icon={Star} label={t("Niveau")} value={String(profile?.niveauGlobal ?? 0)} />
              </div>
            </div>
          </Card>

          {/* ── Onglets édition + infos ── */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Tabs defaultValue="infos" className="lg:col-span-2">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="infos" className="gap-2">
                  <UserRound className="h-4 w-4" /> {t("Informations")}
                </TabsTrigger>
                <TabsTrigger value="securite" className="gap-2">
                  <KeyRound className="h-4 w-4" /> {t("Sécurité")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="infos">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t("Informations personnelles")}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6">
                    <form className="space-y-4" onSubmit={handleSaveInfo}>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="prenom">{t("Prénom")}</Label>
                          <Input
                            id="prenom"
                            value={prenom}
                            onChange={(e) => setPrenom(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="nom">{t("Nom")}</Label>
                          <Input
                            id="nom"
                            value={nom}
                            onChange={(e) => setNom(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="email">{t("Email")}</Label>
                        <Input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="telephone">{t("Téléphone")}</Label>
                          <Input
                            id="telephone"
                            value={telephone}
                            onChange={(e) => setTelephone(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="adresse">{t("Adresse")}</Label>
                          <Input
                            id="adresse"
                            value={adresse}
                            onChange={(e) => setAdresse(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex">
                        <Button
                          type="submit"
                          disabled={savingInfo}
                          className="w-full sm:ml-auto sm:w-auto"
                        >
                          {savingInfo ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="mr-2 h-4 w-4" />
                          )}
                          {t("Enregistrer")}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="securite">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t("Changer le mot de passe")}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6">
                    <form className="space-y-4" onSubmit={handleSavePassword}>
                      <div className="space-y-1.5">
                        <Label htmlFor="currentPassword">{t("Mot de passe actuel")}</Label>
                        <Input
                          id="currentPassword"
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="newPassword">{t("Nouveau mot de passe")}</Label>
                        <Input
                          id="newPassword"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="confirmPassword">{t("Confirmer le nouveau mot de passe")}</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                        />
                      </div>
                      <div className="flex">
                        <Button
                          type="submit"
                          disabled={savingPassword}
                          className="w-full sm:ml-auto sm:w-auto"
                        >
                          {savingPassword ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <KeyRound className="mr-2 h-4 w-4" />
                          )}
                          {t("Changer le mot de passe")}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* ── Colonne infos / abonnement ── */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CreditCard className="h-4 w-4" /> {t("Mon abonnement")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 p-4 sm:p-6">
                  <InfoRow
                    icon={Layers}
                    label={t("Volet de formation")}
                    value={t(voletLabel)}
                    tint="oklch(0.85 0.09 180 / 0.35)"
                  />
                  <InfoRow
                    icon={Calendar}
                    label={t("Date d'inscription")}
                    value={profile?.createdAt ? formatDate(profile.createdAt) : "-"}
                    tint="oklch(0.88 0.1 258 / 0.4)"
                  />
                  <InfoRow
                    icon={Shield}
                    label={t("Statut de l'abonnement")}
                    value={t(statutInfo.label)}
                    tint="oklch(0.9 0.12 150 / 0.45)"
                  />
                  <InfoRow
                    icon={UserRound}
                    label={t("Rôle")}
                    value={profile?.role ? profile.role.toLowerCase() : "-"}
                    tint="oklch(0.9 0.08 60 / 0.4)"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Mail className="h-4 w-4" /> {t("Compte")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 p-4 sm:p-6">
                  <InfoRow
                    icon={Mail}
                    label={t("Email")}
                    value={profile?.email ?? "-"}
                    tint="oklch(0.88 0.1 258 / 0.4)"
                  />
                  <InfoRow
                    icon={CheckCircle2}
                    label={t("Email vérifié")}
                    value={profile?.emailVerifie ? t("Oui") : t("Non")}
                    tint="oklch(0.9 0.12 150 / 0.45)"
                  />
                  <InfoRow
                    icon={Phone}
                    label={t("Pseudo")}
                    value={profile?.pseudo ? `@${profile.pseudo}` : "-"}
                    tint="oklch(0.85 0.09 180 / 0.35)"
                  />
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge variant="outline">{t("Volet")} {t(voletLabel)}</Badge>
                    <Badge variant={statutInfo.badge}>{t(statutInfo.label)}</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
