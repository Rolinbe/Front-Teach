import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useRole } from "@/lib/role-context";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  listConversations,
  listMessagesWith,
  listMentors,
  sendMessage,
  markMessagesRead,
  MessagesApiError,
  type Conversation,
  type Message,
  type MentorContact,
} from "@/api/messages";
import {
  listRdvs,
  createRdv,
  updateRdvStatut,
  RdvApiError,
  type Rdv,
  type RdvStatut,
} from "@/api/rdv";
import {
  listDisponibilites,
  reserverDisponibilite,
  DisponibiliteApiError,
  type Disponibilite,
} from "@/api/disponibilites";
import { formatDateTime, formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import {
  Loader2,
  MessageSquare,
  CalendarClock,
  Send,
  UserPlus,
  CalendarX2,
  Video,
} from "lucide-react";

export const Route = createFileRoute("/app/mentorat")({
  head: () => ({ meta: [{ title: `${translate("Mentorat")} — Teach` }] }),
  component: Mentorat,
  validateSearch: (search: Record<string, unknown>) => ({
    avec: typeof search.avec === "string" ? search.avec : undefined,
    nom: typeof search.nom === "string" ? search.nom : undefined,
  }),
});

const RDV_STATUT_LABEL: Record<RdvStatut, string> = {
  EN_ATTENTE: "En attente",
  CONFIRME: "Confirmé",
  ANNULE: "Annulé",
  TERMINE: "Terminé",
  EXPIRE: "Expiré",
};

const RDV_STATUT_TONE: Record<RdvStatut, string> = {
  EN_ATTENTE: "bg-amber-500/15 text-amber-700",
  CONFIRME: "bg-emerald-500/15 text-emerald-700",
  ANNULE: "bg-rose-500/15 text-rose-700",
  TERMINE: "bg-primary/10 text-primary",
  EXPIRE: "bg-muted text-muted-foreground",
};

function initials(prenom: string | null, nom: string | null): string {
  return `${prenom?.[0] ?? ""}${nom?.[0] ?? ""}`.toUpperCase() || "?";
}

function Mentorat() {
  const { t } = useI18n();
  const { role } = useRole();
  const isApprenant = role === "apprenant";
  const { avec, nom: interlocuteurNom } = Route.useSearch();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [mentors, setMentors] = useState<MentorContact[]>([]);
  const [rdvs, setRdvs] = useState<Rdv[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [contenu, setContenu] = useState("");
  const [sending, setSending] = useState(false);

  // Formulaire RDV
  const [showRdv, setShowRdv] = useState(false);
  const [rdvDate, setRdvDate] = useState("");
  const [rdvMotif, setRdvMotif] = useState("");
  const [rdvSaving, setRdvSaving] = useState(false);
  const [cancellingRdv, setCancellingRdv] = useState<string | null>(null);

  // Créneaux disponibles (apprenant)
  const [slots, setSlots] = useState<Disponibilite[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState<string | null>(null);

  const loadData = () => {
    setLoading(true);
    Promise.allSettled([listConversations(), listMentors(), listRdvs()])
      .then(([conv, ment, rdv]) => {
        if (conv.status === "fulfilled") {
          setConversations(conv.value);
          setActiveId((prev) => prev ?? conv.value[0]?.interlocuteur.id ?? null);
        } else {
          toast.error(
            conv.reason instanceof MessagesApiError
              ? conv.reason.message
              : t("Erreur de chargement des conversations."),
          );
        }
        if (ment.status === "fulfilled") setMentors(ment.value);
        if (rdv.status === "fulfilled") setRdvs(rdv.value);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadMessages = async (interlocuteurId: string) => {
    setMessagesLoading(true);
    try {
      const data = await listMessagesWith(interlocuteurId);
      setMessages(data);
      markMessagesRead(interlocuteurId).catch(() => undefined);
    } catch (err) {
      toast.error(err instanceof MessagesApiError ? err.message : t("Erreur de chargement."));
    } finally {
      setMessagesLoading(false);
    }
  };

  useEffect(() => {
    if (activeId) loadMessages(activeId);
  }, [activeId]);

  useEffect(() => {
    if (avec) setActiveId(avec);
  }, [avec]);

  useEffect(() => {
    if (!isApprenant || !activeId) {
      setSlots([]);
      return;
    }
    setSlotsLoading(true);
    listDisponibilites(activeId)
      .then((data) => setSlots(data.filter((s) => s.statut === "LIBRE")))
      .catch((err) =>
        toast.error(
          err instanceof DisponibiliteApiError
            ? err.message
            : t("Erreur lors du chargement des créneaux."),
        ),
      )
      .finally(() => setSlotsLoading(false));
  }, [isApprenant, activeId]);

  const handleBookSlot = async (slot: Disponibilite) => {
    setBooking(slot.id);
    try {
      await reserverDisponibilite(slot.id, { motif: rdvMotif.trim() || null });
      toast.success(t("Créneau réservé. Le mentor a été notifié."));
      setRdvs(await listRdvs());
      setSlots((prev) => prev.filter((s) => s.id !== slot.id));
    } catch (err) {
      toast.error(
        err instanceof DisponibiliteApiError
          ? err.message
          : t("Erreur lors de la réservation du créneau."),
      );
    } finally {
      setBooking(null);
    }
  };

  const active = conversations.find((c) => c.interlocuteur.id === activeId) ?? null;
  const activeNom = active
    ? `${active.interlocuteur.prenom} ${active.interlocuteur.nom}`
    : mentors.find((m) => m.id === activeId)
      ? `${mentors.find((m) => m.id === activeId)!.prenom} ${mentors.find((m) => m.id === activeId)!.nom}`
      : (interlocuteurNom ?? "Mentor");

  const conversationIds = new Set(conversations.map((c) => c.interlocuteur.id));
  const mentorsDisponibles = isApprenant ? mentors.filter((m) => !conversationIds.has(m.id)) : [];

  const handleSend = async () => {
    if (!activeId || contenu.trim().length === 0) return;
    setSending(true);
    try {
      await sendMessage(activeId, contenu.trim());
      setContenu("");
      await loadMessages(activeId);
      loadData();
    } catch (err) {
      toast.error(err instanceof MessagesApiError ? err.message : t("Erreur lors de l'envoi."));
    } finally {
      setSending(false);
    }
  };

  const handleRequestRdv = async () => {
    if (!activeId) return;
    if (!rdvDate) {
      toast.error(t("Choisis une date et une heure pour le rendez-vous."));
      return;
    }
    const dateObj = new Date(rdvDate);
    if (isNaN(dateObj.getTime())) {
      toast.error(t("Date invalide."));
      return;
    }
    setRdvSaving(true);
    try {
      await createRdv({
        mentorId: activeId,
        dateRdv: dateObj.toISOString(),
        dureeMinute: 30,
        motif: rdvMotif.trim() || null,
      });
      toast.success(t("Demande de RDV envoyée au mentor."));
      setShowRdv(false);
      setRdvDate("");
      setRdvMotif("");
      const rdv = await listRdvs();
      setRdvs(rdv);
    } catch (err) {
      toast.error(err instanceof RdvApiError ? err.message : t("Erreur lors de la demande de RDV."));
    } finally {
      setRdvSaving(false);
    }
  };

  const handleCancelRdv = async (id: string) => {
    setCancellingRdv(id);
    try {
      await updateRdvStatut(id, "ANNULE");
      toast.success(t("Rendez-vous annulé."));
      const rdv = await listRdvs();
      setRdvs(rdv);
    } catch (err) {
      toast.error(err instanceof RdvApiError ? err.message : t("Erreur lors de l'annulation du RDV."));
    } finally {
      setCancellingRdv(null);
    }
  };

  const sortedRdvs = [...rdvs].sort((a, b) => a.dateRdv.localeCompare(b.dateRdv));
  const hasActiveChat =
    conversations.length > 0 || mentorsDisponibles.length > 0 || Boolean(avec && activeId);

  return (
    <>
      <PageHeader
        titre={t("Mentorat")}
        description={t("Discute avec ton mentor et planifie tes rendez-vous de coaching.")}
      />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement de tes conversations…")}
        </div>
      ) : (
        <div className="space-y-4 overflow-hidden">
          {!hasActiveChat ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
                <p className="max-w-md text-sm text-muted-foreground">
                  {isApprenant
                    ? t("Aucune conversation pour le moment. Ton mentor apparaîtra ici dès que tu seras inscrit à une formation. Explore le catalogue pour commencer.")
                    : t("Aucune conversation pour le moment. Tu peux contacter tes apprenants depuis l'espace « Mes apprenants ».")}
                </p>
                <Button asChild size="sm">
                  <Link to={isApprenant ? "/app/formations" : "/app/mentor/apprenants"}>
                    {isApprenant ? t("Explorer les formations") : t("Voir mes apprenants")}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid min-w-0 gap-4 overflow-hidden lg:grid-cols-3">
              <div className="space-y-4 min-w-0 overflow-hidden">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader>
                    <CardTitle className="text-base">{t("Conversations")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 p-4">
                    {conversations.map((c) => (
                      <button
                        key={c.interlocuteur.id}
                        onClick={() => setActiveId(c.interlocuteur.id)}
                        className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                          activeId === c.interlocuteur.id
                            ? "border-primary bg-primary/5"
                            : "hover:bg-muted/50"
                        }`}
                      >
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {initials(c.interlocuteur.prenom, c.interlocuteur.nom)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">
                            {c.interlocuteur.prenom} {c.interlocuteur.nom}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {c.dernierMessage ? t(c.dernierMessage) : t("Nouvelle conversation")}
                          </div>
                        </div>
                        {c.nonLus > 0 && <Badge>{c.nonLus}</Badge>}
                      </button>
                    ))}
                  </CardContent>
                </Card>

                {mentorsDisponibles.length > 0 && (
          <Card className="min-w-0">
                    <CardHeader>
                      <CardTitle className="text-base">{t("Tes mentors")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 p-4">
                      {mentorsDisponibles.map((m) => (
                        <div key={m.id} className="flex items-center gap-3 rounded-lg border p-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {initials(m.prenom, m.nom)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">
                              {m.prenom} {m.nom}
                            </div>
                            {m.formations.length > 0 && (
                              <div className="truncate text-xs text-muted-foreground">
                                {m.formations.map((f) => t(f)).join(" · ")}
                              </div>
                            )}
                          </div>
                          <Button size="sm" variant="outline" onClick={() => setActiveId(m.id)} className="w-full sm:w-auto">
                            <UserPlus className="mr-1 h-3.5 w-3.5" /> {t("Discuter")}
                          </Button>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>

              <Card className="min-w-0 overflow-hidden lg:col-span-2">
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {active
                          ? initials(active.interlocuteur.prenom, active.interlocuteur.nom)
                          : "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{activeNom}</CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {isApprenant ? t("Mentor") : t("Apprenant")}
                      </p>
                    </div>
                  </div>
                  {isApprenant && activeId && (
                    <Button size="sm" variant="outline" onClick={() => setShowRdv((v) => !v)} className="w-full sm:w-auto">
                      <CalendarClock className="mr-1 h-4 w-4" /> {t("Demander un RDV")}
                    </Button>
                  )}
                </CardHeader>

                {showRdv && (
                  <div className="mx-4 space-y-3 rounded-lg border bg-muted/40 p-3">
                    <div className="space-y-1.5">
                      <Label>{t("Créneaux libres de")} {activeNom}</Label>
                      {slotsLoading ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement des créneaux…")}
                        </div>
                      ) : slots.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          {t("Aucun créneau libre publié par ce mentor pour le moment.")}
                        </p>
                      ) : (
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {slots.map((s) => (
                            <li
                              key={s.id}
                              className="flex items-center justify-between gap-2 rounded-lg border bg-background p-2.5"
                            >
                              <div>
                                <div className="text-sm font-medium">{formatDate(s.date)}</div>
                                <div className="text-xs text-muted-foreground">
                                  {s.heureDebut} → {s.heureFin}
                                </div>
                              </div>
                              <Button
                                size="sm"
                                disabled={booking === s.id}
                                onClick={() => handleBookSlot(s)}
                              >
                                {booking === s.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  t("Réserver")
                                )}
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="rdv-motif">{t("Motif (optionnel)")}</Label>
                      <Textarea
                        id="rdv-motif"
                        rows={2}
                        placeholder={t("Objet du rendez-vous…")}
                        value={rdvMotif}
                        onChange={(e) => setRdvMotif(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5 border-t pt-3">
                      <Label htmlFor="rdv-date">{t("Ou demande une date précise")}</Label>
                      <Input
                        id="rdv-date"
                        type="datetime-local"
                        value={rdvDate}
                        onChange={(e) => setRdvDate(e.target.value)}
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button size="sm" onClick={handleRequestRdv} disabled={rdvSaving} className="w-full sm:w-auto">
                        {rdvSaving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                        {t("Envoyer la demande")}
                      </Button>
                    </div>
                  </div>
                )}

                <CardContent className="space-y-3 min-w-0">
                  {messagesLoading ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement des messages…")}
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {t("Aucun message. Envoie le premier message")}{" "}
                      {isApprenant ? t("à ton mentor") : ""}.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {messages.map((m) => {
                        const mine = m.senderId !== activeId;
                        return (
                          <li
                            key={m.id}
                            className={`max-w-[80%] rounded-lg border p-3 text-sm ${
                              mine ? "ml-auto bg-primary text-primary-foreground" : "bg-muted/40"
                            }`}
                          >
                            <p>{t(m.contenu)}</p>
                            <p
                              className={`mt-1 text-xs ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                            >
                              {formatDateTime(m.createdAt)}
                              {m.lu && mine ? t(" · Lu") : ""}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-end">
                    <Textarea
                      rows={2}
                      placeholder={t("Écris ton message…")}
                      value={contenu}
                      onChange={(e) => setContenu(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      className="min-w-0"
                    />
                    <Button onClick={handleSend} disabled={sending || contenu.trim().length === 0} className="w-full sm:w-auto">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="h-4 w-4" /> {t("Mes rendez-vous")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {sortedRdvs.length === 0 ? (
                <div className="p-6 text-sm text-muted-foreground">
                  {t("Aucun rendez-vous planifié.")}{" "}
                  {isApprenant ? t("Demande un RDV depuis une conversation.") : ""}
                </div>
              ) : (
                <ul className="divide-y">
                  {sortedRdvs.map((r) => {
                    const peutAnnuler = r.statut === "EN_ATTENTE" || r.statut === "CONFIRME";
                    const interlocuteur = isApprenant ? r.mentorNom : r.abonneNom;
                    return (
                      <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{formatDateTime(r.dateRdv)}</span>
                            <Badge className={RDV_STATUT_TONE[r.statut]}>
                              {t(RDV_STATUT_LABEL[r.statut])}
                            </Badge>
                          </div>
                          <div className="mt-0.5 text-sm text-muted-foreground">
                            {interlocuteur ? `${t("Avec")} ${interlocuteur}` : ""}
                            {r.motif ? ` · ${t(r.motif)}` : ""}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                        {r.lienVisio && peutAnnuler && (
                          <Button size="sm" variant="outline" asChild>
                            <a href={r.lienVisio} target="_blank" rel="noreferrer">
                              <Video className="mr-1 h-3.5 w-3.5" /> {t("Rejoindre la visio")}
                            </a>
                          </Button>
                        )}
                        {peutAnnuler && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={cancellingRdv === r.id}
                            onClick={() => handleCancelRdv(r.id)}
                          >
                            {cancellingRdv === r.id ? (
                              <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CalendarX2 className="mr-1 h-3.5 w-3.5" />
                            )}
                            {t("Annuler")}
                          </Button>
                        )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
