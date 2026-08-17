import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  MoreHorizontal,
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  SendHorizonal,
  CheckCircle2,
  Archive,
  Pencil,
  Wrench,
  RotateCcw,
  XCircle,
  Layers,
  ExternalLink,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { translate, useI18n } from "@/lib/i18n";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  listFormations,
  createFormation,
  updateFormation,
  submitFormation,
  publishFormation,
  requestRectification,
  rejectFormation,
  setMaintenance,
  archiveFormation,
  restoreFormation,
  FormationError,
} from "@/api/formations";
import { createModule, ModuleError } from "@/api/modules";
import { uploadImageToCloudinary, CloudinaryError } from "@/api/cloudinary";

// ─────────────────────────────────────────────
// TYPES (calqués sur les DTOs backend)
// ─────────────────────────────────────────────

type Statut =
  | "BROUILLON"
  | "EN_REVUE"
  | "PUBLIE"
  | "ARCHIVE"
  | "EN_MAINTENANCE"
  | "RECTIFIE";
type Volet = "BUSINESS" | "FREELANCE";
type Niveau = "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";

interface Formation {
  id: string;
  titre: string;
  titreMg?: string | null;
  description: string;
  descriptionMg?: string | null;
  objectifs: string[];
  volet: Volet;
  niveau: Niveau;
  statut: Statut;
  dureeEstimee: number;
  imageUrl: string | null;
  previewUrl: string | null;
  totalInscrits: number;
  noteMoyenne: number | null;
  nombreModules: number;
  createdAt: string;
  updatedAt: string;
}

interface PaginatedFormations {
  data: Formation[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─────────────────────────────────────────────
// ROUTE
// ─────────────────────────────────────────────

export const Route = createFileRoute("/app/admin/formations")({
  head: () => ({ meta: [{ title: `${translate("Gestion formations")} — Admin Teach` }] }),
  component: AdminFormations,
});

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

const STATUT_CONFIG: Record<
  Statut,
  { label: string; variant: "default" | "secondary" | "outline" | "destructive"; className: string }
> = {
  BROUILLON:     { label: "Brouillon",     variant: "secondary", className: "bg-slate-100 text-slate-600 border-slate-200" },
  EN_REVUE:      { label: "En révision",   variant: "outline",   className: "bg-blue-50 text-blue-700 border-blue-200" },
  PUBLIE:        { label: "Publié",        variant: "default",   className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  ARCHIVE:       { label: "Archivé",       variant: "secondary", className: "bg-amber-50 text-amber-700 border-amber-200" },
  RECTIFIE:      { label: "Rectification", variant: "outline",   className: "bg-orange-50 text-orange-700 border-orange-200" },
  EN_MAINTENANCE: { label: "Maintenance",  variant: "outline",   className: "bg-purple-50 text-purple-700 border-purple-200" },
};

function StatutBadge({ statut }: { statut: Statut }) {
  const { t } = useI18n();
  const cfg = STATUT_CONFIG[statut] ?? { label: statut, className: "" };
  return (
    <Badge variant="outline" className={`text-xs font-medium ${cfg.className}`}>
      {t(cfg.label)}
    </Badge>
  );
}

function formatDuree(minutes: number): string {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? m : ""}` : `${m}min`;
}

// ─────────────────────────────────────────────
// API HELPERS
// ─────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error || body?.message || `Erreur ${res.status}`);
  }
  return res.json();
}

// ─────────────────────────────────────────────
// HOOK : liste formations
// ─────────────────────────────────────────────

interface Filters {
  page: number;
  limit: number;
  search: string;
  volet: string;
  niveau: string;
  statut: string;
  sortBy: string;
  sortOrder: "asc" | "desc";
}

function useFormations(filters: Filters) {
  const { t } = useI18n();
  const [data, setData] = useState<PaginatedFormations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFormations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listFormations(filters);
      console.log("RAW RESULT:", result);
      setData(result);
    } catch (err) {
      const message =
        err instanceof FormationError ? err.message : t("Erreur lors du chargement");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchFormations();
  }, [fetchFormations]);

  return { data, loading, error, refetch: fetchFormations };
}

// ─────────────────────────────────────────────
// DIALOG : Créer une formation
// ─────────────────────────────────────────────

interface CreateFormationDialogProps {
  onCreated: () => void;
}

function CreateFormationDialog({ onCreated }: CreateFormationDialogProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    titre: "",
    description: "",
    objectifs: "",
    volet: "FREELANCE" as Volet,
    niveau: "DEBUTANT" as Niveau,
    dureeEstimee: "",
  });

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Le titre doit contenir au moins 3 caractères"));
      return;
    }
    if (form.description.trim().length < 10) {
      toast.error(t("La description doit contenir au moins 10 caractères"));
      return;
    }

    setSubmitting(true);
    try {
      const objectifs = form.objectifs
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean);

      await createFormation({
        titre: form.titre.trim(),
        description: form.description.trim(),
        objectifs,
        volet: form.volet,
        niveau: form.niveau,
        dureeEstimee: Number(form.dureeEstimee) || 0,
      });

      toast.success(t("Formation créée avec succès"));
      setOpen(false);
      setForm({ titre: "", description: "", objectifs: "", volet: "FREELANCE", niveau: "DEBUTANT", dureeEstimee: "" });
      onCreated();
    } catch (err) {
      const message = err instanceof FormationError ? err.message : t("Erreur lors de la création");
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1.5 h-4 w-4" /> {t("Nouvelle formation")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Nouvelle formation")}</DialogTitle>
          <DialogDescription>
            {t("La formation sera créée en brouillon. Vous pourrez la soumettre à la validation ensuite.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("Titre")} <span className="text-destructive">*</span></Label>
            <Input
              placeholder={t("Ex. : Créer son activité freelance")}
              value={form.titre}
              onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("Volet")}</Label>
              <Select value={form.volet} onValueChange={(v) => setForm((f) => ({ ...f, volet: v as Volet }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FREELANCE">{t("Freelance")}</SelectItem>
                  <SelectItem value="BUSINESS">{t("Business")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("Niveau")}</Label>
              <Select value={form.niveau} onValueChange={(v) => setForm((f) => ({ ...f, niveau: v as Niveau }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DEBUTANT">{t("Débutant")}</SelectItem>
                  <SelectItem value="INTERMEDIAIRE">{t("Intermédiaire")}</SelectItem>
                  <SelectItem value="AVANCE">{t("Avancé")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Durée estimée (minutes)")}</Label>
            <Input
              type="number"
              min={1}
              placeholder={t("Ex. : 120")}
              value={form.dureeEstimee}
              onChange={(e) => setForm((f) => ({ ...f, dureeEstimee: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")} <span className="text-destructive">*</span></Label>
            <Textarea
              rows={3}
              placeholder={t("Décrivez cette formation en quelques phrases...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Objectifs")} <span className="text-muted-foreground text-xs">{t("(un par ligne)")}</span></Label>
            <Textarea
              rows={3}
              placeholder={t("Comprendre les bases du freelance\nRédiger ses premiers devis\nTrouver ses premiers clients")}
              value={form.objectifs}
              onChange={(e) => setForm((f) => ({ ...f, objectifs: e.target.value }))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {t("Créer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface CreateModuleDialogProps {
  formationId: string;
  formationTitre: string;
  onCreated: () => void;
}

function CreateModuleDialog({ formationId, formationTitre, onCreated }: CreateModuleDialogProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [form, setForm] = useState({
    titre: "",
    titreMg: "",
    description: "",
    descriptionMg: "",
    ordre: "",
    duree: "",
    estGratuit: false,
    validationHumaine: false,
  });

  const reset = () => {
    setImage(null);
    setForm({ titre: "", titreMg: "", description: "", descriptionMg: "", ordre: "", duree: "", estGratuit: false, validationHumaine: false });
  };

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3)        { toast.error(t("Le titre doit contenir au moins 3 caractères")); return; }
    if (!form.ordre || Number(form.ordre) <= 0) { toast.error(t("L'ordre doit être un nombre supérieur à 0")); return; }
    if (!form.duree || Number(form.duree) <= 0) { toast.error(t("La durée doit être un nombre supérieur à 0")); return; }
    if (Number(form.duree) > 600)             { toast.error(t("La durée ne peut pas dépasser 600 minutes (10h)")); return; }
    if (!image)                                { toast.error(t("Une image de couverture est requise")); return; }

    setSubmitting(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadImageToCloudinary(image, setUploadProgress);

      await createModule({
        formationId,
        titre: form.titre.trim(),
        titreMg: form.titreMg.trim() || undefined,
        description: form.description.trim() || null,
        descriptionMg: form.descriptionMg.trim() || undefined,
        ordre: Number(form.ordre),
        duree: Number(form.duree),
        image: uploaded.url,
        estGratuit: form.estGratuit,
        validationHumaine: form.validationHumaine,
      });

      toast.success(t("Module créé avec succès"));
      setOpen(false);
      reset();
      onCreated();
    } catch (err: any) {
      if (err instanceof CloudinaryError) {
        toast.error(t("Échec de l'upload de l'image : ") + err.message);
      } else {
        toast.error(err.message || t("Erreur lors de la création du module"));
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" className="h-8 w-8" title={t("Ajouter un module")}>
          <Layers className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Nouveau module")}</DialogTitle>
          <DialogDescription>
            {t("Dans la formation : ")}
            <span className="font-medium text-foreground">{t(formationTitre)}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("Titre")} <span className="text-destructive">*</span></Label>
            <Input
              placeholder={t("Ex. : Créer son activité freelance")}
              value={form.titre}
              onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("Ordre")} <span className="text-destructive">*</span></Label>
              <Input type="number" min={1} placeholder="1" value={form.ordre}
                onChange={(e) => setForm((f) => ({ ...f, ordre: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("Durée (min)")} <span className="text-destructive">*</span></Label>
              <Input type="number" min={1} max={600} placeholder="60" value={form.duree}
                onChange={(e) => setForm((f) => ({ ...f, duree: e.target.value }))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea rows={3} placeholder={t("Description du module...")} value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Image de couverture")} <span className="text-destructive">*</span></Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
                ${image ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"}`}
              onClick={() => document.getElementById(`module-image-input-${formationId}`)?.click()}
            >
              <input
                id={`module-image-input-${formationId}`}
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => setImage(e.target.files?.[0] ?? null)}
              />
              {image ? (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-primary truncate">{image.name}</p>
                  <p className="text-xs text-muted-foreground">{(image.size / 1024 / 1024).toFixed(2)} Mo</p>
                  <p className="text-xs text-muted-foreground">{t("(cliquer pour changer)")}</p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t("Cliquer pour choisir une image")}</p>
              )}
            </div>
            {uploadProgress !== null && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
                <p className="text-xs text-muted-foreground text-right">{uploadProgress}%</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`module-estGratuit-${formationId}`}
              checked={form.estGratuit}
              onChange={(e) => setForm((f) => ({ ...f, estGratuit: e.target.checked }))}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <Label htmlFor={`module-estGratuit-${formationId}`} className="cursor-pointer font-normal">
              {t("Module gratuit (accessible sans abonnement)")}
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`module-validationHumaine-${formationId}`}
              checked={form.validationHumaine}
              onChange={(e) => setForm((f) => ({ ...f, validationHumaine: e.target.checked }))}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <Label htmlFor={`module-validationHumaine-${formationId}`} className="cursor-pointer font-normal">
              {t("Validation par un mentor requise (après réussite du quiz)")}
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>{t("Annuler")}</Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {uploadProgress !== null && uploadProgress < 100 ? `Upload... ${uploadProgress}%` : t("Créer le module")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Modifier une formation
// ─────────────────────────────────────────────

interface EditFormationDialogProps {
  formation: Formation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

function EditFormationDialog({ formation, open, onOpenChange, onSaved }: EditFormationDialogProps) {
  const { t } = useI18n();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    titre: "",
    titreMg: "",
    description: "",
    descriptionMg: "",
    objectifs: "",
    volet: "FREELANCE" as Volet,
    niveau: "DEBUTANT" as Niveau,
    dureeEstimee: "",
  });

  useEffect(() => {
    if (open) {
      setForm({
        titre: formation.titre,
        titreMg: formation.titreMg ?? "",
        description: formation.description,
        descriptionMg: formation.descriptionMg ?? "",
        objectifs: (formation.objectifs ?? []).join("\n"),
        volet: formation.volet,
        niveau: formation.niveau,
        dureeEstimee: formation.dureeEstimee ? String(formation.dureeEstimee) : "",
      });
    }
  }, [open, formation]);

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Le titre doit contenir au moins 3 caractères"));
      return;
    }
    if (form.description.trim().length < 10) {
      toast.error(t("La description doit contenir au moins 10 caractères"));
      return;
    }

    const objectifs = form.objectifs
      .split("\n")
      .map((o) => o.trim())
      .filter(Boolean);
    if (objectifs.length === 0) {
      toast.error(t("Au moins un objectif est requis"));
      return;
    }

    setSubmitting(true);
    try {
      await updateFormation(formation.id, {
        titre: form.titre.trim(),
        titreMg: form.titreMg.trim() || undefined,
        description: form.description.trim(),
        descriptionMg: form.descriptionMg.trim() || undefined,
        objectifs,
        volet: form.volet,
        niveau: form.niveau,
        dureeEstimee: Number(form.dureeEstimee) || 0,
      });

      toast.success(t("Formation mise à jour avec succès"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      const message = err instanceof FormationError ? err.message : t("Erreur lors de la mise à jour");
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Modifier la formation")}</DialogTitle>
          <DialogDescription>
            {t("Modifiez les informations de cette formation.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("Titre")} <span className="text-destructive">*</span></Label>
            <Input
              placeholder={t("Ex. : Créer son activité freelance")}
              value={form.titre}
              onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("Volet")}</Label>
              <Select value={form.volet} onValueChange={(v) => setForm((f) => ({ ...f, volet: v as Volet }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FREELANCE">{t("Freelance")}</SelectItem>
                  <SelectItem value="BUSINESS">{t("Business")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("Niveau")}</Label>
              <Select value={form.niveau} onValueChange={(v) => setForm((f) => ({ ...f, niveau: v as Niveau }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DEBUTANT">{t("Débutant")}</SelectItem>
                  <SelectItem value="INTERMEDIAIRE">{t("Intermédiaire")}</SelectItem>
                  <SelectItem value="AVANCE">{t("Avancé")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Durée estimée (minutes)")}</Label>
            <Input
              type="number"
              min={1}
              placeholder={t("Ex. : 120")}
              value={form.dureeEstimee}
              onChange={(e) => setForm((f) => ({ ...f, dureeEstimee: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")} <span className="text-destructive">*</span></Label>
            <Textarea
              rows={3}
              placeholder={t("Décrivez cette formation en quelques phrases...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("Objectifs")} <span className="text-muted-foreground text-xs">{t("(un par ligne)")}</span></Label>
            <Textarea
              rows={3}
              placeholder={t("Comprendre les bases du freelance\nRédiger ses premiers devis\nTrouver ses premiers clients")}
              value={form.objectifs}
              onChange={(e) => setForm((f) => ({ ...f, objectifs: e.target.value }))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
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
// DROPDOWN : Actions workflow par formation
// ─────────────────────────────────────────────

interface WorkflowDropdownProps {
  formation: Formation;
  onAction: () => void;
}

type WorkflowAction = {
  label: string;
  icon: React.ReactNode;
  call: (id: string) => Promise<Formation>;
  confirm?: string;
  statuts: Statut[];
};

const WORKFLOW_ACTIONS: WorkflowAction[] = [
  {
    label: "Soumettre à validation",
    icon: <SendHorizonal className="h-4 w-4" />,
    call: submitFormation,
    statuts: ["BROUILLON", "RECTIFIE"],
  },
  {
    label: "Publier",
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
    call: publishFormation,
    statuts: ["EN_REVUE"],
  },
  {
    label: "Demander rectification",
    icon: <Wrench className="h-4 w-4 text-orange-500" />,
    call: requestRectification,
    statuts: ["EN_REVUE"],
  },
  {
    label: "Rejeter",
    icon: <XCircle className="h-4 w-4 text-red-500" />,
    call: rejectFormation,
    confirm: "Confirmer le rejet de cette formation ?",
    statuts: ["EN_REVUE"],
  },
  {
    label: "Mettre en maintenance",
    icon: <Wrench className="h-4 w-4 text-purple-500" />,
    call: setMaintenance,
    statuts: ["PUBLIE"],
  },
  {
    label: "Archiver",
    icon: <Archive className="h-4 w-4 text-amber-500" />,
    call: archiveFormation,
    confirm: "Archiver cette formation ? Elle ne sera plus visible.",
    statuts: ["PUBLIE", "EN_MAINTENANCE"],
  },
  {
    label: "Restaurer",
    icon: <RotateCcw className="h-4 w-4 text-blue-500" />,
    call: restoreFormation,
    statuts: ["ARCHIVE"],
  },
];

function WorkflowDropdown({ formation, onAction }: WorkflowDropdownProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const availableActions = WORKFLOW_ACTIONS.filter((a) =>
    a.statuts.includes(formation.statut)
  );

  const handleAction = async (action: WorkflowAction) => {
    if (action.confirm && !window.confirm(t(action.confirm))) return;

    setLoading(action.label);
    try {
      await action.call(formation.id);
      toast.success(`${t(action.label)} effectué`);
      onAction();
    } catch (err) {
      const message = err instanceof FormationError ? err.message : t("Erreur lors de l'action");
      toast.error(message);
    } finally {
      setLoading(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MoreHorizontal className="h-4 w-4" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal truncate">
          {t(formation.titre)}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Action d'édition toujours disponible */}
        <DropdownMenuItem
          onClick={() => setEditOpen(true)}
          className="gap-2"
        >
          <Pencil className="h-4 w-4" />
          {t("Modifier")}
        </DropdownMenuItem>

        {/* Consulter : ouvre l'espace formations (modules / quiz) */}
        <DropdownMenuItem className="gap-2" asChild>
          <Link to="/app/formations/$id" params={{ id: formation.id }}>
            <ExternalLink className="h-4 w-4" />
            {t("Consulter")}
          </Link>
        </DropdownMenuItem>

        {availableActions.length > 0 && <DropdownMenuSeparator />}

        {availableActions.map((action) => (
          <DropdownMenuItem
            key={action.label}
            onClick={() => handleAction(action)}
            className="gap-2"
            disabled={!!loading}
          >
            {action.icon}
            {t(action.label)}
          </DropdownMenuItem>
        ))}

        {availableActions.length === 0 && (
          <DropdownMenuItem disabled className="text-muted-foreground text-xs">
            {t("Aucune action disponible")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>

      <EditFormationDialog
        formation={formation}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={onAction}
      />
    </DropdownMenu>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────

function AdminFormations() {
  const { t } = useI18n();
  const [filters, setFilters] = useState<Filters>({
    page: 1,
    limit: 12,
    search: "",
    volet: "ALL",
    niveau: "ALL",
    statut: "ALL",
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // Debounce search
  const searchRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchInput, setSearchInput] = useState("");

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (searchRef.current) clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 400);
  };

  const setFilter = (key: keyof Filters, value: string | number) => {
    setFilters((f) => ({ ...f, [key]: value, page: 1 }));
  };

  const { data, loading, error, refetch } = useFormations(filters);

  const formations = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <>
      <PageHeader
        titre={t("Formations")}
        description={
          data
            ? `${data.total} formation${data.total > 1 ? "s" : ""} au total`
            : t("Catalogue, modules et contenus.")
        }
        action={<CreateFormationDialog onCreated={refetch} />}
      />

      {/* ── Filtres ── */}
      <div className="mb-4 flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-0 w-full sm:min-w-50 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8 h-9"
            placeholder={t("Rechercher...")}
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>

        {/* Volet */}
        <Select value={filters.volet} onValueChange={(v) => setFilter("volet", v)}>
          <SelectTrigger className="h-9 w-full sm:w-36">
            <SelectValue placeholder={t("Volet")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("Tous les volets")}</SelectItem>
            <SelectItem value="FREELANCE">{t("Freelance")}</SelectItem>
            <SelectItem value="BUSINESS">{t("Business")}</SelectItem>
          </SelectContent>
        </Select>

        {/* Niveau */}
        <Select value={filters.niveau} onValueChange={(v) => setFilter("niveau", v)}>
          <SelectTrigger className="h-9 w-full sm:w-40">
            <SelectValue placeholder={t("Niveau")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("Tous les niveaux")}</SelectItem>
            <SelectItem value="DEBUTANT">{t("Débutant")}</SelectItem>
            <SelectItem value="INTERMEDIAIRE">{t("Intermédiaire")}</SelectItem>
            <SelectItem value="AVANCE">{t("Avancé")}</SelectItem>
          </SelectContent>
        </Select>

        {/* Statut */}
        <Select value={filters.statut} onValueChange={(v) => setFilter("statut", v)}>
          <SelectTrigger className="h-9 w-full sm:w-40">
            <SelectValue placeholder={t("Statut")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("Tous les statuts")}</SelectItem>
            <SelectItem value="BROUILLON">{t("Brouillon")}</SelectItem>
            <SelectItem value="EN_REVUE">{t("En révision")}</SelectItem>
            <SelectItem value="PUBLIE">{t("Publié")}</SelectItem>
            <SelectItem value="RECTIFIE">{t("Rectification")}</SelectItem>
            <SelectItem value="ARCHIVE">{t("Archivé")}</SelectItem>
            <SelectItem value="EN_MAINTENANCE">{t("Maintenance")}</SelectItem>
          </SelectContent>
        </Select>

        {/* Tri */}
        <Select value={filters.sortBy} onValueChange={(v) => setFilter("sortBy", v)}>
          <SelectTrigger className="h-9 w-full sm:w-44">
            <SelectValue placeholder={t("Trier par")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt">{t("Date de création")}</SelectItem>
            <SelectItem value="titre">{t("Titre")}</SelectItem>
            <SelectItem value="noteMoyenne">{t("Note moyenne")}</SelectItem>
            <SelectItem value="totalInscrits">{t("Inscrits")}</SelectItem>
            <SelectItem value="dureeEstimee">{t("Durée")}</SelectItem>
          </SelectContent>
        </Select>

        {/* Ordre */}
        <Select value={filters.sortOrder} onValueChange={(v) => setFilter("sortOrder", v as "asc" | "desc")}>
          <SelectTrigger className="h-9 w-full sm:w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desc">{t("Décroissant")}</SelectItem>
            <SelectItem value="asc">{t("Croissant")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ── Table ── */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              {t("Chargement...")}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-destructive">
              <AlertCircle className="h-6 w-6" />
              <p className="text-sm">{t(error)}</p>
              <Button variant="outline" size="sm" onClick={refetch}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : formations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2 text-muted-foreground">
              <p className="text-sm font-medium">{t("Aucune formation trouvée")}</p>
              <p className="text-xs">{t("Modifiez vos filtres ou créez une nouvelle formation.")}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[35%]">{t("Titre")}</TableHead>
                  <TableHead>{t("Volet")}</TableHead>
                  <TableHead>{t("Niveau")}</TableHead>
                  <TableHead>{t("Statut")}</TableHead>
                  <TableHead>{t("Modules")}</TableHead>
                  <TableHead>{t("Inscrits")}</TableHead>
                  <TableHead>{t("Durée")}</TableHead>
                  <TableHead>{t("Note")}</TableHead>
                  <TableHead className="text-right w-10">{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formations.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">
                      <span className="line-clamp-2 leading-snug">{t(f.titre)}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {f.volet === "FREELANCE" ? t("Freelance") : t("Business")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {f.niveau === "DEBUTANT"
                          ? t("Débutant")
                          : f.niveau === "INTERMEDIAIRE"
                          ? t("Intermédiaire")
                          : t("Avancé")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <StatutBadge statut={f.statut as Statut} />
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {f.nombreModules}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {f.totalInscrits}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDuree(f.dureeEstimee)}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground text-sm">
                      {f.noteMoyenne != null ? f.noteMoyenne.toFixed(1) : "—"}
                    </TableCell>
                    {/* <TableCell className="text-right">
                      <WorkflowDropdown formation={f} onAction={refetch} />
                    </TableCell> */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild size="icon" variant="ghost" title={t("Accéder à la formation")}>
                          <Link to="/app/formations/$id" params={{ id: f.id }}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <CreateModuleDialog
                          formationId={f.id}
                          formationTitre={f.titre}
                          onCreated={refetch}
                        />
                        <WorkflowDropdown formation={f} onAction={refetch} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Pagination ── */}
      {!loading && !error && formations.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>
            Page {filters.page} sur {totalPages} — {data?.total} résultat{(data?.total ?? 0) > 1 ? "s" : ""}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={filters.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={filters.page >= totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}