import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRole } from "@/lib/role-context";
import { toast } from "sonner";

export const Route = createFileRoute("/app/profil")({
  head: () => ({ meta: [{ title: "Profil — Teach" }] }),
  component: Profil,
});

function Profil() {
  const { userName } = useRole();
  const initials = userName.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <>
      <PageHeader titre="Mon profil" description="Gère tes informations personnelles." />
      <Card>
        <CardContent className="grid gap-6 p-6 sm:grid-cols-[auto_1fr]">
          <Avatar className="h-20 w-20">
            <AvatarFallback className="bg-primary/10 text-lg text-primary">{initials}</AvatarFallback>
          </Avatar>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Profil mis à jour");
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nom">Nom complet</Label>
                <Input id="nom" defaultValue={userName} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" defaultValue="aicha@example.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tel">Téléphone</Label>
                <Input id="tel" defaultValue="+225 07 00 00 00" />
              </div>
              <div className="space-y-1.5">
                <Label>Volet</Label>
                <Select defaultValue="Freelance">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Freelance">Freelance</SelectItem>
                    <SelectItem value="Business">Business</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
