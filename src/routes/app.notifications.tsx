import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { notifications } from "@/lib/mock/data";
import { formatDate } from "@/lib/format";
import { Bell } from "lucide-react";

export const Route = createFileRoute("/app/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Teach" }] }),
  component: Notifs,
});

function Notifs() {
  return (
    <>
      <PageHeader titre="Notifications" description="Tes alertes, messages et rappels." />
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {notifications.map((n) => (
              <li key={n.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 p-4">
                <div className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-md ${n.lu ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{n.titre}</span>
                    {!n.lu && <Badge>Nouveau</Badge>}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{n.message}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(n.date)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
