import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { translate, useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  listModules,
  listCoursByModule,
  getCoursDetail,
  listFormationsSummary,
  type FormationSummary,
  type Module,
  type CoursDetail,
  type Support,
} from "@/api/cours";
import {
  checkEnrollment,
  createEnrollment,
  payerEnrollment,
  EnrollmentsApiError,
  type CheckEnrollmentResult,
} from "@/api/enrollments";
import { formatFCFA } from "@/lib/format";
import { toast } from "sonner";
import { OfflineDownloadButton } from "@/components/offline-download-button";
import {
  ArrowLeft,
  FileText,
  FileAudio,
  FileVideo,
  Presentation,
  PlayCircle,
  Clock,
  Eye,
  Lock,
  Gift,
  Loader2,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  UserPlus,
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/app/formations/$id")({
  head: () => ({ meta: [{ title: `${translate("Formation")} — Teach` }] }),
  loader: ({ params }) => {
    return { id: params.id };
  },
  component: FormationDetail,
  notFoundComponent: () => <NotFoundMessage />,
});

function NotFoundMessage() {
  const { t } = useI18n();
  return <p>{t("Formation introuvable.")}</p>;
}

// ─────────────────────────────────────────────
// CONFIG UI (même logique que côté admin)
// ─────────────────────────────────────────────

function useSupportTypeConfig(): Record<
  string,
  { label: string; icon: React.ReactNode; color: string }
> {
  const { t } = useI18n();
  return {
    VIDEO: { label: t("Vidéo"), icon: <FileVideo className="h-4 w-4" />, color: "text-blue-600" },
    PDF: { label: t("PDF"), icon: <FileText className="h-4 w-4" />, color: "text-red-600" },
    AUDIO: { label: t("Audio"), icon: <FileAudio className="h-4 w-4" />, color: "text-purple-600" },
    SLIDES: {
      label: t("Slides"),
      icon: <Presentation className="h-4 w-4" />,
      color: "text-orange-600",
    },
    TEXTE: { label: t("Texte"), icon: <FileText className="h-4 w-4" />, color: "text-slate-600" },
    EXERCICE_PRATIQUE: {
      label: t("Exercice"),
      icon: <FileText className="h-4 w-4" />,
      color: "text-emerald-600",
    },
  };
}

function useAccessLevelConfig(): Record<
  string,
  { label: string; icon: React.ReactNode; color: string }
> {
  const { t } = useI18n();
  return {
    FREE: {
      label: t("Gratuit"),
      icon: <Gift className="h-3 w-3" />,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    PREMIUM: {
      label: t("Premium"),
      icon: <Lock className="h-3 w-3" />,
      color: "bg-amber-50 text-amber-700 border-amber-200",
    },
    VIP: {
      label: t("VIP"),
      icon: <Lock className="h-3 w-3" />,
      color: "bg-purple-50 text-purple-700 border-purple-200",
    },
  };
}

function formatSecondes(s: number | null) {
  if (!s) return null;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function formatDuree(minutes: number) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${m > 0 ? m : ""}` : `${m}min`;
}

// ─────────────────────────────────────────────
// DIALOG : Aperçu vidéo
// ─────────────────────────────────────────────

function VideoPreviewDialog({
  open,
  onOpenChange,
  support,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  support: Support;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t(support.titre)}</DialogTitle>
          {support.description && <DialogDescription>{t(support.description)}</DialogDescription>}
        </DialogHeader>
        <video src={support.urlFichier} controls autoPlay className="w-full rounded-md bg-black" />
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// DIALOG : Paiement d'inscription (US-014)
// ─────────────────────────────────────────────

function PaymentDialog({
  open,
  onOpenChange,
  enrollmentId,
  amount,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enrollmentId: string;
  amount?: number | null;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [method, setMethod] = useState("MOBILE_MONEY");
  const [transactionId, setTransactionId] = useState("");
  const [paying, setPaying] = useState(false);

  const METHODES_PAIEMENT = [
    {
      value: "MOBILE_MONEY",
      label: t("Mobile Money (MVola, Orange Money)"),
      icon: <Smartphone className="h-4 w-4" />,
    },
    { value: "CARD", label: t("Carte bancaire"), icon: <CreditCard className="h-4 w-4" /> },
    { value: "BANK_TRANSFER", label: t("Virement bancaire"), icon: <Landmark className="h-4 w-4" /> },
    { value: "MANUAL", label: t("Manuel / Espèces"), icon: <Wallet className="h-4 w-4" /> },
  ];

  const handlePay = async () => {
    setPaying(true);
    try {
      await payerEnrollment(enrollmentId, {
        paymentMethod: method,
        transactionId: transactionId.trim() || undefined,
      });
      toast.success(t("Paiement effectué. Tu as maintenant accès à la formation."));
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(
        err instanceof EnrollmentsApiError ? err.message : t("Erreur lors du paiement."),
      );
    } finally {
      setPaying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Payer ton inscription")}</DialogTitle>
          <DialogDescription>
            {amount ? (
              <>
                {t("Montant à régler :")} <span className="font-medium text-foreground">{formatFCFA(amount)}</span>.
              </>
            ) : (
              t("Finalise le règlement pour débloquer l'accès à la formation.")
            )}{" "}
            {t("Paiement simulé (démo) — aucun montant ne sera réellement débité.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t("Méthode de paiement")}</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("Choisir une méthode")} />
              </SelectTrigger>
              <SelectContent>
                {METHODES_PAIEMENT.map((m) => (
                  <SelectItem key={m.value} value={m.value} className="gap-2">
                    <span className="flex items-center gap-2">
                      {m.icon}
                      {m.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t("Référence de transaction (optionnel)")}</Label>
            <Input
              placeholder={t("Ex : MV-8A2F91...")}
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={paying}>
            {t("Annuler")}
          </Button>
          <Button onClick={handlePay} disabled={paying}>
            {paying ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="mr-1 h-4 w-4" />
            )}
            {t("Payer")} {amount ? formatFCFA(amount) : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT : Carte support (lecture apprenant)
// ─────────────────────────────────────────────

function SupportRow({
  support,
  locked,
  coursId,
  coursTitre,
  moduleTitre,
  formationTitre,
}: {
  support: Support;
  locked: boolean;
  coursId?: string | null;
  coursTitre?: string | null;
  moduleTitre?: string | null;
  formationTitre?: string | null;
}) {
  const { t } = useI18n();
  const TYPE_SUPPORT_CONFIG = useSupportTypeConfig();
  const ACCESS_LEVEL_CONFIG = useAccessLevelConfig();
  const [previewOpen, setPreviewOpen] = useState(false);

  const cfg = TYPE_SUPPORT_CONFIG[support.type?.toUpperCase()] ?? {
    label: support.type,
    icon: <FileText className="h-4 w-4" />,
    color: "text-slate-600",
  };
  const accessCfg = ACCESS_LEVEL_CONFIG[support.accessLevel] ?? {
    label: support.accessLevel,
    icon: null,
    color: "",
  };

  const isVideo = support.type?.toUpperCase() === "VIDEO";
  const canPlay = isVideo && !locked;

  return (
    <>
      <div className="flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2">
        <span className={`shrink-0 ${cfg.color}`}>{cfg.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{t(support.titre)}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground">{cfg.label}</span>
            {support.dureeSecondes && (
              <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                <Clock className="h-2.5 w-2.5" />
                {formatSecondes(support.dureeSecondes)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {locked ? (
            <span title={t("Verrouillé")} className="text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
            </span>
          ) : canPlay ? (
            <button
              type="button"
              title={t("Lire la vidéo")}
              onClick={() => setPreviewOpen(true)}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          ) : !isVideo ? (
            <a
              href={support.urlFichier}
              target="_blank"
              rel="noopener noreferrer"
              title={t("Ouvrir le fichier")}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
            </a>
          ) : null}
          <Badge variant="outline" className={`text-xs gap-1 ${accessCfg.color}`}>
            {accessCfg.icon}
            {accessCfg.label}
          </Badge>
          <OfflineDownloadButton
            support={support}
            coursId={coursId}
            coursTitre={coursTitre}
            moduleTitre={moduleTitre}
            formationTitre={formationTitre}
            showLabel={false}
            size="icon"
            variant="ghost"
          />
        </div>
      </div>

      {canPlay && (
        <VideoPreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} support={support} />
      )}
    </>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT : Ligne cours + ses supports
// ─────────────────────────────────────────────

function CoursRow({
  cours,
  moduleTitre,
  formationTitre,
}: {
  cours: CoursDetail;
  moduleTitre?: string | null;
  formationTitre?: string | null;
}) {
  const { t } = useI18n();
  const locked = !cours.estDebloque && !cours.estGratuit;

  return (
    <div className="p-3">
      <div className="flex items-center gap-2 mb-2">
        {locked ? (
          <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <PlayCircle className="h-4 w-4 text-primary shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{t(cours.titre)}</p>
          {cours.resume && <p className="text-xs text-muted-foreground truncate">{t(cours.resume)}</p>}
        </div>
        <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
          <Clock className="h-3 w-3" />
          {formatDuree(cours.dureeMinutes)}
        </span>
        {cours.estGratuit && (
          <Badge
            variant="outline"
            className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 shrink-0"
          >
            <Gift className="h-2.5 w-2.5" /> {t("Gratuit")}
          </Badge>
        )}
      </div>

      {cours.supports && cours.supports.length > 0 ? (
        <div className="space-y-1.5 pl-6">
          {[...cours.supports]
            .sort((a, b) => a.ordre - b.ordre)
            .map((s) => (
              <SupportRow
                key={s.id}
                support={s}
                locked={locked}
                coursId={cours.id}
                coursTitre={cours.titre}
                moduleTitre={moduleTitre}
                formationTitre={formationTitre}
              />
            ))}
        </div>
      ) : (
        <p className="pl-6 text-xs text-muted-foreground">{t("Aucun support attaché.")}</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE PRINCIPALE
// ─────────────────────────────────────────────

function FormationDetail() {
  const { t } = useI18n();
  const { id } = Route.useLoaderData() as { id: string };

  const isModuleChild = Boolean(
    useMatch({
      from: "/app/formations/$id/modules/$moduleId",
      shouldThrow: false,
    }),
  );

  const [formation, setFormation] = useState<FormationSummary | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [coursByModule, setCoursByModule] = useState<Record<string, CoursDetail[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [enrollment, setEnrollment] = useState<CheckEnrollmentResult | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  useEffect(() => {
    if (isModuleChild) return;
    checkEnrollment(id)
      .then(setEnrollment)
      .catch(() => setEnrollment(null));
  }, [id, isModuleChild]);

  async function handleEnroll() {
    setEnrolling(true);
    try {
      await createEnrollment(id);
      const fresh = await checkEnrollment(id);
      setEnrollment(fresh);
      if (fresh?.isEnrolled && fresh.paymentStatus === "PENDING") {
        toast.success(t("Inscription enregistrée. Il reste le paiement à régler."));
        setPayOpen(true);
      } else {
        toast.success(t("Inscription réussie ! Tu as accès à la formation."));
      }
    } catch (err: any) {
      toast.error(
        err instanceof EnrollmentsApiError ? err.message : t("Erreur lors de l'inscription."),
      );
    } finally {
      setEnrolling(false);
    }
  }

  const handlePaymentSuccess = () => {
    checkEnrollment(id)
      .then(setEnrollment)
      .catch(() => undefined);
  };

  useEffect(() => {
    if (isModuleChild) return;
    let mounted = true;

    async function fetchAll() {
      setLoading(true);
      setError(null);
      try {
        const summaries = await listFormationsSummary();
        const found = summaries.find((s) => s.id === id) ?? null;
        if (!mounted) return;
        setFormation(found);

        const mods = await listModules(id);
        if (!mounted) return;
        setModules(mods);

        const entries = await Promise.all(
          mods.map(async (m) => {
            try {
              const cours = await listCoursByModule(m.id);
              const details = await Promise.all(
                [...cours]
                  .sort((a, b) => a.ordre - b.ordre)
                  .map((c) => getCoursDetail(c.id).catch(() => null)),
              );
              return [m.id, details.filter((d): d is CoursDetail => d !== null)] as const;
            } catch {
              return [m.id, []] as const;
            }
          }),
        );

        if (!mounted) return;
        setCoursByModule(Object.fromEntries(entries));
      } catch (err: unknown) {
        if (mounted)
          setError(err instanceof Error ? err.message : t("Erreur lors du chargement des modules."));
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchAll();
    return () => {
      mounted = false;
    };
  }, [id, isModuleChild]);

  if (isModuleChild) {
    return <Outlet />;
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/app/formations">
          <ArrowLeft className="mr-1 h-4 w-4" /> {t("Retour aux formations")}
        </Link>
      </Button>

      <PageHeader
        titre={formation?.titre ?? t("Formation")}
        description={formation ? `${formation.volet ?? ""} • ${formation.niveau ?? ""}` : undefined}
      />

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement...")}
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && formation?.statut === "PUBLIE" && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="min-w-0">
              <div className="font-medium">
                {enrollment?.isEnrolled && enrollment.paymentStatus === "PENDING" ? (
                  <span className="flex items-center gap-2 text-amber-600">
                    <CreditCard className="h-5 w-5" /> {t("Paiement en attente")}
                  </span>
                ) : enrollment?.isEnrolled ? (
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" /> {t("Tu es inscrit à cette formation")}
                  </span>
                ) : (
                  t("Rejoins cette formation pour accéder à tous les modules.")
                )}
              </div>
              <div className="mt-0.5 text-sm text-muted-foreground">
                {enrollment?.isEnrolled && enrollment.paymentStatus === "PENDING"
                  ? t("Ton inscription est en attente de paiement. Une fois réglée, l'accès aux modules sera débloqué.")
                  : enrollment?.isEnrolled
                    ? t("Tu peux maintenant lire les modules et suivre ta progression.")
                    : t("L'inscription est gratuite et donne un accès immédiat.")}
              </div>
            </div>
            {enrollment?.isEnrolled && enrollment.paymentStatus === "PENDING" ? (
              <Button onClick={() => setPayOpen(true)}>
                <CreditCard className="mr-1 h-4 w-4" />
                {t("Payer maintenant")}
              </Button>
            ) : !enrollment?.isEnrolled ? (
              <Button onClick={handleEnroll} disabled={enrolling}>
                {enrolling ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="mr-1 h-4 w-4" />
                )}
                {t("S'inscrire")}
              </Button>
            ) : null}
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <Card>
          <CardContent className="p-2">
            <Accordion type="multiple" defaultValue={modules[0] ? [modules[0].id] : []}>
              {modules.map((module, i) => {
                const cours = coursByModule[module.id] ?? [];
                return (
                  <AccordionItem key={module.id} value={module.id}>
                    <AccordionTrigger className="px-3">
                      <div className="flex flex-1 items-center justify-between gap-3 pr-3">
                        <span className="font-medium">
                          {t("Module")} {i + 1} — {t(module.titre)}
                        </span>
                        <span className="text-xs text-muted-foreground">{cours.length} {t("cours")}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-3">
                      <div className="mb-3 flex justify-end">
                        <Button asChild size="sm" variant="outline">
                          <Link
                            to="/app/formations/$id/modules/$moduleId"
                            params={{ id, moduleId: module.id }}
                          >
                            <BookOpen className="mr-1 h-4 w-4" /> {t("Lire ce module")}
                          </Link>
                        </Button>
                      </div>
                      {cours.length === 0 ? (
                        <p className="py-3 text-sm text-muted-foreground">
                          {t("Aucun cours dans ce module.")}
                        </p>
                      ) : (
                        <div className="divide-y rounded-md border">
                          {cours.map((c) => (
                            <CoursRow
                              key={c.id}
                              cours={c}
                              moduleTitre={module.titre}
                              formationTitre={formation?.titre}
                            />
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </CardContent>
        </Card>
      )}

      {enrollment?.isEnrolled && enrollment.enrollmentId && (
        <PaymentDialog
          open={payOpen}
          onOpenChange={setPayOpen}
          enrollmentId={enrollment.enrollmentId}
          amount={enrollment.amountPaid}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </>
  );
}
