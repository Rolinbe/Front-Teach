import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { calendrier } from "@/lib/mock/data";
import { formatDateTime } from "@/lib/format";
import { CalendarDays, MessageSquare, Video } from "lucide-react";

export const Route = createFileRoute("/app/calendrier")({
  head: () => ({ meta: [{ title: "Calendrier — Teach" }] }),
  component: Cal,
});

const icon = { cours: Video, consigne: MessageSquare, rdv: CalendarDays } as const;

function Cal() {
  const sorted = [...calendrier].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <>
      <PageHeader titre="Calendrier" description="Tes prochaines sessions et consignes de mentors." />
      <Card>
        <CardContent className="p-0">
          <ul className="divide-y">
            {sorted.map((e) => {
              const Icon = icon[e.type];
              return (
                <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.titre}</div>
                    <div className="text-xs text-muted-foreground">{formatDateTime(e.date)}{e.mentor ? ` · ${e.mentor}` : ""}</div>
                  </div>
                  <Badge variant="secondary" className="capitalize">{e.type}</Badge>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
