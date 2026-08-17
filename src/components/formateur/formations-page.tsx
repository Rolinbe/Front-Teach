import { Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  Loader2,
  AlertCircle,
  Pencil,
  Layers,
  ExternalLink,
  Send,
  MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { useState, useEffect, useCallback } from "react";
import {
  listMyFormations,
  createFormation,
  updateFormation,
  submitFormation,
  FormationError,
  type Formation,
  type Volet,
  type Niveau,
  type CreateFormationPayload,
} from "@/api/formations";
import { createModule, ModuleError } from "@/api/modules";
import { uploadImageToCloudinary, CloudinaryError } from "@/api/cloudinary";
import { FormationContentDialog } from "@/components/formateur/module-content-editor";
import { useI18n } from "@/lib/i18n";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

type FormationStatut =
  "BROUILLON" | "EN_REVUE" | "PUBLIE" | "ARCHIVE" | "EN_MAINTENANCE" | "RECTIFIE";

const STATUT_CONFIG: Record<FormationStatut, { label: string; className: string }> = {
  BROUILLON: { label: "Brouillon", className: "bg-slate-100 text-slate-600 border-slate-200" },
  EN_REVUE: { label: "En révision", className: "bg-blue-50 text-blue-700 border-blue-200" },
  PUBLIE: { label: "Publié", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  ARCHIVE: { label: "Archivé", className: "bg-amber-50 text-amber-700 border-amber-200" },
  RECTIFIE: { label: "Rectification", className: "bg-orange-50 text-orange-700 border-orange-200" },
  EN_MAINTENANCE: {
    label: "Maintenance",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

function StatutBadge({ statut }: { statut: FormationStatut }) {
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
// DIALOG : Créer / modifier une formation
// ─────────────────────────────────────────────

interface FormationFormProps {
  initial?: Formation;
  onDone: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function FormationDialog({ initial, onDone, open, onOpenChange }: FormationFormProps) {
  const { t } = useI18n();
  const [internalOpen, setInternalOpen] = useState(false);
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

  const isControlled = open !== undefined && onOpenChange !== undefined;
  const currentOpen = isControlled ? open : internalOpen;
  const setCurrentOpen = (o: boolean) => {
    if (isControlled) onOpenChange(o);
    else setInternalOpen(o);
  };

  const isEdit = !!initial;

  useEffect(() => {
    if (currentOpen && initial) {
      setForm({
        titre: initial.titre,
        titreMg: initial.titreMg ?? "",
        description: initial.description,
        descriptionMg: initial.descriptionMg ?? "",
        objectifs: (initial.objectifs ?? []).join("\n"),
        volet: initial.volet,
        niveau: initial.niveau,
        dureeEstimee: initial.dureeEstimee ? String(initial.dureeEstimee) : "",
      });
    }
  }, [currentOpen, initial]);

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

    const duree = Number(form.dureeEstimee) || 0;
    if (duree > 0 && (duree < 120 || duree > 6000)) {
      toast.error(t("La durée doit être comprise entre 120 et 6000 minutes"));
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateFormationPayload = {
        titre: form.titre.trim(),
        titreMg: form.titreMg.trim() || undefined,
        description: form.description.trim(),
        descriptionMg: form.descriptionMg.trim() || undefined,
        objectifs,
        volet: form.volet,
        niveau: form.niveau,
      };
      if (duree > 0) payload.dureeEstimee = duree;

      if (isEdit) {
        await updateFormation(initial.id, payload);
        toast.success(t("Formation mise à jour avec succès"));
      } else {
        await createFormation(payload);
        toast.success(t("Formation créée avec succès"));
      }
      setCurrentOpen(false);
      onDone();
    } catch (err) {
      const message =
        err instanceof FormationError
          ? err.message
          : isEdit
            ? t("Erreur lors de la mise à jour")
            : t("Erreur lors de la création");
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={currentOpen} onOpenChange={setCurrentOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          {isEdit ? (
            <Button size="sm" variant="outline">
              <Pencil className="mr-1.5 h-4 w-4" /> {t("Modifier")}
            </Button>
          ) : (
            <Button>
              <Plus className="mr-1.5 h-4 w-4" /> {t("Nouvelle formation")}
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("Modifier la formation") : t("Nouvelle formation")}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? t("Modifiez les informations de cette formation.")
              : t(
                  "La formation sera créée en brouillon. Vous pourrez la soumettre à la validation ensuite.",
                )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>
              {t("Titre")} <span className="text-destructive">*</span>
            </Label>
            <Input
              placeholder={t("Ex. : Créer son activité freelance")}
              value={form.titre}
              onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("Volet")}</Label>
              <Select
                value={form.volet}
                onValueChange={(v) => setForm((f) => ({ ...f, volet: v as Volet }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FREELANCE">{t("Freelance")}</SelectItem>
                  <SelectItem value="BUSINESS">{t("Business")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("Niveau")}</Label>
              <Select
                value={form.niveau}
                onValueChange={(v) => setForm((f) => ({ ...f, niveau: v as Niveau }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DEBUTANT">{t("Débutant")}</SelectItem>
                  <SelectItem value="INTERMEDIAIRE">{t("Intermédiaire")}</SelectItem>
                  <SelectItem value="AVANCE">{t("Avancé")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Durée estimée (minutes)")}{" "}
              <span className="text-muted-foreground text-xs">(120 – 6000)</span>
            </Label>
            <Input
              type="number"
              min={120}
              max={6000}
              placeholder={t("Ex. : 120")}
              value={form.dureeEstimee}
              onChange={(e) => setForm((f) => ({ ...f, dureeEstimee: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Description")} <span className="text-destructive">*</span>
            </Label>
                        <Textarea
              rows={3}
              placeholder={t("Décrivez cette formation en quelques phrases...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Objectifs")} {" "}
              <span className="text-muted-foreground text-xs">{t("(un par ligne)")}</span>
            </Label>
            <Textarea
              rows={3}
              placeholder={t(
                "Comprendre les bases du freelance\nRédiger ses premiers devis\nTrouver ses premiers clients",
              )}
              value={form.objectifs}
              onChange={(e) => setForm((f) => ({ ...f, objectifs: e.target.value }))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setCurrentOpen(false)} disabled={submitting}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {isEdit ? t("Enregistrer") : t("Créer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Nouveau module
// ─────────────────────────────────────────────

interface CreateModuleDialogProps {
  formationId: string;
  formationTitre: string;
  onCreated: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function CreateModuleDialog({
  formationId,
  formationTitre,
  onCreated,
  open,
  onOpenChange,
}: CreateModuleDialogProps) {
  const { t } = useI18n();
  const [internalOpen, setInternalOpen] = useState(false);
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
    setForm({
      titre: "",
      titreMg: "",
      description: "",
      descriptionMg: "",
      ordre: "",
      duree: "",
      estGratuit: false,
      validationHumaine: false,
    });
  };

  const isControlled = open !== undefined && onOpenChange !== undefined;
  const currentOpen = isControlled ? open : internalOpen;
  const setCurrentOpen = (o: boolean) => {
    if (isControlled) onOpenChange(o);
    else setInternalOpen(o);
  };

  const handleSubmit = async () => {
    if (form.titre.trim().length < 3) {
      toast.error(t("Le titre doit contenir au moins 3 caractères"));
      return;
    }
    if (!form.ordre || Number(form.ordre) <= 0) {
      toast.error(t("L'ordre doit être un nombre supérieur à 0"));
      return;
    }
    if (!form.duree || Number(form.duree) <= 0) {
      toast.error(t("La durée doit être un nombre supérieur à 0"));
      return;
    }
    if (Number(form.duree) > 600) {
      toast.error(t("La durée ne peut pas dépasser 600 minutes (10h)"));
      return;
    }
    if (!image) {
      toast.error(t("Une image de couverture est requise"));
      return;
    }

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
      setCurrentOpen(false);
      reset();
      onCreated();
    } catch (err: unknown) {
      if (err instanceof CloudinaryError) {
        toast.error(t("Échec de l'upload de l'image : ") + err.message);
      } else if (err instanceof ModuleError) {
        toast.error(err.message);
      } else {
        toast.error(t("Erreur lors de la création du module"));
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <Dialog open={currentOpen} onOpenChange={setCurrentOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button size="sm" variant="outline" title={t("Ajouter un module")}>
            <Layers className="mr-1.5 h-4 w-4" /> {t("Module")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Nouveau module")}</DialogTitle>
          <DialogDescription>
            Dans la formation :{" "}
            <span className="font-medium text-foreground">{t(formationTitre)}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>
              {t("Titre")} <span className="text-destructive">*</span>
            </Label>
            <Input
              placeholder={t("Ex. : Les bases du freelancing")}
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
              <Label>
                {t("Durée (min)")} <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min={1}
                max={600}
                placeholder="60"
                value={form.duree}
                onChange={(e) => setForm((f) => ({ ...f, duree: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Description")}</Label>
            <Textarea
              rows={3}
              placeholder={t("Description du module...")}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>
              {t("Image de couverture")} <span className="text-destructive">*</span>
            </Label>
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
                  <p className="text-xs text-muted-foreground">
                    {(image.size / 1024 / 1024).toFixed(2)} Mo
                  </p>
                  <p className="text-xs text-muted-foreground">{t("(cliquer pour changer)")}</p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("Cliquer pour choisir une image")}
                </p>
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

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`module-estGratuit-${formationId}`}
              checked={form.estGratuit}
              onChange={(e) => setForm((f) => ({ ...f, estGratuit: e.target.checked }))}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <Label
              htmlFor={`module-estGratuit-${formationId}`}
              className="cursor-pointer font-normal"
            >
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
            <Label
              htmlFor={`module-validationHumaine-${formationId}`}
              className="cursor-pointer font-normal"
            >
              {t("Validation par un mentor requise (après réussite du quiz)")}
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setCurrentOpen(false)} disabled={submitting}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {uploadProgress !== null && uploadProgress < 100
              ? `Upload... ${uploadProgress}%`
              : t("Créer le module")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Soumettre à validation
// ─────────────────────────────────────────────

function SubmitFormationButton({
  formation,
  onDone,
  open,
  onOpenChange,
}: {
  formation: Formation;
  onDone: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [internalOpen, setInternalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isControlled = open !== undefined && onOpenChange !== undefined;
  const currentOpen = isControlled ? open : internalOpen;
  const setCurrentOpen = (o: boolean) => {
    if (isControlled) onOpenChange(o);
    else setInternalOpen(o);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await submitFormation(formation.id);
      toast.success(t("Formation soumise à la validation"));
      setCurrentOpen(false);
      onDone();
    } catch (err: unknown) {
      const message =
        err instanceof FormationError ? err.message : t("Erreur lors de la soumission");
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={currentOpen} onOpenChange={setCurrentOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button size="sm" title={t("Soumettre à la validation")}>
            <Send className="mr-1.5 h-4 w-4" /> {t("Soumettre")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Soumettre à la validation")}</DialogTitle>
          <DialogDescription>
            La formation « {t(formation.titre)} » sera transmise pour validation. Elle ne pourra plus
            être modifiée tant qu'elle est en révision.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setCurrentOpen(false)} disabled={submitting}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {t("Confirmer la soumission")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// MENU « … » DES ACTIONS D'UNE FORMATION
// ─────────────────────────────────────────────

function FormationRowActions({
  formation,
  onChanged,
}: {
  formation: Formation;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const [editOpen, setEditOpen] = useState(false);
  const [contentOpen, setContentOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [moduleOpen, setModuleOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="text-xs text-muted-foreground font-normal truncate">
            {t(formation.titre)}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            {t("Modifier")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" asChild>
            <Link to="/app/formations/$id" params={{ id: formation.id }}>
              <ExternalLink className="h-4 w-4" />
              {t("Consulter")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onClick={() => setContentOpen(true)}>
            <Layers className="h-4 w-4" />
            {t("Contenu")}
          </DropdownMenuItem>
          {(formation.statut as string) === "BROUILLON" ||
          (formation.statut as string) === "RECTIFIE" ? (
            <DropdownMenuItem className="gap-2" onClick={() => setSubmitOpen(true)}>
              <Send className="h-4 w-4" />
              {t("Soumettre à validation")}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem className="gap-2" onClick={() => setModuleOpen(true)}>
            <Layers className="h-4 w-4" />
            {t("Ajouter un module")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <FormationDialog
        initial={formation}
        open={editOpen}
        onOpenChange={setEditOpen}
        onDone={onChanged}
      />
      <FormationContentDialog
        formationId={formation.id}
        formationTitre={t(formation.titre)}
        open={contentOpen}
        onOpenChange={setContentOpen}
        onChanged={onChanged}
      />
      {(formation.statut as string) === "BROUILLON" ||
      (formation.statut as string) === "RECTIFIE" ? (
        <SubmitFormationButton
          formation={formation}
          open={submitOpen}
          onOpenChange={setSubmitOpen}
          onDone={onChanged}
        />
      ) : null}
      <CreateModuleDialog
        formationId={formation.id}
        formationTitre={t(formation.titre)}
        open={moduleOpen}
        onOpenChange={setModuleOpen}
        onCreated={onChanged}
      />
    </>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────

export function FormationsPage() {
  const [data, setData] = useState<Formation[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  const fetchFormations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listMyFormations({ page: 1, limit: 50 });
      setData(result.data);
    } catch (err) {
      const message = err instanceof FormationError ? err.message : t("Erreur lors du chargement");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFormations();
  }, [fetchFormations]);

  const formations = data ?? [];

  return (
    <>
      <PageHeader
        titre={t("Mes formations")}
        description={
          data
            ? `${data.length} formation${data.length > 1 ? "s" : ""} créée${data.length > 1 ? "s" : ""}`
            : t("Créez et gérez vos cours.")
        }
        action={<FormationDialog onDone={fetchFormations} />}
      />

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
              <p className="text-sm">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchFormations}>
                {t("Réessayer")}
              </Button>
            </div>
          ) : formations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2 text-muted-foreground">
              <p className="text-sm font-medium">{t("Aucune formation")}</p>
              <p className="text-xs">
                {t("Cliquez sur « Nouvelle formation » pour créer votre premier cours.")}
              </p>
            </div>
          ) : (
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
                  <TableHead className="text-right">{t("Actions")}</TableHead>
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
                      <StatutBadge statut={f.statut as FormationStatut} />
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
                    <TableCell className="text-right">
                      <FormationRowActions formation={f} onChanged={fetchFormations} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
