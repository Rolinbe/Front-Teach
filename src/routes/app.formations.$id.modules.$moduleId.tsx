import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { translate, useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  listModules,
  listCoursByModule,
  getCoursDetail,
  markCoursVu,
  saveSupportProgression,
  getModuleEtat,
  type Module,
  type ModuleEtatInfo,
  type CoursDetail,
  type Support,
} from "@/api/cours";
import { PdfPreview } from "@/components/pdf-preview";
import { CreateQuizDialog } from "@/components/quiz-create-dialog";
import { OfflineDownloadButton } from "@/components/offline-download-button";
import { getOfflineSupport } from "@/lib/offline";
import { useRole } from "@/lib/role-context";
import {
  FileText,
  PlayCircle,
  CheckCircle2,
  Check,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  Lock,
  FileAudio,
  Presentation,
  ExternalLink,
  FileDown,
  BookOpenCheck,
  HelpCircle,
  Hourglass,
  RotateCcw,
  WifiOff,
} from "lucide-react";

export const Route = createFileRoute("/app/formations/$id/modules/$moduleId")({
  head: () => ({ meta: [{ title: `${translate("Module")} — Teach` }] }),
  loader: ({ params }) => {
    return { id: params.id, moduleId: params.moduleId };
  },
  component: ModulePage,
  notFoundComponent: () => <NotFoundMessage />,
});

function NotFoundMessage() {
  const { t } = useI18n();
  return <p>{t("Module introuvable.")}</p>;
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function iconForSupportType(type: string | undefined) {
  switch ((type || "").toUpperCase()) {
    case "VIDEO":
      return <PlayCircle className="h-4 w-4 text-primary" />;
    case "AUDIO":
      return <FileAudio className="h-4 w-4 text-primary" />;
    case "SLIDES":
      return <Presentation className="h-4 w-4 text-primary" />;
    default:
      return <FileText className="h-4 w-4 text-primary" />;
  }
}

function primarySupport(supports: Support[] | undefined): Support | null {
  if (!supports || supports.length === 0) return null;
  const video = supports.find((s) => (s.type || "").toUpperCase() === "VIDEO");
  return video ?? [...supports].sort((a, b) => a.ordre - b.ordre)[0];
}

// ─────────────────────────────────────────────
// LECTURE INLINE D'UN SUPPORT
// ─────────────────────────────────────────────

// Seuil de complétion : on considère une vidéo/audio terminé(e) à partir de 95 %.
const COMPLETION_THRESHOLD = 0.95;
const POSITION_SAVE_INTERVAL = 10; // secondes

function MediaSupportPlayer({
  support,
  coursId,
  type,
  onCompleted,
}: {
  support: Support;
  coursId: string;
  type: "VIDEO" | "AUDIO";
  onCompleted: (coursId: string) => void;
}) {
  const { t } = useI18n();
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const doneRef = useRef(support.termine === true);
  const lastSavedRef = useRef(0);
  const [completed, setCompleted] = useState(support.termine === true);

  const persist = useCallback(
    (positionSecondes: number, termine: boolean) => {
      saveSupportProgression(coursId, support.id, { positionSecondes, termine }).catch(() => {
        // Non bloquant : la lecture reste possible même si la sauvegarde échoue.
      });
    },
    [coursId, support.id],
  );

  // Sauvegarde la position courante à la fermeture du support.
  useEffect(() => {
    const media = mediaRef.current;
    return () => {
      if (media && !doneRef.current && media.currentTime > 0) {
        persist(Math.round(media.currentTime), false);
      }
    };
  }, [persist]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setCompleted(true);
    const media = mediaRef.current;
    persist(Math.round(media?.duration ?? 0), true);
    onCompleted(coursId);
  }, [coursId, onCompleted, persist]);

  const handleLoadedMetadata = useCallback(() => {
    const media = mediaRef.current;
    if (!media || doneRef.current) return;
    const pos = support.positionSecondes ?? 0;
    const d = media.duration || 0;
    // Reprendre là où l'apprenant s'est arrêté (sauf si déjà terminé).
    if (pos > 0 && d > 0 && pos < d - 2) {
      media.currentTime = Math.min(pos, d - 1);
    }
  }, [support.positionSecondes]);

  const handleTimeUpdate = useCallback(() => {
    const media = mediaRef.current;
    if (!media || doneRef.current) return;
    const t = media.currentTime;
    const d = media.duration || 0;
    if (t > 0 && d > 0) {
      if (t - lastSavedRef.current >= POSITION_SAVE_INTERVAL) {
        lastSavedRef.current = t;
        persist(Math.round(t), false);
      }
      if (t >= d * COMPLETION_THRESHOLD) {
        finish();
      }
    }
  }, [finish, persist]);

  const handlePause = useCallback(() => {
    const media = mediaRef.current;
    if (!media || doneRef.current) return;
    persist(Math.round(media.currentTime || 0), false);
  }, [persist]);

  const handleEnded = useCallback(() => finish(), [finish]);

  const Tag = type === "VIDEO" ? "video" : "audio";

  return (
    <div>
      <Tag
        key={support.id}
        ref={(el) => {
          mediaRef.current = el;
        }}
        src={support.urlFichier}
        controls
        preload="metadata"
        className={type === "VIDEO" ? "aspect-video w-full rounded-lg bg-black" : "w-full"}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPause={handlePause}
        onEnded={handleEnded}
      />
      {completed && (
        <div className="mt-2 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" /> {t("Visionnage terminé — cours marqué comme lu.")}
        </div>
      )}
    </div>
  );
}

function SupportReader({
  support,
  coursId,
  onCompleted,
}: {
  support: Support;
  coursId: string;
  onCompleted: (coursId: string) => void;
}) {
  const { t } = useI18n();
  const type = (support.type || "").toUpperCase();
  const url = support.urlFichier;

  const [text, setText] = useState<string | null>(null);
  const [textError, setTextError] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setText(null);
    setTextError(false);
    setOffline(false);
    if (type !== "TEXTE" || !url) return;

    let cancelled = false;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((content) => {
        if (!cancelled) setText(content);
      })
      .catch(() => {
        if (cancelled) return;
        // Repli hors-ligne : lire le contenu téléchargé dans IndexedDB
        getOfflineSupport(support.id)
          .then((record) => {
            if (!record) throw new Error("non enregistré");
            return record.blob.text();
          })
          .then((content) => {
            if (!cancelled) {
              setText(content);
              setOffline(true);
            }
          })
          .catch(() => {
            if (!cancelled) setTextError(true);
          });
      });

    return () => {
      cancelled = true;
    };
  }, [url, type, support.id]);

  if (!url) {
    return (
      <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
        <div className="text-center">
          <FileText className="mx-auto h-10 w-10" />
          <p className="mt-2 text-sm">{t("Ce support est indisponible.")}</p>
        </div>
      </div>
    );
  }

  if (type === "VIDEO") {
    return (
      <MediaSupportPlayer
        support={support}
        coursId={coursId}
        type="VIDEO"
        onCompleted={onCompleted}
      />
    );
  }

  if (type === "AUDIO") {
    return (
      <MediaSupportPlayer
        support={support}
        coursId={coursId}
        type="AUDIO"
        onCompleted={onCompleted}
      />
    );
  }

  if (type === "PDF") {
    return (
      <PdfPreview
        key={support.id}
        supportId={support.id}
        url={support.urlFichier}
        titre={t(support.titre)}
      />
    );
  }

  if (type === "TEXTE") {
    if (textError) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-lg border bg-muted/30 py-8 text-center">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {t("Impossible d'afficher ce document en ligne.")}
          </p>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="outline" className="gap-1.5">
              <ExternalLink className="h-4 w-4" /> {t("Ouvrir le fichier")}
            </Button>
          </a>
        </div>
      );
    }

    if (text === null) {
      return (
        <div className="flex items-center justify-center gap-2 rounded-lg border bg-muted/30 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement du document...")}
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {offline && (
          <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-700">
            <WifiOff className="h-3.5 w-3.5" /> {t("Affiché depuis ta copie hors-ligne.")}
          </div>
        )}
        <pre className="max-h-[65vh] overflow-auto whitespace-pre-wrap rounded-lg border bg-muted/20 p-5 font-mono text-sm leading-relaxed">
          {text}
        </pre>
      </div>
    );
  }

  if (type === "IMAGE") {
    return <img src={url} alt={t(support.titre)} className="w-full rounded-lg border" />;
  }

  // SLIDES, PPT, PPTX, EXERCICE_PRATIQUE, autre → pas d'affichage inline possible
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border bg-muted/30 py-10 text-center">
      <FileText className="h-10 w-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">
        Ce type de document ({support.type}) ne peut pas être affiché dans le navigateur.
      </p>
      <a href={url} target="_blank" rel="noopener noreferrer">
        <Button size="sm" variant="outline" className="gap-1.5">
          <FileDown className="h-4 w-4" /> {t("Ouvrir / Télécharger")}
        </Button>
      </a>
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────

function ModulePage() {
  const { t } = useI18n();
  const { id, moduleId } = Route.useLoaderData() as { id: string; moduleId: string };
  const { role } = useRole();
  const canCreate = role === "mentor" || role === "admin";

  const isQuizChild = Boolean(
    useMatch({
      from: "/app/formations/$id/modules/$moduleId/quiz",
      shouldThrow: false,
    }),
  );

  const [module, setModule] = useState<Module | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [coursList, setCoursList] = useState<CoursDetail[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [moduleEtat, setModuleEtat] = useState<ModuleEtatInfo | null>(null);

  useEffect(() => {
    if (isQuizChild) return;
    let mounted = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const allModules = await listModules(id);
        const sorted = [...allModules].sort((a, b) => a.ordre - b.ordre);
        if (!mounted) return;
        setModules(sorted);

        const mod = sorted.find((m) => m.id === moduleId) ?? null;
        if (!mod) throw new Error(t("Module introuvable."));
        setModule(mod);

        const cours = await listCoursByModule(moduleId);
        const details = await Promise.all(
          [...cours]
            .sort((a, b) => a.ordre - b.ordre)
            .map((c) => getCoursDetail(c.id).catch(() => null)),
        );
        if (!mounted) return;

        const valid = details.filter((d): d is CoursDetail => d !== null);
        setCoursList(valid);
        setActiveId(valid[0]?.id ?? null);

        getModuleEtat(moduleId)
          .then((etat) => {
            if (mounted) setModuleEtat(etat);
          })
          .catch(() => {
            if (mounted) setModuleEtat(null);
          });
      } catch (err: unknown) {
        if (mounted)
          setError(err instanceof Error ? err.message : t("Erreur lors du chargement du module."));
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [id, moduleId, isQuizChild]);

  const active = coursList.find((c) => c.id === activeId) ?? null;
  const isLocked = active ? !active.estDebloque && !active.estGratuit : false;

  const moduleLu = coursList.length > 0 && coursList.every((c) => c.lu);

  const nextModule = useMemo(() => {
    const sorted = [...modules].sort((a, b) => a.ordre - b.ordre);
    const idx = sorted.findIndex((m) => m.id === moduleId);
    if (idx === -1 || idx >= sorted.length - 1) return null;
    return sorted[idx + 1];
  }, [modules, moduleId]);

  // ─── Marquage automatique : ouvrir un cours → le marquer comme "lu" ───
  // Les cours vidéo/audio ne sont marqués "lu" qu'après visionnage complet
  // (géré par MediaSupportPlayer / handleCoursCompleted).
  useEffect(() => {
    const target = coursList.find((c) => c.id === activeId);
    if (!target) return;
    const locked = !target.estDebloque && !target.estGratuit;
    if (locked || target.lu) return;

    const hasMedia = target.supports?.some((s) => {
      const t = (s.type || "").toUpperCase();
      return t === "VIDEO" || t === "AUDIO";
    });
    if (hasMedia) return;

    let cancelled = false;
    markCoursVu(target.id)
      .then(() => {
        if (!cancelled) {
          setCoursList((prev) => prev.map((c) => (c.id === target.id ? { ...c, lu: true } : c)));
        }
      })
      .catch(() => {
        // Non bloquant : la lecture reste possible même si le marquage échoue.
      });

    return () => {
      cancelled = true;
    };
  }, [activeId, coursList]);

  // ─── Visionnage complet d'une vidéo/audio → le cours est marqué "lu" ───
  const handleCoursCompleted = useCallback((coursId: string) => {
    setCoursList((prev) => prev.map((c) => (c.id === coursId ? { ...c, lu: true } : c)));
  }, []);

  if (isQuizChild) {
    return <Outlet />;
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/app/formations/$id" params={{ id }}>
          <ArrowLeft className="mr-1 h-4 w-4" /> {t("Retour à la formation")}
        </Link>
      </Button>

      <PageHeader
        titre={module?.titre ?? t("Module")}
        description={module?.description ?? undefined}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild>
              <Link to="/app/formations/$id/modules/$moduleId/quiz" params={{ id, moduleId }}>
                <HelpCircle className="mr-1 h-4 w-4" /> {t("Quiz du module")}
              </Link>
            </Button>
            {canCreate && <CreateQuizDialog moduleId={moduleId} onCreated={() => {}} />}
          </div>
        }
      />

      {moduleEtat?.etat === "TERMINE" && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {t("Module terminé")}
          {moduleEtat.validationHumaine && moduleEtat.validationMentor && (
            <span className="text-xs text-emerald-600">{t("— validé par ton mentor")}</span>
          )}
        </div>
      )}

      {moduleEtat?.etat === "EN_ATTENTE_VALIDATION" && (
        <div className="flex items-center gap-2 rounded-md border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-700">
          <Hourglass className="h-4 w-4" /> {t("Quiz réussi — module en attente de validation par ton mentor.")}
        </div>
      )}

      {moduleEtat?.etat === "BLOQUE" && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-700">
          <AlertCircle className="h-4 w-4" />
          <span>
            {t("Module bloqué — réussis le quiz du module pour le valider")}
            {moduleEtat.nbEchecs > 0 ? ` · ${moduleEtat.nbEchecs} ${t("échec(s)")}` : ""}.
          </span>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link to="/app/formations/$id/modules/$moduleId/quiz" params={{ id, moduleId }}>
              <RotateCcw className="h-3.5 w-3.5" /> {t("Reprendre le quiz")}
            </Link>
          </Button>
        </div>
      )}

      {moduleLu && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          <BookOpenCheck className="h-4 w-4" /> {t("Module lu — tous les cours de ce module ont été consultés.")}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement du module...")}
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardContent className="space-y-4 p-5">
                {!active ? (
                  <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
                    <p className="text-sm">{t("Aucun cours dans ce module.")}</p>
                  </div>
                ) : isLocked ? (
                  <div className="grid aspect-video place-items-center rounded-lg bg-muted text-muted-foreground">
                    <div className="text-center">
                      <Lock className="mx-auto h-10 w-10" />
                      <p className="mt-2 text-sm">{t("Ce cours nécessite un abonnement.")}</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {[...active.supports]
                      .sort((a, b) => a.ordre - b.ordre)
                      .map((support) => (
                        <div key={support.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="flex items-center gap-2 text-sm font-medium">
                              {iconForSupportType(support.type)}
                              {t(support.titre)}
                            </p>
                            <OfflineDownloadButton
                              support={support}
                              coursId={active.id}
                              coursTitre={active.titre}
                              moduleTitre={module?.titre}
                            />
                          </div>
                          <SupportReader
                            support={support}
                            coursId={active.id}
                            onCompleted={handleCoursCompleted}
                          />
                        </div>
                      ))}
                  </>
                )}

                {active && (
                  <div className="border-t pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-lg font-semibold">{t(active.titre)}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {t("Durée :")} {active.dureeMinutes} min
                        </p>
                        {active.description && (
                          <p className="mt-2 text-sm text-muted-foreground">{t(active.description)}</p>
                        )}
                      </div>
                      {active.lu && (
                        <Badge variant="secondary" className="shrink-0 gap-1">
                          <CheckCircle2 className="h-3 w-3" /> {t("Lu")}
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-2">
                <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("Cours du module")}
                </p>
                <ul className="divide-y">
                  {coursList.map((c) => {
                    const support = primarySupport(c.supports);
                    const locked = !c.estDebloque && !c.estGratuit;
                    return (
                      <li key={c.id}>
                        <button
                          onClick={() => setActiveId(c.id)}
                          className={`flex w-full items-center gap-2 px-3 py-3 text-left text-sm hover:bg-muted ${
                            c.id === activeId ? "bg-muted" : ""
                          }`}
                        >
                          {locked ? (
                            <Lock className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            iconForSupportType(support?.type)
                          )}
                          <span className="flex-1 truncate">{t(c.titre)}</span>
                          {c.lu ? (
                            <Badge variant="secondary" className="gap-1">
                              <Check className="h-3 w-3" /> {t("Lu")}
                            </Badge>
                          ) : (
                            <Badge variant="outline">{t("À lire")}</Badge>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="flex items-center justify-between gap-3 border-t pt-4">
            <Button asChild variant="ghost" size="sm">
              <Link to="/app/formations/$id" params={{ id }}>
                <ArrowLeft className="mr-1 h-4 w-4" /> {t("Sommaire de la formation")}
              </Link>
            </Button>

            <Button asChild variant="outline" size="sm">
              <Link to="/app/formations/$id/modules/$moduleId/quiz" params={{ id, moduleId }}>
                <HelpCircle className="mr-1 h-4 w-4" /> {t("Quiz du module")}
              </Link>
            </Button>

            {nextModule ? (
              <Button asChild>
                <Link
                  to="/app/formations/$id/modules/$moduleId"
                  params={{ id, moduleId: nextModule.id }}
                >
                  {t("Module suivant :")} {t(nextModule.titre)}
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link to="/app/formations/$id" params={{ id }}>
                  {t("Terminer la formation")}
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
