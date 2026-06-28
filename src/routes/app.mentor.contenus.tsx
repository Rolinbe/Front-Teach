import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/app/mentor/contenus")({
  head: () => ({ meta: [{ title: "Publier un contenu — Teach" }] }),
  component: ContenusMentor,
});

function ContenusMentor() {
  return (
    <>
      <PageHeader titre="Publier un contenu" description="Partage un support, un exercice ou une ressource." />
      <Card>
        <CardContent className="p-6">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Contenu publié");
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="t">Titre</Label>
              <Input id="t" placeholder="Ex: Exercice positionnement" required />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select defaultValue="pdf">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">Document PDF</SelectItem>
                  <SelectItem value="video">Vidéo</SelectItem>
                  <SelectItem value="exercice">Exercice</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d">Description</Label>
              <Textarea id="d" rows={4} />
            </div>
            <div className="flex justify-end">
              <Button type="submit">Publier</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
