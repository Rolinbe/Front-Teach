import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { translate, useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { CreateQuizDialog } from "@/components/quiz-create-dialog";
import { toast } from "sonner";
import {
  listQuizByModule,
  quizHistory,
  passQuiz,
  QuizApiError,
  type Quiz,
  type QuizAttemptResult,
  type QuizAttemptSummary,
} from "@/api/quiz";
import { useRole } from "@/lib/role-context";
import {
  ArrowLeft,
  HelpCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  History,
  Clock,
  Target,
} from "lucide-react";

export const Route = createFileRoute("/app/formations/$id/modules/$moduleId/quiz")({
  head: () => ({ meta: [{ title: `${translate("Quiz")} — Teach` }] }),
  loader: ({ params }) => {
    return { id: params.id, moduleId: params.moduleId };
  },
  component: QuizPage,
  notFoundComponent: () => <NotFoundMessage />,
});

function NotFoundMessage() {
  const { t } = useI18n();
  return <p>{t("Quiz introuvable.")}</p>;
}

// ─────────────────────────────────────────────
// AFFICHAGE DES RÉPONSES PENDANT LE QUIZ
// ─────────────────────────────────────────────

function AnswerInput({
  question,
  value,
  onChange,
}: {
  question: Quiz["questions"][number];
  value: string;
  onChange: (v: string) => void;
}) {
  const { t } = useI18n();
  if (question.type === "TEXTE_LIBRE") {
    return (
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("Saisis ta réponse…")}
        rows={3}
      />
    );
  }

  return (
    <RadioGroup value={value} onValueChange={onChange} className="gap-2">
      {(question.options ?? []).map((option) => (
        <Label
          key={option}
          className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm font-normal transition-colors ${
            value === option ? "border-primary bg-primary/5" : "hover:bg-muted"
          }`}
        >
          <RadioGroupItem value={option} />
          {option}
        </Label>
      ))}
    </RadioGroup>
  );
}

// ─────────────────────────────────────────────
// DÉROULEMENT D'UN QUIZ (apprenant)
// ─────────────────────────────────────────────

function QuizRunner({
  quiz,
  onFinish,
}: {
  quiz: Quiz;
  onFinish: (result: QuizAttemptResult) => void;
}) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const startedAt = useRef(Date.now());

  const answeredCount = useMemo(
    () => quiz.questions.filter((q) => (answers[q.id] ?? "").trim().length > 0).length,
    [answers, quiz.questions],
  );
  const allAnswered = answeredCount === quiz.questions.length;

  async function handleSubmit() {
    if (!allAnswered) return;
    setSubmitting(true);
    try {
      const dureeSecondes = Math.round((Date.now() - startedAt.current) / 1000);
      const result = await passQuiz(quiz.id, answers, dureeSecondes);
      onFinish(result);
    } catch (err: any) {
      toast.error(
        err instanceof QuizApiError ? err.message : t("Erreur lors de la soumission du quiz."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t(quiz.titre)}</h2>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <HelpCircle className="h-3.5 w-3.5" /> {answeredCount}/{quiz.questions.length}{" "}
              {t("répondues")}
            </span>
            {quiz.dureeMinute > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {quiz.dureeMinute} min max
              </span>
            )}
          </div>
        </div>

        {quiz.questions.map((q, index) => (
          <div key={q.id} className="space-y-2 rounded-lg border p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium">
                <span className="mr-1 text-muted-foreground">{index + 1}.</span>
                {t(q.question)}
              </p>
              <Badge variant="outline" className="shrink-0">
                {q.points} pt{q.points > 1 ? "s" : ""}
              </Badge>
            </div>
            <AnswerInput
              question={q}
              value={answers[q.id] ?? ""}
              onChange={(v) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}
            />
          </div>
        ))}

        <div className="flex justify-end">
          <Button onClick={handleSubmit} disabled={!allAnswered || submitting}>
            {submitting && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            {t("Soumettre mes réponses")}
          </Button>
        </div>
        {!allAnswered && (
          <p className="text-right text-xs text-muted-foreground">
            {t("Réponds à toutes les questions pour pouvoir soumettre.")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────
// RÉSULTAT AVEC CORRECTION
// ─────────────────────────────────────────────

function QuizResult({
  quiz,
  result,
  onRetry,
  onBack,
}: {
  quiz: Quiz;
  result: QuizAttemptResult;
  onRetry: () => void;
  onBack: () => void;
}) {
  const { t } = useI18n();
  return (
    <Card>
      <CardContent className="space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
          <h2 className="text-lg font-semibold">{t(quiz.titre)}</h2>
            <p className="text-sm text-muted-foreground">
              {t("Tentative n°")} {result.nbTentative} · {t("Seuil de réussite :")} {result.seuilReussite}%
            </p>
          </div>
          <Badge className={result.reussi ? "gap-1" : "gap-1 bg-destructive"}>
            {result.reussi ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            {result.reussi ? t("Réussi") : t("Échoué")}
          </Badge>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{t("Score")}</span>
            <span className="font-medium">
              {result.score} / {result.maxScore} ({result.pourcentage}%)
            </span>
          </div>
          <Progress
            value={result.pourcentage}
            className={result.reussi ? "" : "bg-destructive/20"}
          />
        </div>

        {result.moduleEtat === "TERMINE" && (
          <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> {t("Module terminé ! Tu peux passer au module suivant.")}
          </div>
        )}

        {result.moduleEtat === "EN_ATTENTE_VALIDATION" && (
          <div className="flex items-center gap-2 rounded-md border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-700">
            <Clock className="h-4 w-4" /> {t("Module validé par le quiz — en attente de validation par ton mentor.")}
          </div>
        )}

        {result.moduleEtat === "BLOQUE" && !result.reussi && (
          <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-700">
            <AlertCircle className="h-4 w-4" /> {t("Module bloqué — atteins le seuil de")}{" "}
            {result.seuilReussite}% {t("pour le valider.")}
          </div>
        )}

        <div className="space-y-3 border-t pt-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {t("Correction")}
          </p>
          {result.correction.map((c, index) => {
            const question = quiz.questions.find((q) => q.id === c.questionId);
            return (
              <div key={c.questionId} className="flex items-start gap-3 rounded-lg border p-3">
                {c.correct ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    <span className="mr-1 text-muted-foreground">{index + 1}.</span>
                    {t(c.question)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("Ta réponse :")}{" "}
                    <span className={c.correct ? "text-emerald-600" : "text-destructive"}>
                      {c.reponseUtilisateur || "—"}
                    </span>
                  </p>
                  {!c.correct && question && question.options?.length > 0 && (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {t("Suggestions :")} {question.options.join(" · ")}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onBack}>
            {t("Retour aux quiz")}
          </Button>
          <Button onClick={onRetry}>
            {!result.reussi && result.moduleEtat === "BLOQUE"
              ? t("Reprendre le quiz")
              : t("Recommencer")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────
// HISTORIQUE D'UN QUIZ
// ─────────────────────────────────────────────

function QuizHistory({ attempts }: { attempts: QuizAttemptSummary[] }) {
  const { t } = useI18n();
  if (!attempts || attempts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{t("Aucune tentative pour l'instant. Lance-toi !")}</p>
    );
  }

  return (
    <ul className="divide-y">
      {attempts.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span className="flex items-center gap-2">
            <History className="h-3.5 w-3.5 text-muted-foreground" />
            {t("Tentative n°")} {a.nbTentative}
            <span className="text-xs text-muted-foreground">
              · {new Date(a.date).toLocaleDateString("fr-FR")}
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="font-medium">{a.pourcentage}%</span>
            <Badge variant={a.reussi ? "secondary" : "outline"} className="h-5">
              {a.reussi ? t("Réussi") : t("Échoué")}
            </Badge>
          </span>
        </li>
      ))}
    </ul>
  );
}

// ─────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────

function QuizPage() {
  const { t } = useI18n();
  const { id, moduleId } = Route.useLoaderData() as { id: string; moduleId: string };
  const { role } = useRole();
  const canCreate = role === "mentor" || role === "admin";

  const [quizzes, setQuizzes] = useState<Quiz[] | null>(null);
  const [history, setHistory] = useState<Record<string, QuizAttemptSummary[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [result, setResult] = useState<QuizAttemptResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listQuizByModule(moduleId);
      setQuizzes(list);
      const histories: Record<string, QuizAttemptSummary[]> = {};
      await Promise.all(
        list.map(async (q) => {
          try {
            histories[q.id] = await quizHistory(q.id);
          } catch {
            histories[q.id] = [];
          }
        }),
      );
      setHistory(histories);
    } catch (err: any) {
      setError(err instanceof QuizApiError ? err.message : t("Impossible de charger les quiz."));
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    load();
  }, [load]);

  function startQuiz(q: Quiz) {
    setActiveQuiz(q);
    setResult(null);
  }

  function bestScore(q: Quiz): QuizAttemptSummary | null {
    const attempts = history[q.id] ?? [];
    if (attempts.length === 0) return null;
    return attempts.reduce((best, a) => (a.pourcentage > best.pourcentage ? a : best));
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/app/formations/$id/modules/$moduleId" params={{ id, moduleId }}>
          <ArrowLeft className="mr-1 h-4 w-4" /> {t("Retour au module")}
        </Link>
      </Button>

      <PageHeader
        titre={t("Quiz du module")}
        description={t("Teste tes connaissances à la fin du module.")}
        action={
          canCreate && !activeQuiz ? (
            <CreateQuizDialog moduleId={moduleId} onCreated={load} />
          ) : undefined
        }
      />

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {t("Chargement des quiz…")}
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-destructive">
          <AlertCircle className="h-6 w-6" />
          <p className="text-sm">{error}</p>
          <Button size="sm" variant="outline" onClick={() => load()}>
            {t("Réessayer")}
          </Button>
        </div>
      )}

      {!loading && !error && activeQuiz && !result && (
        <QuizRunner key={activeQuiz.id} quiz={activeQuiz} onFinish={setResult} />
      )}

      {!loading && !error && activeQuiz && result && (
        <QuizResult
          quiz={activeQuiz}
          result={result}
          onRetry={() => startQuiz(activeQuiz)}
          onBack={() => {
            setActiveQuiz(null);
            setResult(null);
            load();
          }}
        />
      )}

      {!loading && !error && !activeQuiz && (
        <div className="space-y-4">
          {quizzes && quizzes.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
                <Target className="h-8 w-8" />
                {t("Aucun quiz pour ce module pour le moment.")}
              </CardContent>
            </Card>
          ) : (
            (quizzes ?? []).map((q) => {
              const best = bestScore(q);
              return (
                <Card key={q.id}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-semibold">{t(q.titre)}</h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {q.questions.length} {t("question(s)")}{q.questions.length > 1 ? "" : ""} ·{" "}
                          {q.dureeMinute} min · {t("Réussite")} ≥ {q.seuilReussite}%
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {q.type === "QCM"
                          ? t("QCM")
                          : q.type === "VRAI_FAUX"
                            ? t("Vrai / Faux")
                            : t("Texte libre")}
                      </Badge>
                    </div>

                    {best && (
                      <div className="flex items-center gap-3 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                        <Badge variant={best.reussi ? "secondary" : "outline"} className="shrink-0">
                          {t("Meilleur :")} {best.pourcentage}%
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {best.reussi ? t("Quiz réussi, bravo !") : t("Continue, tu peux faire mieux.")}
                        </span>
                      </div>
                    )}

                    <details className="rounded-md border px-3 py-2">
                      <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                        {t("Historique des tentatives")}
                      </summary>
                      <div className="pt-2">
                        <QuizHistory attempts={history[q.id] ?? []} />
                      </div>
                    </details>

                    <div className="flex justify-end">
                      <Button onClick={() => startQuiz(q)}>
                        {best ? t("Recommencer") : t("Commencer le quiz")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}
    </>
  );
}
