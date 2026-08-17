import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Loader2,
  AlertCircle,
  Pencil,
  Trash2,
  Layers,
  BookOpen,
  FileText,
  Film,
  Music,
  Image as ImageIcon,
  ClipboardList,
  Upload,
  FolderOpen,
} from "lucide-react";
import {
  listCoursByModule,
  getCoursDetail,
  createCours,
  updateCours,
  deleteCours,
  createSupport,
  deleteSupport,
  listModules,
  type Cours,
  type Module,
  type Support,
} from "@/api/cours";
import { uploadFileToCloudinary, CloudinaryError } from "@/api/cloudinary";
import { useI18n } from "@/lib/i18n";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

const TYPE_COURS_OPTIONS = [
  { value: "THEORIQUE", label: "Théorique" },
  { value: "PRATIQUE", label: "Pratique" },
  { value: "QUIZ", label: "Quiz" },
  { value: "PROJET", label: "Projet" },
];

const TYPE_SUPPORT_CONFIG: Record<string, { label: string; icon: typeof FileText }> = {
  VIDEO: { label: "Vidéo", icon: Film },
  PDF: { label: "PDF", icon: FileText },
  TEXTE: { label: "Texte", icon: FileText },
  AUDIO: { label: "Audio", icon: Music },
  SLIDES: { label: "Slides", icon: ImageIcon },
  EXERCICE_PRATIQUE: { label: "Exercice", icon: ClipboardList },
};

function TypeCoursBadge({ type }: { type: string }) {
  const { t } = useI18n();
  const cfg = TYPE_COURS_OPTIONS.find((o) => o.value === type);
  return (
    <Badge variant="secondary" className="text-xs">
      {t(cfg?.label ?? type)}
    </Badge>
  );
}

function TypeSupportBadge({ type }: { type: string }) {
  const { t } = useI18n();
  const cfg = TYPE_SUPPORT_CONFIG[type] ?? { label: type, icon: FileText };
  const Icon = cfg.icon;
  return (
    <Badge variant="outline" className="text-xs gap-1">
      <Icon className="h-3 w-3" /> {t(cfg.label)}
    </Badge>
  );
}

function formatDuree(minutes: number): string {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? m : ""}` : `${m}min`;
}

function inferSupportType(file: File): string {
  if (file.type.startsWith("video/")) return "VIDEO";
  if (file.type.startsWith("audio/")) return "AUDIO";
  if (file.type === "application/pdf") return "PDF";
  if (file.type.startsWith("image/")) return "SLIDES";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (["txt", "md", "markdown"].includes(ext)) return "TEXTE";
  if (["ppt", "pptx", "odp", "key"].includes(ext)) return "SLIDES";
  return "EXERCICE_PRATIQUE";
}

// ─────────────────────────────────────────────
// DIALOG : Créer / modifier un cours
// ─────────────────────────────────────────────

interface CoursDialogProps {
  moduleId: string;
  initial?: Cours;
  onDone: () => void;
}

function CoursDialog({ moduleId, initial, onDone }: CoursDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { t } = useI18n();
  const [form, setForm] = useState({
    titre: "",
    titreMg: "",
    description: "",
    descriptionMg: "",
    resume: "",
    resumeMg: "",
    ordre: "",
    dureeMinutes: "",
    typeCours: "THEORIQUE",
    estGratuit: false,
  });

  const isEdit = !!initial;

  useEffect(() => {
    if (open && initial) {
      setForm({
        titre: initial.titre,
        titreMg: initial.titreMg ?? "",
        description: initial.description ?? "",
        descriptionMg: initial.descriptionMg ?? "",
        resume: initial.resume ?? "",
        resumeMg: initial.resumeMg ?? "",
        ordre: String(initial.ordre),
        dureeMinutes: String(initial.dureeMinutes),
        typeCours: initial.typeCours,
        estGratuit: initial.estGratuit,
      });
    }
  }, [open, initial]);

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Le titre doit contenir au moins 3 caractères"));
      return;
    }
    if (!form.ordre || Number(form.ordre) <= 0) {
      toast.error(t("L'ordre doit être un nombre supérieur à 0"));
      return;
    }
    if (!form.dureeMinutes || Number(form.dureeMinutes) <= 0) {
      toast.error(t("La durée doit être un nombre supérieur à 0"));
      return;
    }
    if (Number(form.dureeMinutes) > 180) {
      toast.error(t("La durée ne peut pas dépasser 180 minutes"));
      return;
    }

    const payload = {
      titre: form.titre.trim(),
      titreMg: form.titreMg.trim() || undefined,
      description: form.description.trim() || null,
      descriptionMg: form.descriptionMg.trim() || undefined,
      resume: form.resume.trim() || null,
      resumeMg: form.resumeMg.trim() || undefined,
      ordre: Number(form.ordre),
      dureeMinutes: Number(form.dureeMinutes),
      typeCours: form.typeCours,
      estGratuit: form.estGratuit,
    };

    setSubmitting(true);
    try {
      if (isEdit && initial) {
        await updateCours(initial.id, payload);
        toast.success(t("Cours mis à jour avec succès"));
      } else {
        await createCours({ ...payload, moduleId });
        toast.success(t("Cours créé avec succès"));
      }
      setOpen(false);
      onDone();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : t("Erreur lors de l'enregistrement du cours"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button size="sm" variant="ghost" title={t("Modifier le cours")}>
            <Pencil className="h-4 w-4" />
          </Button>
        ) : (
          <Button size="sm">
            <Plus className="mr-1.5 h-4 w-4" /> {t("Nouveau cours")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("Modifier le cours") : t("Nouveau cours")}</DialogTitle>
          <DialogDescription>
            {t(
              "Les cours sont ajoutés dans l'ordre indiqué. Vous pourrez y associer des supports ensuite.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>
              {t("Titre")} <span className="text-destructive">*</span>
            </Label>
            <Input
              placeholder={t("Ex. : Introduction au freelancing")}
              value={form.titre}
              onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>
                {t("Ordre")} <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min={1}
                placeholder="1"
                value={form.ordre}
                onChange={(e) => setForm((f) => ({ ...f, ordre: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                {t("Durée (min)")} <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min={1}
                max={180}
                placeholder="30"
                value={form.dureeMinutes}
                onChange={(e) => setForm((f) => ({ ...f, dureeMinutes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("Type")}</Label>
              <Select
                value={form.typeCours}
                onValueChange={(v) => setForm((f) => ({ ...f, typeCours: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_COURS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {t(o.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Résumé")}</Label>
            <Textarea
              rows={2}
              placeholder={t("Résumé court du cours (facultatif)...")}
              value={form.resume}
              onChange={(e) => setForm((f) => ({ ...f, resume: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea
              rows={3}
              placeholder={t("Description du cours...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`cours-estGratuit-${moduleId}-${initial?.id ?? "new"}`}
              checked={form.estGratuit}
              onChange={(e) => setForm((f) => ({ ...f, estGratuit: e.target.checked }))}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <Label
              htmlFor={`cours-estGratuit-${moduleId}-${initial?.id ?? "new"}`}
              className="cursor-pointer font-normal"
            >
              {t("Cours gratuit (accessible sans abonnement)")}
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {isEdit ? t("Enregistrer") : t("Créer le cours")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Ajouter un support (upload Cloudinary)
// ─────────────────────────────────────────────

interface SupportDialogProps {
  coursId: string;
  nextOrdre: number;
  onDone: () => void;
}

function SupportDialog({ coursId, nextOrdre, onDone }: SupportDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { t } = useI18n();
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    titre: "",
    titreMg: "",
    type: "PDF",
    description: "",
    descriptionMg: "",
  });

  const reset = () => {
    setFile(null);
    setForm({ titre: "", titreMg: "", type: "PDF", description: "", descriptionMg: "" });
  };

  const handleFileChange = (f: File | null) => {
    setFile(f);
    if (f) {
      const type = inferSupportType(f);
      setForm((prev) => ({
        ...prev,
        titre: prev.titre.trim() ? prev.titre : f.name.replace(/\.[^.]+$/, ""),
        type,
      }));
    }
  };

  const handleSubmit = async () => {
    if (!file) {
      toast.error(t("Choisissez un fichier à joindre"));
      return;
    }
    if (form.titre.trim().length < 3) {
      toast.error(t("Le titre doit contenir au moins 3 caractères"));
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadFileToCloudinary(file, setUploadProgress);

      await createSupport({
        coursId,
        titre: form.titre.trim(),
        titreMg: form.titreMg.trim() || undefined,
        description: form.description.trim() || null,
        descriptionMg: form.descriptionMg.trim() || undefined,
        type: form.type,
        urlFichier: uploaded.url,
        ordre: nextOrdre,
        mimeType: uploaded.mimeType ?? file.type,
        tailleMo: uploaded.tailleMo ?? null,
        dureeSecondes: uploaded.dureeSecondes ?? null,
      });

      toast.success(t("Support ajouté avec succès"));
      setOpen(false);
      reset();
      onDone();
    } catch (err: unknown) {
      if (err instanceof CloudinaryError) {
        toast.error(t("Échec de l'upload : ") + err.message);
      } else if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error(t("Erreur lors de l'ajout du support"));
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" title={t("Ajouter un support")}>
          <Upload className="mr-1.5 h-4 w-4" /> {t("Ajouter un support")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Ajouter un support")}</DialogTitle>
          <DialogDescription>
            {t("Vidéo, PDF, texte, audio, slides ou exercice pratique.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>
                {t("Titre")} <span className="text-destructive">*</span>
              </Label>
              <Input
                placeholder={t("Ex. : Vidéo d'introduction")}
                value={form.titre}
                onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("Type")}</Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_SUPPORT_CONFIG).map(([value, cfg]) => (
                    <SelectItem key={value} value={value}>
                      {t(cfg.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Fichier")} <span className="text-destructive">*</span>
            </Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
                ${file ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"}`}
              onClick={() => document.getElementById("support-file-input")?.click()}
            >
              <input
                id="support-file-input"
                type="file"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
              {file ? (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-primary truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} Mo
                  </p>
                  <p className="text-xs text-muted-foreground">{t("(cliquer pour changer)")}</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <Upload className="mx-auto h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {t("Cliquer pour choisir un fichier")}
                  </p>
                </div>
              )}
            </div>
            {uploadProgress !== null && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-right">{uploadProgress}%</p>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea
              rows={2}
              placeholder={t("Description du support (facultatif)...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {uploadProgress !== null && uploadProgress < 100
              ? `Upload... ${uploadProgress}%`
              : t("Ajouter")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Gérer les supports d'un cours
// ─────────────────────────────────────────────

interface SupportsDialogProps {
  cours: Cours;
  onChanged: () => void;
}

function SupportsDialog({ cours, onChanged }: SupportsDialogProps) {
  const [open, setOpen] = useState(false);
  const [supports, setSupports] = useState<Support[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { t } = useI18n();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const detail = await getCoursDetail(cours.id);
      setSupports(detail.supports ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("Erreur lors du chargement des supports"));
    } finally {
      setLoading(false);
    }
  }, [cours.id]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const nextOrdre = supports ? Math.max(0, ...supports.map((s) => s.ordre)) + 1 : 1;

  const handleDelete = async (support: Support) => {
    if (!window.confirm(`${t("Supprimer le support «")} ${t(support.titre)} » ?`)) return;
    setDeleting(support.id);
    try {
      await deleteSupport(support.id);
      toast.success(t("Support supprimé"));
      load();
      onChanged();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("Erreur lors de la suppression"));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" title={t("Gérer les supports")}>
          <FolderOpen className="mr-1.5 h-4 w-4" /> {t("Supports")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("Supports du cours")}</DialogTitle>
          <DialogDescription className="truncate">{t(cours.titre)}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
            <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement...")}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3 text-destructive">
            <AlertCircle className="h-6 w-6" />
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={load}>
              {t("Réessayer")}
            </Button>
          </div>
        ) : supports && supports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
            <FileText className="h-6 w-6" />
            <p className="text-sm font-medium">{t("Aucun support")}</p>
            <p className="text-xs">{t("Ajoutez une vidéo, un PDF ou un texte à ce cours.")}</p>
          </div>
        ) : supports ? (
          <div className="max-h-72 overflow-x-auto overflow-y-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">{t("N°")}</TableHead>
                  <TableHead>{t("Titre")}</TableHead>
                  <TableHead>{t("Type")}</TableHead>
                  <TableHead>{t("Fichier")}</TableHead>
                  <TableHead className="text-right">{t("Action")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {supports
                  .slice()
                  .sort((a, b) => a.ordre - b.ordre)
                  .map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {s.ordre}
                      </TableCell>
                      <TableCell className="font-medium max-w-[180px]">
                        <span className="line-clamp-1">{t(s.titre)}</span>
                      </TableCell>
                      <TableCell>
                        <TypeSupportBadge type={s.type} />
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {s.tailleMo != null ? `${s.tailleMo} Mo` : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(s)}
                          disabled={deleting === s.id}
                          title={t("Supprimer")}
                        >
                          {deleting === s.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        <DialogFooter>
          <SupportDialog coursId={cours.id} nextOrdre={nextOrdre} onDone={load} />
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("Fermer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Gérer le contenu d'un module (cours CRUD)
// ─────────────────────────────────────────────

interface ModuleContentDialogProps {
  module: Module;
  onChanged: () => void;
}

function ModuleContentDialog({ module, onChanged }: ModuleContentDialogProps) {
  const [open, setOpen] = useState(false);
  const [cours, setCours] = useState<Cours[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { t } = useI18n();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listCoursByModule(module.id);
      setCours(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("Erreur lors du chargement des cours"));
    } finally {
      setLoading(false);
    }
  }, [module.id]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const handleDelete = async (c: Cours) => {
    if (!window.confirm(`${t("Supprimer le cours «")} ${t(c.titre)} ${t("» et tous ses supports ?")}`)) return;
    setDeleting(c.id);
    try {
      await deleteCours(c.id);
      toast.success(t("Cours supprimé"));
      load();
      onChanged();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("Erreur lors de la suppression"));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" title={t("Gérer les cours du module")}>
          <BookOpen className="mr-1.5 h-4 w-4" /> {t("Cours")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("Contenu du module")}</DialogTitle>
          <DialogDescription className="truncate">{t(module.titre)}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
            <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement...")}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3 text-destructive">
            <AlertCircle className="h-6 w-6" />
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={load}>
              {t("Réessayer")}
            </Button>
          </div>
        ) : cours && cours.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
            <BookOpen className="h-6 w-6" />
            <p className="text-sm font-medium">{t("Aucun cours")}</p>
            <p className="text-xs max-w-sm text-center">
              {t(
                "Créez votre premier cours via « Nouveau cours », puis cliquez sur « Supports » dans la ligne du cours pour ajouter vidéo, PDF ou texte.",
              )}
            </p>
          </div>
        ) : cours ? (
          <div className="max-h-96 overflow-y-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">{t("N°")}</TableHead>
                  <TableHead className="w-[34%]">{t("Titre")}</TableHead>
                  <TableHead>{t("Type")}</TableHead>
                  <TableHead>{t("Durée")}</TableHead>
                  <TableHead>{t("Supports")}</TableHead>
                  <TableHead className="text-right">{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cours
                  .slice()
                  .sort((a, b) => a.ordre - b.ordre)
                  .map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {c.ordre}
                      </TableCell>
                      <TableCell className="font-medium">
                        <span className="line-clamp-2 leading-snug">{t(c.titre)}</span>
                      </TableCell>
                      <TableCell>
                        <TypeCoursBadge type={c.typeCours} />
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDuree(c.dureeMinutes)}
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {c.supports?.length ?? 0}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <SupportsDialog cours={c} onChanged={load} />
                          <CoursDialog moduleId={module.id} initial={c} onDone={load} />
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDelete(c)}
                            disabled={deleting === c.id}
                            title={t("Supprimer")}
                          >
                            {deleting === c.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        <DialogFooter>
          <CoursDialog moduleId={module.id} onDone={load} />
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("Fermer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Modules d'une formation → contenu
// ─────────────────────────────────────────────

interface FormationContentDialogProps {
  formationId: string;
  formationTitre: string;
  onChanged: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function FormationContentDialog({
  formationId,
  formationTitre,
  onChanged,
  open,
  onOpenChange,
}: FormationContentDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [modules, setModules] = useState<Module[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  const isControlled = open !== undefined && onOpenChange !== undefined;
  const currentOpen = isControlled ? open : internalOpen;
  const setCurrentOpen = (o: boolean) => {
    if (isControlled) onOpenChange(o);
    else setInternalOpen(o);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listModules(formationId);
      setModules(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("Erreur lors du chargement des modules"));
    } finally {
      setLoading(false);
    }
  }, [formationId]);

  useEffect(() => {
    if (currentOpen) load();
  }, [currentOpen, load]);

  return (
    <Dialog open={currentOpen} onOpenChange={setCurrentOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button size="sm" variant="outline" title={t("Gérer le contenu (cours et supports)")}>
            <Layers className="mr-1.5 h-4 w-4" /> {t("Contenu")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("Contenu de la formation")}</DialogTitle>
          <DialogDescription className="truncate">{t(formationTitre)}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
            <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement...")}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3 text-destructive">
            <AlertCircle className="h-6 w-6" />
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={load}>
              {t("Réessayer")}
            </Button>
          </div>
        ) : modules && modules.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
            <Layers className="h-6 w-6" />
            <p className="text-sm font-medium">{t("Aucun module")}</p>
            <p className="text-xs">{t("Créez d'abord un module, puis ajoutez-y des cours.")}</p>
          </div>
        ) : modules ? (
          <div className="max-h-96 overflow-y-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">{t("N°")}</TableHead>
                  <TableHead className="w-[40%]">{t("Module")}</TableHead>
                  <TableHead>{t("Durée")}</TableHead>
                  <TableHead>{t("Cours")}</TableHead>
                  <TableHead className="text-right">{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {modules
                  .slice()
                  .sort((a, b) => a.ordre - b.ordre)
                  .map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {m.ordre}
                      </TableCell>
                      <TableCell className="font-medium">
                        <span className="line-clamp-2 leading-snug">{t(m.titre)}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDuree(m.duree)}
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">—</TableCell>
                      <TableCell className="text-right">
                        <ModuleContentDialog module={m} onChanged={onChanged} />
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => setCurrentOpen(false)}>
            {t("Fermer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
