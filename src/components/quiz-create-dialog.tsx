// src/components/quiz-create-dialog.tsx

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { createQuiz, QuizApiError, type QuizType, type CreateQuizQuestionInput } from "@/api/quiz";
import { Loader2, Plus, Trash2 } from "lucide-react";

interface QuestionDraft {
  question: string;
  questionMg: string;
  type: QuizType;
  options: string;
  reponseCorrecte: string;
  points: number;
}

function emptyQuestion(): QuestionDraft {
  return { question: "", questionMg: "", type: "QCM", options: "", reponseCorrecte: "", points: 1 };
}

export function CreateQuizDialog({
  moduleId,
  onCreated,
}: {
  moduleId: string;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [titre, setTitre] = useState("");
  const [titreMg, setTitreMg] = useState("");
  const [dureeMinute, setDureeMinute] = useState(10);
  const [seuilReussite, setSeuilReussite] = useState(70);
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
  const [submitting, setSubmitting] = useState(false);

  function updateQuestion(index: number, patch: Partial<QuestionDraft>) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  async function handleCreate() {
    if (!titre.trim() || titre.trim().length < 3) {
      toast.error(t("Le titre du quiz doit contenir au moins 3 caractères."));
      return;
    }
    const clean = questions.filter((q) => q.question.trim().length >= 3);
    if (clean.length === 0) {
      toast.error(t("Le quiz doit contenir au moins une question valide (3 caractères min)."));
      return;
    }
    for (const q of clean) {
      if (!q.reponseCorrecte.trim()) {
        toast.error(t("Chaque question doit avoir une bonne réponse."));
        return;
      }
    }

    const payload = clean.map<CreateQuizQuestionInput>((q, index) => {
      const type = q.type;
      const options =
        type === "TEXTE_LIBRE"
          ? []
          : (q.options
              .split("\n")
              .map((o) => o.trim())
              .filter(Boolean) as string[]);
      return {
        question: q.question.trim(),
        questionMg: q.questionMg.trim() || undefined,
        type,
        options,
        reponseCorrecte: q.reponseCorrecte.trim(),
        points: q.points > 0 ? q.points : 1,
        ordre: index + 1,
      };
    });

    setSubmitting(true);
    try {
      await createQuiz({
        moduleId,
        titre: titre.trim(),
        titreMg: titreMg.trim() || undefined,
        type: clean[0].type,
        dureeMinute: dureeMinute > 0 ? dureeMinute : 10,
        seuilReussite,
        questions: payload,
      });
      toast.success(t("Quiz créé avec succès !"));
      setOpen(false);
      setTitre("");
      setTitreMg("");
      setQuestions([emptyQuestion()]);
      onCreated();
    } catch (err: any) {
      toast.error(err instanceof QuizApiError ? err.message : t("Erreur lors de la création."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)} className="gap-1.5">
        <Plus className="h-4 w-4" /> {t("Créer un quiz")}
      </Button>

      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Créer un quiz")}</DialogTitle>
          <DialogDescription>
            {t("Ajoute les questions, les options et la bonne réponse de chaque question.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quiz-titre">{t("Titre du quiz")}</Label>
            <Input
              id="quiz-titre"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder={t("Ex. : Évaluation module 1")}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="quiz-duree">{t("Durée (minutes)")}</Label>
              <Input
                id="quiz-duree"
                type="number"
                min={1}
                value={dureeMinute}
                onChange={(e) => setDureeMinute(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quiz-seuil">{t("Seuil de réussite (%)")}</Label>
              <Input
                id="quiz-seuil"
                type="number"
                min={0}
                max={100}
                value={seuilReussite}
                onChange={(e) => setSeuilReussite(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">{t("Questions")}</p>
              <Button
                size="sm"
                variant="outline"
                className="gap-1"
                onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
              >
                <Plus className="h-3.5 w-3.5" /> {t("Ajouter")}
              </Button>
            </div>

            {questions.map((q, index) => (
              <div key={index} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="pt-1 text-xs font-semibold uppercase text-muted-foreground">
                    {t("Question")} {index + 1}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-destructive"
                    disabled={questions.length === 1}
                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <Input
                  value={q.question}
                  onChange={(e) => updateQuestion(index, { question: e.target.value })}
                  placeholder={t("Intitulé de la question")}
                />

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">{t("Type")}</Label>
                    <Select
                      value={q.type}
                      onValueChange={(v) =>
                        updateQuestion(index, {
                          type: v as QuizType,
                          options: v === "VRAI_FAUX" && !q.options ? "Vrai\nFaux" : q.options,
                        })
                      }
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="QCM">{t("QCM")}</SelectItem>
                        <SelectItem value="VRAI_FAUX">{t("Vrai / Faux")}</SelectItem>
                        <SelectItem value="TEXTE_LIBRE">{t("Texte libre")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("Points")}</Label>
                    <Input
                      type="number"
                      min={1}
                      className="h-9"
                      value={q.points}
                      onChange={(e) => updateQuestion(index, { points: Number(e.target.value) })}
                    />
                  </div>
                </div>

                {q.type !== "TEXTE_LIBRE" && (
                  <div className="space-y-1">
                    <Label className="text-xs">{t("Options (une par ligne)")}</Label>
                    <Textarea
                      rows={3}
                      value={q.options}
                      onChange={(e) => updateQuestion(index, { options: e.target.value })}
                      placeholder={t("Option 1\nOption 2\nOption 3")}
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs">{t("Bonne réponse")}</Label>
                  <Input
                    value={q.reponseCorrecte}
                    onChange={(e) => updateQuestion(index, { reponseCorrecte: e.target.value })}
                    placeholder={
                      q.type === "TEXTE_LIBRE"
                        ? t("Réponse attendue")
                        : q.type === "VRAI_FAUX"
                          ? t("Vrai ou Faux")
                          : t("Texte exact d'une des options")
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("Annuler")}
          </Button>
          <Button onClick={handleCreate} disabled={submitting}>
            {submitting && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            {t("Créer le quiz")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
