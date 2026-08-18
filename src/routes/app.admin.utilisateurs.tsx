import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Users,
  Plus,
  Search,
  MoreHorizontal,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  UserCog,
  Ban,
  CheckCircle2,
  Trash2,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate, formatDateTime } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role-context";
import {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  getUserDetail,
  UsersApiError,
  type AppUser,
  type UserDetail,
  type BackendRole,
  type BackendStatut,
} from "@/api/users";

export const Route = createFileRoute("/app/admin/utilisateurs")({
  head: () => ({ meta: [{ title: `${translate("Utilisateurs")} — Admin Teach` }] }),
  component: AdminUsers,
});

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  PEDAGOGIQUE: "Pédagogue",
  FORMATEUR: "Formateur",
  MENTOR: "Mentor",
  ABONNE: "Apprenant",
};

const STATUT_CONFIG: Record<string, { label: string; className: string }> = {
  ACTIF: { label: "Actif", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  SUSPENDU: { label: "Suspendu", className: "bg-amber-50 text-amber-700 border-amber-200" },
  BLOQUE: {
    label: "Bloqué",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  INACTIF: { label: "Inactif", className: "bg-muted text-muted-foreground border-border" },
};

function roleBadgeClass(role: string): string {
  switch (role) {
    case "ADMIN":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "MENTOR":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "FORMATEUR":
      return "bg-cyan-50 text-cyan-700 border-cyan-200";
    case "PEDAGOGIQUE":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

function initials(nom: string, prenom: string): string {
  return `${(prenom || nom).charAt(0)}${nom.charAt(0)}`.toUpperCase();
}

interface FormState {
  email: string;
  nom: string;
  prenom: string;
  password: string;
  pseudo: string;
  telephone: string;
  bio: string;
  role: BackendRole;
  volet: string;
  statut: BackendStatut;
  newPassword: string;
}

const EMPTY_FORM: FormState = {
  email: "",
  nom: "",
  prenom: "",
  password: "",
  pseudo: "",
  telephone: "",
  bio: "",
  role: "ABONNE",
  volet: "FREELANCE",
  statut: "ACTIF",
  newPassword: "",
};

function AdminUsers() {
  const { user: currentUser } = useRole();
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [role, setRole] = useState("tous");
  const [statut, setStatut] = useState("tous");
  const [volet, setVolet] = useState("tous");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  const [users, setUsers] = useState<AppUser[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listUsers({
        page,
        limit,
        role,
        statut,
        volet,
        search: q || undefined,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      setUsers(data.users);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Erreur lors du chargement."));
    } finally {
      setLoading(false);
    }
  }, [page, limit, role, statut, volet, q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (searchRef.current) clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => {
      setQ(value);
      setPage(1);
    }, 400);
  };

  // ── Dialogs ──────────────────────────────
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [saving, setSaving] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const openCreate = () => {
    setFormMode("create");
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (u: {
    id: string;
    nom: string;
    prenom: string;
    email: string;
    roleBrut?: string;
    volet?: string | null;
    statutBrut?: string;
  }) => {
    setFormMode("edit");
    setEditing(u as AppUser);
    setForm({
      email: u.email,
      nom: u.nom,
      prenom: u.prenom,
      password: "",
      pseudo: "",
      telephone: "",
      bio: "",
      role: (u.roleBrut as BackendRole) ?? "ABONNE",
      volet: u.volet === "BUSINESS" ? "BUSINESS" : "FREELANCE",
      statut: u.statutBrut === "INACTIF" ? "ACTIF" : ((u.statutBrut as BackendStatut) ?? "ACTIF"),
      newPassword: "",
    });
    setFormOpen(true);
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    if (formMode === "create") {
      if (!form.email.trim()) return toast.error(t("L'email est requis."));
      if (form.nom.trim().length < 2)
        return toast.error(t("Le nom est requis (min. 2 caractères)."));
      if (form.prenom.trim().length < 2)
        return toast.error(t("Le prénom est requis (min. 2 caractères)."));
      if (form.password.length < 8)
        return toast.error(t("Le mot de passe doit contenir au moins 8 caractères."));
    }

    setSaving(true);
    try {
      if (formMode === "create") {
        await createUser({
          email: form.email.trim(),
          nom: form.nom.trim(),
          prenom: form.prenom.trim(),
          password: form.password,
          role: form.role,
          volet: form.volet,
          pseudo: form.pseudo.trim() || null,
          telephone: form.telephone.trim() || null,
          bio: form.bio.trim() || null,
        });
        toast.success(t("Utilisateur créé avec succès."));
      } else if (editing) {
        const payload: Record<string, unknown> = {};
        if (form.nom !== editing.nom) payload.nom = form.nom.trim();
        if (form.prenom !== editing.prenom) payload.prenom = form.prenom.trim();
        if (form.pseudo.trim()) payload.pseudo = form.pseudo.trim();
        if (form.telephone.trim()) payload.telephone = form.telephone.trim();
        if (form.bio.trim()) payload.bio = form.bio.trim();
        if (form.role !== editing.roleBrut) payload.role = form.role;
        if (form.volet !== (editing.volet === "BUSINESS" ? "BUSINESS" : "FREELANCE"))
          payload.volet = form.volet;
        if (form.statut !== editing.statutBrut && editing.statutBrut !== "BLOQUE")
          payload.statut = form.statut;
        if (form.newPassword) payload.newPassword = form.newPassword;
        await updateUser(editing.id, payload);
        toast.success(t("Utilisateur mis à jour."));
      }
      setFormOpen(false);
      load();
    } catch (err) {
      toast.error(
        err instanceof UsersApiError ? err.message : t("Erreur lors de l'enregistrement."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatut = async (u: AppUser) => {
    if (u.id === currentUser?.id) {
      toast.error(t("Tu ne peux pas suspendre ton propre compte."));
      return;
    }
    const next: BackendStatut = u.statut === "actif" ? "SUSPENDU" : "ACTIF";
    try {
      await updateUser(u.id, { statut: next });
      toast.success(
        next === "SUSPENDU"
          ? `${u.prenom} ${u.nom} ${t("suspendu.")}`
          : `${t("Compte")} ${u.prenom} ${u.nom} ${t("réactivé.")}`,
      );
      load();
    } catch (err) {
      toast.error(
        err instanceof UsersApiError ? err.message : t("Erreur lors du changement de statut."),
      );
    }
  };

  const handleResetPassword = async (u: AppUser) => {
    const newPassword = window.prompt(
      `${t("Nouveau mot de passe pour")} ${u.prenom} ${u.nom} (min. 6 ${t("caractères")}):`,
    );
    if (newPassword === null) return;
    if (newPassword.length < 6)
      return toast.error(t("Le mot de passe doit contenir au moins 6 caractères."));
    try {
      await updateUser(u.id, { newPassword });
      toast.success(t("Mot de passe réinitialisé."));
    } catch (err) {
      toast.error(
        err instanceof UsersApiError ? err.message : t("Erreur lors de la réinitialisation."),
      );
    }
  };

  const handleDelete = async (u: AppUser) => {
    if (u.id === currentUser?.id) {
      toast.error(t("Tu ne peux pas supprimer ton propre compte."));
      return;
    }
    if (!window.confirm(`${t("Supprimer définitivement le compte de")} ${u.prenom} ${u.nom} ?`)) return;
    try {
      await deleteUser(u.id);
      toast.success(t("Utilisateur supprimé."));
      load();
    } catch (err) {
      toast.error(
        err instanceof UsersApiError ? err.message : t("Erreur lors de la suppression."),
      );
    }
  };

  const openDetail = async (u: AppUser) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoading(true);
    try {
      const d = await getUserDetail(u.id);
      setDetail(d);
    } catch (err) {
      toast.error(
        err instanceof UsersApiError ? err.message : t("Erreur lors du chargement du détail."),
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatut = (statut: BackendStatut) => {
    if (statut !== "ACTIF" && statut !== "INACTIF" && statut !== "SUSPENDU") return;
    set("statut", statut);
  };

  return (
    <>
      <PageHeader
        titre={t("Utilisateurs")}
        description={t("Gestion des comptes, rôles et statuts.")}
        action={
          <Button onClick={openCreate} className="gap-1.5">
            <Plus className="h-4 w-4" /> {t("Nouvel utilisateur")}
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-4">
          <div className="relative max-w-xs flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("Rechercher (nom, email)…")}
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={role}
            onValueChange={(v) => {
              setRole(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">{t("Tous les rôles")}</SelectItem>
              <SelectItem value="ADMIN">{t("Admins")}</SelectItem>
              <SelectItem value="PEDAGOGIQUE">{t("Pédagogues")}</SelectItem>
              <SelectItem value="FORMATEUR">{t("Formateurs")}</SelectItem>
              <SelectItem value="MENTOR">{t("Mentors")}</SelectItem>
              <SelectItem value="ABONNE">{t("Apprenants")}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statut}
            onValueChange={(v) => {
              setStatut(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">{t("Tous statuts")}</SelectItem>
              <SelectItem value="ACTIF">{t("Actifs")}</SelectItem>
              <SelectItem value="SUSPENDU">{t("Suspendus")}</SelectItem>
              <SelectItem value="BLOQUE">{t("Bloqués")}</SelectItem>
              <SelectItem value="INACTIF">{t("Inactifs")}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={volet}
            onValueChange={(v) => {
              setVolet(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">{t("Tous volets")}</SelectItem>
              <SelectItem value="BUSINESS">{t("Business Academy")}</SelectItem>
              <SelectItem value="FREELANCE">{t("Freelance Academy")}</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement…")}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-destructive">
              <AlertCircle className="h-6 w-6" />
              <p className="text-sm">{t(error)}</p>
              <Button variant="outline" size="sm" onClick={load}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <Users className="h-8 w-8" />
              <p className="text-sm">{t("Aucun utilisateur trouvé.")}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Utilisateur")}</TableHead>
                  <TableHead>{t("Email")}</TableHead>
                  <TableHead>{t("Rôle")}</TableHead>
                  <TableHead>{t("Statut")}</TableHead>
                  <TableHead>{t("Volet")}</TableHead>
                  <TableHead>{t("Inscrit le")}</TableHead>
                  <TableHead className="text-right">{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          {u.photoUrl ? <AvatarImage src={u.photoUrl} alt={u.nom} /> : null}
                          <AvatarFallback>{initials(u.nom, u.prenom)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">
                            {u.prenom} {u.nom}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {u.derniereConnexion
                              ? `${t("Connecté le")} ${formatDate(u.derniereConnexion)}`
                              : t("Jamais connecté")}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={roleBadgeClass(u.roleBrut)}>
                        {t(ROLE_LABELS[u.roleBrut] ?? u.roleBrut)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={STATUT_CONFIG[u.statutBrut]?.className}>
                        {t(STATUT_CONFIG[u.statutBrut]?.label ?? u.statut)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {u.volet
                        ? u.volet === "BUSINESS"
                          ? t("Business")
                          : t("Freelance")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(u.inscritLe)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuLabel className="truncate text-xs text-muted-foreground font-normal">
                            {u.prenom} {u.nom}
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="gap-2" onClick={() => openDetail(u)}>
                            <Eye className="h-4 w-4" /> {t("Voir le détail")}
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2" onClick={() => openEdit(u)}>
                            <Pencil className="h-4 w-4" /> {t("Modifier")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2"
                            onClick={() =>
                              u.id === currentUser?.id
                                ? toast.error(t("Changement impossible sur ton propre compte."))
                                : (setFormMode("edit"),
                                  setEditing(u),
                                  setForm((prev) => ({
                                    ...prev,
                                    role: u.roleBrut,
                                    statut: u.statutBrut === "INACTIF" ? "ACTIF" : u.statutBrut,
                                  })),
                                  setFormOpen(true))
                            }
                          >
                            <UserCog className="h-4 w-4" /> {t("Changer le rôle / statut")}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="gap-2" onClick={() => handleToggleStatut(u)}>
                            {u.statut === "actif" ? (
                              <>
                                <Ban className="h-4 w-4 text-amber-500" /> {t("Suspendre")}
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />{" "}
                                {t("Réactiver")}
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2"
                            onClick={() => handleResetPassword(u)}
                          >
                            <KeyRound className="h-4 w-4" /> {t("Réinitialiser le mot de passe")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 text-destructive focus:text-destructive"
                            onClick={() => handleDelete(u)}
                          >
                            <Trash2 className="h-4 w-4" /> {t("Supprimer")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}

          {!loading && !error && totalPages > 1 && (
            <div className="flex items-center justify-between border-t px-4 py-3">
              <span className="text-sm text-muted-foreground">
                {total} utilisateur{total > 1 ? "s" : ""} — page {page}/{totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" /> {t("Précédent")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t("Suivant")} <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Dialog créer / modifier ─────────────────── */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {formMode === "create"
                ? t("Nouvel utilisateur")
                : `${t("Modifier")} — ${editing?.prenom} ${editing?.nom}`}
            </DialogTitle>
            <DialogDescription>
              {formMode === "create"
                ? t("Crée un compte et définis son rôle.")
                : t("Mets à jour les informations et les permissions du compte.")}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="u-nom">{t("Nom *")}</Label>
                <Input id="u-nom" value={form.nom} onChange={(e) => set("nom", e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="u-prenom">{t("Prénom *")}</Label>
                <Input
                  id="u-prenom"
                  value={form.prenom}
                  onChange={(e) => set("prenom", e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="u-email">{t("Email *")}</Label>
              <Input
                id="u-email"
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </div>

            {formMode === "create" ? (
              <div className="grid gap-1.5">
                <Label htmlFor="u-password">{t("Mot de passe * (min. 8 caractères)")}</Label>
                <Input
                  id="u-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                />
              </div>
            ) : (
              <div className="grid gap-1.5">
                <Label htmlFor="u-newpass">{t("Nouveau mot de passe (optionnel)")}</Label>
                <Input
                  id="u-newpass"
                  type="password"
                  value={form.newPassword}
                  onChange={(e) => set("newPassword", e.target.value)}
                />
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="u-role">{t("Rôle")}</Label>
                <Select value={form.role} onValueChange={(v) => set("role", v as BackendRole)}>
                  <SelectTrigger id="u-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(ROLE_LABELS) as BackendRole[]).map((r) => (
                      <SelectItem key={r} value={r}>
                        {t(ROLE_LABELS[r])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="u-volet">{t("Volet")}</Label>
                <Select value={form.volet} onValueChange={(v) => set("volet", v)}>
                  <SelectTrigger id="u-volet">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FREELANCE">{t("Freelance Academy")}</SelectItem>
                    <SelectItem value="BUSINESS">{t("Business Academy")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {formMode === "edit" && (
              <div className="grid gap-1.5">
                <Label htmlFor="u-statut">{t("Statut")}</Label>
                <Select value={form.statut} onValueChange={(v) => changeStatut(v as BackendStatut)}>
                  <SelectTrigger id="u-statut">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIF">{t("Actif")}</SelectItem>
                    <SelectItem value="INACTIF">{t("Inactif")}</SelectItem>
                    <SelectItem value="SUSPENDU">{t("Suspendu")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="u-pseudo">{t("Pseudo")}</Label>
                <Input
                  id="u-pseudo"
                  value={form.pseudo}
                  onChange={(e) => set("pseudo", e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="u-tel">{t("Téléphone")}</Label>
                <Input
                  id="u-tel"
                  value={form.telephone}
                  onChange={(e) => set("telephone", e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="u-bio">{t("Bio")}</Label>
              <Textarea
                id="u-bio"
                rows={3}
                value={form.bio}
                onChange={(e) => set("bio", e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("Annuler")}
            </Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {formMode === "create" ? t("Créer") : t("Enregistrer")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog détail ───────────────────────────── */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("Détail du compte")}</DialogTitle>
          </DialogHeader>
          {detailLoading || !detail ? (
            <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement…")}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14">
                  {detail.photoUrl ? <AvatarImage src={detail.photoUrl} alt={detail.nom} /> : null}
                  <AvatarFallback>{initials(detail.nom, detail.prenom)}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-lg font-semibold">
                    {detail.prenom} {detail.nom}
                  </div>
                  <div className="text-sm text-muted-foreground">{detail.email}</div>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <DetailItem label={t("Rôle")} value={t(ROLE_LABELS[detail.role] ?? detail.role)} />
                <DetailItem
                  label={t("Volet")}
                  value={
                    detail.volet === "BUSINESS"
                      ? t("Business Academy")
                      : t("Freelance Academy")
                  }
                />
                <DetailItem
                  label={t("Statut")}
                  value={t(STATUT_CONFIG[detail.statut]?.label ?? detail.statut)}
                  badgeClass={STATUT_CONFIG[detail.statut]?.className}
                />
                <DetailItem
                  label={t("Email vérifié")}
                  value={detail.emailVerifie ? t("Oui") : t("Non")}
                />
                <DetailItem label={t("Niveau global")} value={`${detail.niveauGlobal}%`} />
                <DetailItem
                  label={t("Note moyenne")}
                  value={detail.noteMoyenne != null ? detail.noteMoyenne.toFixed(2) : "—"}
                />
                <DetailItem
                  label={t("Inscrit le")}
                  value={detail.createdAt ? formatDate(detail.createdAt) : "—"}
                />
                <DetailItem
                  label={t("Dernière connexion")}
                  value={
                    detail.derniereConnexion ? formatDateTime(detail.derniereConnexion) : t("Jamais")
                  }
                />
                <DetailItem
                  label={t("Tentatives de connexion")}
                  value={String(detail.loginAttempts ?? 0)}
                />
                <DetailItem
                  label={t("Verrouillage")}
                  value={detail.lockUntil ? formatDateTime(detail.lockUntil) : t("Aucun")}
                />
                {detail.pseudo ? <DetailItem label={t("Pseudo")} value={detail.pseudo} /> : null}
                {detail.telephone ? (
                  <DetailItem label={t("Téléphone")} value={detail.telephone} />
                ) : null}
                {detail.cin ? <DetailItem label={t("CIN")} value={detail.cin} /> : null}
                {detail.dateNaissance ? (
                  <DetailItem
                    label={t("Date de naissance")}
                    value={formatDate(detail.dateNaissance)}
                  />
                ) : null}
              </div>

              {detail.bio ? (
                <div className="rounded-md border p-3">
                  <div className="mb-1 text-xs font-medium text-muted-foreground">{t("Bio")}</div>
                  <p className="text-sm">{detail.bio}</p>
                </div>
              ) : null}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setDetailOpen(false);
                    openEdit({
                      id: detail.id,
                      nom: detail.nom,
                      prenom: detail.prenom,
                      email: detail.email,
                      roleBrut: detail.role,
                      volet: detail.volet,
                      statutBrut: detail.statut,
                    });
                  }}
                >
                  <Pencil className="mr-1 h-4 w-4" /> {t("Modifier")}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function DetailItem({
  label,
  value,
  badgeClass,
}: {
  label: string;
  value: string;
  badgeClass?: string;
}) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      {badgeClass ? (
        <Badge variant="outline" className={`mt-0.5 ${badgeClass}`}>
          {value}
        </Badge>
      ) : (
        <div className="text-sm font-medium">{value}</div>
      )}
    </div>
  );
}
