import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import {
  listNotifications,
  markNotificationRead,
  NotificationsApiError,
  type AppNotification,
} from "@/api/notifications";

export const Route = createFileRoute("/app/notifications")({
  head: () => ({ meta: [{ title: `${translate("Notifications")} — Teach` }] }),
  component: Notifs,
});

function Notifs() {
  const { t } = useI18n();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const data = await listNotifications();
      setItems(data);
    } catch (err: any) {
      setError(
        err instanceof NotificationsApiError
          ? err.message
          : t("Impossible de charger les notifications."),
      );
      setItems([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const unread = items?.filter((n) => !n.readAt).length ?? 0;

  async function handleRead(n: AppNotification) {
    try {
      await markNotificationRead(n.id);
      setItems(
        (prev) =>
          prev?.map((p) => (p.id === n.id ? { ...p, readAt: new Date().toISOString() } : p)) ??
          prev,
      );
      window.dispatchEvent(new Event("notifications-changed"));
    } catch (err: any) {
      toast.error(
        err instanceof NotificationsApiError
          ? err.message
          : t("Erreur lors de la mise à jour de la notification."),
      );
    }
  }

  return (
    <>
      <PageHeader
        titre={t("Notifications")}
        description={
          unread > 0
            ? `Tu as ${unread} notification${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}.`
            : t("Tes alertes, messages et rappels.")
        }
      />

      {items === null ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement des notifications…")}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => load()}>
              {t("Réessayer")}
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <Bell className="h-8 w-8" />
            {t("Aucune notification pour le moment.")}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {items.map((n) => {
                const lu = Boolean(n.readAt);
                return (
                  <li
                    key={n.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 p-4"
                  >
                    <div
                      className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-md ${lu ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}
                    >
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{t(n.title)}</span>
                        {!lu && <Badge>{t("Nouveau")}</Badge>}
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{t(n.message)}</p>
                      {n.scheduledFor ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t("Pour le")} {formatDateTime(n.scheduledFor)}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(n.createdAt)}
                      </span>
                      {!lu && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => handleRead(n)}
                        >
                          <CheckCheck className="mr-1 h-3.5 w-3.5" /> {t("Marquer comme lu")}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  );
}
