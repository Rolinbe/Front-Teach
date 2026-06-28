import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { inscriptionsMensuelles, formations } from "@/lib/mock/data";

export const Route = createFileRoute("/app/admin/statistiques")({
  head: () => ({ meta: [{ title: "Statistiques — Admin Teach" }] }),
  component: Stats,
});

function Stats() {
  const topFormations = formations.slice(0, 5).map((f, i) => ({ nom: f.titre.slice(0, 20), inscrits: 35 - i * 5 }));
  return (
    <>
      <PageHeader titre="Statistiques" description="Performance globale de la plateforme." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Revenus mensuels (FCFA)</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={{ revenus: { label: "Revenus", color: "var(--chart-1)" } }} className="h-[260px] w-full">
              <ResponsiveContainer>
                <LineChart data={inscriptionsMensuelles}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="mois" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line type="monotone" dataKey="revenus" stroke="var(--color-revenus)" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Inscriptions mensuelles</CardTitle></CardHeader>
          <CardContent>
            <ChartContainer config={{ inscriptions: { label: "Inscriptions", color: "var(--chart-2)" } }} className="h-[260px] w-full">
              <ResponsiveContainer>
                <BarChart data={inscriptionsMensuelles}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="mois" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="inscriptions" fill="var(--color-inscriptions)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Top formations</CardTitle></CardHeader>
        <CardContent>
          <ChartContainer config={{ inscrits: { label: "Inscrits", color: "var(--chart-3)" } }} className="h-[280px] w-full">
            <ResponsiveContainer>
              <BarChart data={topFormations} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} />
                <YAxis dataKey="nom" type="category" tickLine={false} axisLine={false} width={150} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="inscrits" fill="var(--color-inscrits)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </>
  );
}
