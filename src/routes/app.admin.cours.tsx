import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Plus,
  Loader2,
  AlertCircle,
  ChevronRight,
  BookOpen,
  FileVideo,
  FileText,
  FileAudio,
  Presentation,
  ClipboardList,
  Dumbbell,
  Layers,
  Clock,
  Eye,
  Lock,
  Unlock,
  Gift,
  ExternalLink,
  Pencil,
  Trash2,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { translate, useI18n } from "@/lib/i18n";
import { useState, useEffect, useCallback } from "react";
import {
  listFormationsSummary,
  listModules,
  listCoursByModule,
  getCoursDetail,
  createCours,
  updateCours,
  deleteCours,
  createSupport,
  updateSupport,
  deleteSupport,
  type FormationSummary,
  type Module,
  type Cours,
  type Support,
} from "@/api/cours";
import { uploadFileToCloudinary, CloudinaryError } from "@/api/cloudinary";
import { DocumentPreviewDialog } from "@/components/document-preview";

// ─────────────────────────────────────────────
// ROUTE
// ─────────────────────────────────────────────

export const Route = createFileRoute("/app/admin/cours")({
  head: () => ({ meta: [{ title: `${translate("Cours & Supports")} — Admin Teach` }] }),
  component: AdminCours,
});

// ─────────────────────────────────────────────
// CONFIG UI
// ─────────────────────────────────────────────

const TYPE_COURS_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  THEORIQUE: {
    label: "Théorique",
    icon: <BookOpen className="h-3.5 w-3.5" />,
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  PRATIQUE: {
    label: "Pratique",
    icon: <Dumbbell className="h-3.5 w-3.5" />,
    color: "bg-violet-50 text-violet-700 border-violet-200",
  },
  QUIZ: {
    label: "Quiz",
    icon: <ClipboardList className="h-3.5 w-3.5" />,
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PROJET: {
    label: "Projet",
    icon: <Layers className="h-3.5 w-3.5" />,
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

const TYPE_SUPPORT_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> =
  {
    VIDEO: { label: "Vidéo", icon: <FileVideo className="h-4 w-4" />, color: "text-blue-600" },
    PDF: { label: "PDF", icon: <FileText className="h-4 w-4" />, color: "text-red-600" },
    AUDIO: { label: "Audio", icon: <FileAudio className="h-4 w-4" />, color: "text-purple-600" },
    SLIDES: {
      label: "Slides",
      icon: <Presentation className="h-4 w-4" />,
      color: "text-orange-600",
    },
    TEXTE: { label: "Texte", icon: <FileText className="h-4 w-4" />, color: "text-slate-600" },
    IMAGE: { label: "Image", icon: <ImageIcon className="h-4 w-4" />, color: "text-emerald-600" },
    EXERCICE_PRATIQUE: {
      label: "Exercice",
      icon: <Dumbbell className="h-4 w-4" />,
      color: "text-emerald-600",
    },
  };

const ACCESS_LEVEL_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> =
  {
    FREE: {
      label: "Gratuit",
      icon: <Gift className="h-3 w-3" />,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    PREMIUM: {
      label: "Premium",
      icon: <Lock className="h-3 w-3" />,
      color: "bg-amber-50 text-amber-700 border-amber-200",
    },
    VIP: {
      label: "VIP",
      icon: <Lock className="h-3 w-3" />,
      color: "bg-purple-50 text-purple-700 border-purple-200",
    },
  };

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function formatDuree(minutes: number) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? m : ""}` : `${m}min`;
}

function formatSecondes(s: number | null) {
  if (!s) return null;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────
// DIALOG : Créer un cours
// ─────────────────────────────────────────────

interface CreateCoursDialogProps {
  moduleId: string;
  moduleTitre: string;
  onCreated: () => void;
}

function CreateCoursDialog({ moduleId, moduleTitre, onCreated }: CreateCoursDialogProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  const reset = () =>
    setForm({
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

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Titre trop court (min. 3 caractères)"));
      return;
    }
    if (!form.ordre || Number(form.ordre) < 1) {
      toast.error(t("L'ordre doit être ≥ 1"));
      return;
    }
    if (!form.dureeMinutes || Number(form.dureeMinutes) < 1) {
      toast.error(t("Durée invalide"));
      return;
    }

    setSubmitting(true);
    try {
      await createCours({
        moduleId,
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
      });
      toast.success(t("Cours créé avec succès"));
      setOpen(false);
      reset();
      onCreated();
    } catch (err: any) {
      toast.error(err.message || t("Erreur lors de la création"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5 h-8">
          <Plus className="h-3.5 w-3.5" /> {t("Ajouter un cours")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Nouveau cours")}</DialogTitle>
          <DialogDescription>
            {t("Dans le module : ")}
            <span className="font-medium text-foreground">{t(moduleTitre)}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>
              {t("Titre")} <span className="text-destructive">*</span>
            </Label>
            <Input
              placeholder={t("Ex. : Introduction à Node.js")}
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
                placeholder="15"
                value={form.dureeMinutes}
                onChange={(e) => setForm((f) => ({ ...f, dureeMinutes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                {t("Type")} <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.typeCours}
                onValueChange={(v) => setForm((f) => ({ ...f, typeCours: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="THEORIQUE">{t("Théorique")}</SelectItem>
                  <SelectItem value="PRATIQUE">{t("Pratique")}</SelectItem>
                  <SelectItem value="QUIZ">{t("Quiz")}</SelectItem>
                  <SelectItem value="PROJET">{t("Projet")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Résumé")} <span className="text-muted-foreground text-xs">{t("(visible dans la liste)")}</span>
            </Label>
            <Input
              placeholder={t("Aperçu court du cours")}
              value={form.resume}
              onChange={(e) => setForm((f) => ({ ...f, resume: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea
              rows={3}
              placeholder={t("Description détaillée...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="estGratuit"
              checked={form.estGratuit}
              onChange={(e) => setForm((f) => ({ ...f, estGratuit: e.target.checked }))}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <Label htmlFor="estGratuit" className="cursor-pointer font-normal">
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
            {t("Créer le cours")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Ajouter un support
// ─────────────────────────────────────────────

interface CreateSupportDialogProps {
  coursId: string;
  coursTitre: string;
  onCreated: () => void;
}

function CreateSupportDialog({ coursId, coursTitre, onCreated }: CreateSupportDialogProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    titre: "",
    titreMg: "",
    description: "",
    descriptionMg: "",
    type: "VIDEO",
    ordre: "",
    accessLevel: "FREE",
    dureeSecondes: "",
  });
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const reset = () => {
    setFile(null);
    setForm({
      titre: "",
      titreMg: "",
      description: "",
      descriptionMg: "",
      type: "VIDEO",
      ordre: "",
      accessLevel: "FREE",
      dureeSecondes: "",
    });
  };

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Titre trop court (min. 3 caractères)"));
      return;
    }
    if (!form.ordre || Number(form.ordre) < 1) {
      toast.error(t("L'ordre doit être ≥ 1"));
      return;
    }
    if (!file) {
      toast.error(t("Un fichier est requis"));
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
        ordre: Number(form.ordre),
        accessLevel: form.accessLevel,
        dureeSecondes: form.dureeSecondes ? Number(form.dureeSecondes) : uploaded.dureeSecondes,
        tailleMo: uploaded.tailleMo,
        mimeType: uploaded.mimeType,
      });

      toast.success(t("Support ajouté avec succès"));
      setOpen(false);
      reset();
      onCreated();
    } catch (err: any) {
      if (err instanceof CloudinaryError) {
        toast.error(t("Échec de l'upload : ") + err.message);
      } else {
        toast.error(err.message || t("Erreur lors de l'ajout"));
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const needsDuree = form.type === "VIDEO" || form.type === "AUDIO";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs">
          <Plus className="h-3 w-3" /> {t("Support")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Nouveau support")}</DialogTitle>
          <DialogDescription>
            {t("Pour le cours : ")}
            <span className="font-medium text-foreground">{t(coursTitre)}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>
                {t("Type")} <span className="text-destructive">*</span>
              </Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VIDEO">{t("Vidéo")}</SelectItem>
                  <SelectItem value="PDF">{t("PDF")}</SelectItem>
                  <SelectItem value="AUDIO">{t("Audio")}</SelectItem>
                  <SelectItem value="SLIDES">{t("Slides")}</SelectItem>
                  <SelectItem value="TEXTE">{t("Texte")}</SelectItem>
                  <SelectItem value="EXERCICE_PRATIQUE">{t("Exercice")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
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
              <Label>{t("Accès")}</Label>
              <Select
                value={form.accessLevel}
                onValueChange={(v) => setForm((f) => ({ ...f, accessLevel: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FREE">{t("Gratuit")}</SelectItem>
                  <SelectItem value="PREMIUM">{t("Premium")}</SelectItem>
                  <SelectItem value="VIP">{t("VIP")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {needsDuree && (
            <div className="space-y-1.5">
              <Label>
                {t("Durée (secondes)")}
                {form.type === "VIDEO" && <span className="text-destructive"> *</span>}
              </Label>
              <Input
                type="number"
                min={1}
                placeholder={t("Ex. : 600 pour 10 minutes")}
                value={form.dureeSecondes}
                onChange={(e) => setForm((f) => ({ ...f, dureeSecondes: e.target.value }))}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea
              rows={2}
              placeholder={t("Description optionnelle...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Fichier")} <span className="text-destructive">*</span>
            </Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
                ${
                  file
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"
                }`}
              onClick={() => document.getElementById(`file-input-${coursId}`)?.click()}
            >
              <input
                id={`file-input-${coursId}`}
                type="file"
                className="hidden"
                accept={
                  form.type === "VIDEO"
                    ? "video/*"
                    : form.type === "PDF"
                      ? "application/pdf"
                      : form.type === "AUDIO"
                        ? "audio/*"
                        : form.type === "SLIDES"
                          ? ".ppt,.pptx"
                          : "*/*"
                }
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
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
                  <p className="text-sm text-muted-foreground">{t("Cliquer pour choisir un fichier")}</p>
                  <p className="text-xs text-muted-foreground/60">
                    {t("Stockage Cloudinary — vidéos, PDF, audio, slides")}
                  </p>
                </div>
              )}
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
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {uploadProgress !== null && uploadProgress < 100
              ? `${t("Upload...")} ${uploadProgress}%`
              : t("Ajouter")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Modifier un cours
// ─────────────────────────────────────────────

interface EditCoursDialogProps {
  cours: Cours;
  onSaved: () => void;
}

function EditCoursDialog({ cours, onSaved }: EditCoursDialogProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  useEffect(() => {
    if (open) {
      setForm({
        titre: cours.titre,
        titreMg: cours.titreMg ?? "",
        description: cours.description ?? "",
        descriptionMg: cours.descriptionMg ?? "",
        resume: cours.resume ?? "",
        resumeMg: cours.resumeMg ?? "",
        ordre: String(cours.ordre),
        dureeMinutes: String(cours.dureeMinutes),
        typeCours: cours.typeCours,
        estGratuit: cours.estGratuit,
      });
    }
  }, [open, cours]);

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Titre trop court (min. 3 caractères)"));
      return;
    }
    if (!form.ordre || Number(form.ordre) < 1) {
      toast.error(t("L'ordre doit être ≥ 1"));
      return;
    }
    if (!form.dureeMinutes || Number(form.dureeMinutes) < 1) {
      toast.error(t("Durée invalide"));
      return;
    }

    setSubmitting(true);
    try {
      await updateCours(cours.id, {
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
      });
      toast.success(t("Cours mis à jour avec succès"));
      setOpen(false);
      onSaved();
    } catch (err: any) {
      toast.error(err.message || t("Erreur lors de la mise à jour"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" className="h-7 w-7" title={t("Modifier le cours")}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Modifier le cours")}</DialogTitle>
          <DialogDescription>
            {t("Dans le module : ")}
            <span className="font-medium text-foreground">{t(cours.titre)}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>
              {t("Titre")} <span className="text-destructive">*</span>
            </Label>
            <Input
              placeholder={t("Ex. : Introduction à Node.js")}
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
                placeholder="15"
                value={form.dureeMinutes}
                onChange={(e) => setForm((f) => ({ ...f, dureeMinutes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                {t("Type")} <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.typeCours}
                onValueChange={(v) => setForm((f) => ({ ...f, typeCours: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="THEORIQUE">{t("Théorique")}</SelectItem>
                  <SelectItem value="PRATIQUE">{t("Pratique")}</SelectItem>
                  <SelectItem value="QUIZ">{t("Quiz")}</SelectItem>
                  <SelectItem value="PROJET">{t("Projet")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Résumé")} <span className="text-muted-foreground text-xs">{t("(visible dans la liste)")}</span>
            </Label>
            <Input
              placeholder={t("Aperçu court du cours")}
              value={form.resume}
              onChange={(e) => setForm((f) => ({ ...f, resume: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea
              rows={3}
              placeholder={t("Description détaillée...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`edit-estGratuit-${cours.id}`}
              checked={form.estGratuit}
              onChange={(e) => setForm((f) => ({ ...f, estGratuit: e.target.checked }))}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <Label htmlFor={`edit-estGratuit-${cours.id}`} className="cursor-pointer font-normal">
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
            {t("Enregistrer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// BOUTON : Supprimer un cours
// ─────────────────────────────────────────────

interface DeleteCoursButtonProps {
  cours: Cours;
  onDeleted: () => void;
}

function DeleteCoursButton({ cours, onDeleted }: DeleteCoursButtonProps) {
  const { t } = useI18n();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`${t("Supprimer le cours «")} ${t(cours.titre)} ${t("» ? Ses supports seront aussi supprimés.")}`)) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCours(cours.id);
      toast.success(t("Cours supprimé"));
      onDeleted();
    } catch (err: any) {
      toast.error(err.message || t("Erreur lors de la suppression"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Button
      size="icon"
      variant="ghost"
      className="h-7 w-7 text-destructive hover:text-destructive"
      title={t("Supprimer le cours")}
      onClick={handleDelete}
      disabled={deleting}
    >
      {deleting ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
    </Button>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Modifier un support
// ─────────────────────────────────────────────

interface EditSupportDialogProps {
  support: Support;
  onSaved: () => void;
}

function EditSupportDialog({ support, onSaved }: EditSupportDialogProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    titre: "",
    titreMg: "",
    description: "",
    descriptionMg: "",
    ordre: "",
    accessLevel: "FREE",
  });

  useEffect(() => {
    if (open) {
      setForm({
        titre: support.titre,
        titreMg: support.titreMg ?? "",
        description: support.description ?? "",
        descriptionMg: support.descriptionMg ?? "",
        ordre: String(support.ordre),
        accessLevel: support.accessLevel,
      });
    }
  }, [open, support]);

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Titre trop court (min. 3 caractères)"));
      return;
    }
    if (!form.ordre || Number(form.ordre) < 1) {
      toast.error(t("L'ordre doit être ≥ 1"));
      return;
    }

    setSubmitting(true);
    try {
      await updateSupport(support.id, {
        titre: form.titre.trim(),
        titreMg: form.titreMg.trim() || undefined,
        description: form.description.trim() || null,
        descriptionMg: form.descriptionMg.trim() || undefined,
        ordre: Number(form.ordre),
        accessLevel: form.accessLevel,
      });
      toast.success(t("Support mis à jour avec succès"));
      setOpen(false);
      onSaved();
    } catch (err: any) {
      toast.error(err.message || t("Erreur lors de la mise à jour"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" className="h-7 w-7" title={t("Modifier le support")}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Modifier le support")}</DialogTitle>
          <DialogDescription>
            {t(support.titre)} — {t(TYPE_SUPPORT_CONFIG[support.type]?.label ?? support.type)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              <Label>{t("Accès")}</Label>
              <Select
                value={form.accessLevel}
                onValueChange={(v) => setForm((f) => ({ ...f, accessLevel: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FREE">{t("Gratuit")}</SelectItem>
                  <SelectItem value="PREMIUM">{t("Premium")}</SelectItem>
                  <SelectItem value="VIP">{t("VIP")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea
              rows={2}
              placeholder={t("Description optionnelle...")}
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
            {t("Enregistrer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// BOUTON : Supprimer un support
// ─────────────────────────────────────────────

interface DeleteSupportButtonProps {
  support: Support;
  onDeleted: () => void;
}

function DeleteSupportButton({ support, onDeleted }: DeleteSupportButtonProps) {
  const { t } = useI18n();
  const [deleting, setDeleting] = useState(false);
  const published = support.status === "PUBLIE";

  const handleDelete = async () => {
    if (!window.confirm(`${t("Supprimer le support «")} ${t(support.titre)} » ?`)) {
      return;
    }
    setDeleting(true);
    try {
      await deleteSupport(support.id);
      toast.success(t("Support supprimé"));
      onDeleted();
    } catch (err: any) {
      toast.error(err.message || t("Erreur lors de la suppression"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Button
      size="icon"
      variant="ghost"
      className="h-7 w-7 text-destructive hover:text-destructive"
      title={
        published ? t("Un support publié doit d'abord être archivé") : t("Supprimer le support")
      }
      onClick={handleDelete}
      disabled={deleting || published}
    >
      {deleting ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
    </Button>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT : Carte support
// ─────────────────────────────────────────────

function SupportCard({
  support,
  onChanged,
}: {
  support: Support;
  onChanged?: () => void;
}) {
  const { t } = useI18n();
  const [previewOpen, setPreviewOpen] = useState(false);

  const cfg = TYPE_SUPPORT_CONFIG[support.type] ?? {
    label: support.type,
    icon: <FileText className="h-4 w-4" />,
    color: "text-slate-600",
  };
  const accessCfg = ACCESS_LEVEL_CONFIG[support.accessLevel] ?? {
    label: support.accessLevel,
    icon: null,
    color: "",
  };

  const previewable =
    support.type === "VIDEO" ||
    support.type === "AUDIO" ||
    support.type === "PDF" ||
    support.type === "IMAGE";

  return (
    <>
      <div className="flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2">
        <span className={`shrink-0 ${cfg.color}`}>{cfg.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{t(support.titre)}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground">{t(cfg.label)}</span>
            {support.dureeSecondes && (
              <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                <Clock className="h-2.5 w-2.5" />
                {formatSecondes(support.dureeSecondes)}
              </span>
            )}
            {support.tailleMo && (
              <span className="text-xs text-muted-foreground">
                {support.tailleMo.toFixed(1)} Mo
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {previewable ? (
            <button
              type="button"
              title={t("Visualiser le document")}
              onClick={() => setPreviewOpen(true)}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          ) : (
            <a
              href={support.urlFichier}
              target="_blank"
              rel="noreferrer"
              title={t("Ouvrir le document")}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {support.isOfflineAllowed ? (
            <span title={t("Disponible hors ligne")} className="text-muted-foreground">
              <Unlock className="h-3.5 w-3.5" />
            </span>
          ) : (
            <span title={t("Non disponible hors ligne")} className="text-muted-foreground/40">
              <Lock className="h-3.5 w-3.5" />
            </span>
          )}
          <Badge variant="outline" className={`text-xs gap-1 ${accessCfg.color}`}>
            {accessCfg.icon}
            {t(accessCfg.label)}
          </Badge>
          {onChanged && (
            <>
              <EditSupportDialog support={support} onSaved={onChanged} />
              <DeleteSupportButton support={support} onDeleted={onChanged} />
            </>
          )}
        </div>
      </div>

      {previewable && (
        <DocumentPreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          document={support}
        />
      )}
    </>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT : Cours d'un module (avec supports lazy)
// ─────────────────────────────────────────────

interface ModuleCoursProps {
  module: Module;
}

function ModuleCours({ module }: ModuleCoursProps) {
  const { t } = useI18n();
  const [cours, setCours] = useState<Cours[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedCoursId, setExpandedCoursId] = useState<string | null>(null);
  const [supportsMap, setSupportsMap] = useState<Record<string, Support[]>>({});
  const [loadingSupportsId, setLoadingSupportsId] = useState<string | null>(null);

  const fetchCours = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listCoursByModule(module.id);
      setCours(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [module.id]);

  useEffect(() => {
    fetchCours();
  }, [fetchCours]);

  const fetchSupports = useCallback(
    async (coursId: string) => {
      if (supportsMap[coursId] !== undefined) return; // déjà en cache
      setLoadingSupportsId(coursId);
      try {
        const detail = await getCoursDetail(coursId);
        setSupportsMap((prev) => ({ ...prev, [coursId]: detail.supports ?? [] }));
      } catch {
        setSupportsMap((prev) => ({ ...prev, [coursId]: [] }));
      } finally {
        setLoadingSupportsId(null);
      }
    },
    [supportsMap],
  );

  const handleToggleCours = (coursId: string) => {
    if (expandedCoursId === coursId) {
      setExpandedCoursId(null);
    } else {
      setExpandedCoursId(coursId);
      fetchSupports(coursId);
    }
  };

  const handleSupportCreated = (coursId: string) => {
    // Invalide le cache pour ce cours et recharge
    setSupportsMap((prev) => {
      const next = { ...prev };
      delete next[coursId];
      return next;
    });
    // Déclenche le rechargement si le cours est toujours ouvert
    if (expandedCoursId === coursId) {
      fetchSupports(coursId);
    }
  };

  if (loading)
    return (
      <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement des cours...")}
      </div>
    );

  if (error)
    return (
      <div className="flex items-center gap-2 py-3 text-sm text-destructive">
        <AlertCircle className="h-4 w-4" /> {t(error)}
      </div>
    );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between py-1">
        <p className="text-xs text-muted-foreground">{cours.length} cours</p>
        <CreateCoursDialog moduleId={module.id} moduleTitre={module.titre} onCreated={fetchCours} />
      </div>

      {cours.length === 0 ? (
        <div className="rounded-md border border-dashed py-6 text-center">
          <p className="text-sm text-muted-foreground">{t("Aucun cours dans ce module.")}</p>
          <p className="text-xs text-muted-foreground mt-1">{t("Ajoutez un premier cours ci-dessus.")}</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {[...cours]
            .sort((a, b) => a.ordre - b.ordre)
            .map((c) => {
              const typeCfg = TYPE_COURS_CONFIG[c.typeCours] ?? {
                label: c.typeCours,
                icon: null,
                color: "",
              };
              const isExpanded = expandedCoursId === c.id;
              const supports = supportsMap[c.id];

              return (
                <div key={c.id} className="rounded-md border bg-card overflow-hidden">
                  {/* ── Ligne cours ── */}
                  <div className="flex items-center gap-1 pr-1">
                    <button
                      onClick={() => handleToggleCours(c.id)}
                      className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 hover:bg-muted/40 transition-colors text-left"
                    >
                      <span className="text-xs tabular-nums text-muted-foreground w-5 shrink-0 text-right">
                        {c.ordre}.
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="text-sm font-medium truncate block">{t(c.titre)}</span>
                        {c.resume && (
                          <span className="text-xs text-muted-foreground truncate block">
                            {t(c.resume)}
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {c.estGratuit && (
                          <Badge
                            variant="outline"
                            className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"
                          >
                            <Gift className="h-2.5 w-2.5" /> {t("Gratuit")}
                          </Badge>
                        )}
                        <Badge variant="outline" className={`text-xs gap-1 ${typeCfg.color}`}>
                          {typeCfg.icon}
                          {t(typeCfg.label)}
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuree(c.dureeMinutes)}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {c.vueCount}
                        </span>
                        <ChevronRight
                          className={`h-4 w-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-90" : ""}`}
                        />
                      </div>
                    </button>
                    <EditCoursDialog cours={c} onSaved={fetchCours} />
                    <DeleteCoursButton cours={c} onDeleted={fetchCours} />
                  </div>

                  {/* ── Panneau supports ── */}
                  {isExpanded && (
                    <div className="border-t bg-muted/10 px-3 py-3 space-y-2">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          {t("Supports")}
                        </p>
                        <CreateSupportDialog
                          coursId={c.id}
                          coursTitre={c.titre}
                          onCreated={() => handleSupportCreated(c.id)}
                        />
                      </div>

                      {loadingSupportsId === c.id ? (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t("Chargement...")}
                        </div>
                      ) : supports && supports.length > 0 ? (
                        <div className="space-y-1.5">
                          {[...supports]
                            .sort((a, b) => a.ordre - b.ordre)
                            .map((s) => (
                              <SupportCard
                                key={s.id}
                                support={s}
                                onChanged={() => handleSupportCreated(c.id)}
                              />
                            ))}
                        </div>
                      ) : (
                        <div className="rounded-md border border-dashed py-4 text-center">
                          <p className="text-xs text-muted-foreground">{t("Aucun support attaché.")}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE PRINCIPALE
// ─────────────────────────────────────────────

function AdminCours() {
  const { t } = useI18n();
  const [formations, setFormations] = useState<FormationSummary[]>([]);
  const [loadingFormations, setLoadingFormations] = useState(true);
  const [selectedFormationId, setSelectedFormationId] = useState<string | null>(null);

  const [modules, setModules] = useState<Module[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [errorModules, setErrorModules] = useState<string | null>(null);

  // ── Chargement des formations pour le sélecteur ──
  useEffect(() => {
    const load = async () => {
      setLoadingFormations(true);
      try {
        const data = await listFormationsSummary();
        setFormations(data);
      } catch {
        toast.error(t("Impossible de charger les formations"));
      } finally {
        setLoadingFormations(false);
      }
    };
    load();
  }, []);

  // ── Chargement des modules quand la formation change ──
  useEffect(() => {
    if (!selectedFormationId) {
      setModules([]);
      return;
    }

    const load = async () => {
      setLoadingModules(true);
      setErrorModules(null);
      try {
        const data = await listModules(selectedFormationId);
        setModules(data);
      } catch (err: any) {
        setErrorModules(err.message);
      } finally {
        setLoadingModules(false);
      }
    };
    load();
  }, [selectedFormationId]);

  const selectedFormation = formations.find((f) => f.id === selectedFormationId);

  return (
    <>
      <PageHeader
        titre={t("Cours & Supports")}
        description={t("Gérez les cours et leurs supports pédagogiques par formation.")}
      />

      {/* ── Sélecteur de formation ── */}
      <div className="mb-6 flex items-center gap-3">
        <div className="w-full max-w-sm">
          <Select
            value={selectedFormationId ?? ""}
            onValueChange={(v) => setSelectedFormationId(v || null)}
            disabled={loadingFormations}
          >
            <SelectTrigger className="h-10">
              {loadingFormations ? (
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement...")}
                </span>
              ) : (
                <SelectValue placeholder={t("Choisir une formation...")} />
              )}
            </SelectTrigger>
            <SelectContent>
              {formations.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  <span className="flex items-center gap-2">
                    <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate">{t(f.titre)}</span>
                    <Badge variant="secondary" className="text-xs shrink-0">
                      {f.volet === "FREELANCE" ? t("Freelance") : t("Business")}
                    </Badge>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedFormation && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ChevronRight className="h-4 w-4" />
            <span>
              {selectedFormation.nombreModules} module
              {selectedFormation.nombreModules !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>

      {/* ── État : aucune formation sélectionnée ── */}
      {!selectedFormationId && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-24 text-center">
          <BookOpen className="h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">{t("Sélectionnez une formation")}</p>
          <p className="text-xs text-muted-foreground/70 mt-1">
            {t("Les modules et leurs cours s'afficheront ici.")}
          </p>
        </div>
      )}

      {/* ── Chargement des modules ── */}
      {selectedFormationId && loadingModules && (
        <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement des modules...")}
        </div>
      )}

      {/* ── Erreur modules ── */}
      {selectedFormationId && !loadingModules && errorModules && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{t(errorModules)}</p>
        </div>
      )}

      {/* ── Aucun module ── */}
      {selectedFormationId && !loadingModules && !errorModules && modules.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <Layers className="h-8 w-8 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">
            {t("Aucun module dans cette formation")}
          </p>
          <p className="text-xs text-muted-foreground/70 mt-1">
            {t("Créez d'abord des modules depuis la page Formations.")}
          </p>
        </div>
      )}

      {/* ── Accordion modules → cours ── */}
      {!loadingModules && !errorModules && modules.length > 0 && (
        <Accordion type="multiple" className="space-y-3">
          {modules.map((module) => (
            <AccordionItem
              key={module.id}
              value={module.id}
              className="border rounded-xl overflow-hidden shadow-sm"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/30 [&[data-state=open]]:bg-muted/20">
                <div className="flex items-center gap-3 w-full mr-2">
                  <span className="text-xs tabular-nums text-muted-foreground w-6 text-right shrink-0">
                    {module.ordre}.
                  </span>
                  <span className="font-medium text-left flex-1 truncate">{t(module.titre)}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      {module.nombreCours} cours
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuree(module.duree)}
                    </span>
                    {module.estGratuit && (
                      <Badge
                        variant="outline"
                        className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200"
                      >
                        {t("Gratuit")}
                      </Badge>
                    )}
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4 pt-2">
                <ModuleCours module={module} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </>
  );
}
