import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Inscription — Teach" }] }),
  component: Register,
});

function Register() {
  const navigate = useNavigate();
  return (
    <div className="grid min-h-screen place-items-center bg-muted/30 px-4 py-10">
      <Card className="w-full max-w-md p-6">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-semibold">Teach</span>
        </div>
        <h1 className="mt-6 text-xl font-semibold">Créer un compte</h1>
        <p className="mt-1 text-sm text-muted-foreground">Choisis ton volet et commence à apprendre.</p>
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/app/dashboard" });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="nom">Nom complet</Label>
            <Input id="nom" placeholder="Ton nom" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="toi@example.com" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Mot de passe</Label>
            <Input id="password" type="password" required />
          </div>
          <div className="space-y-1.5">
            <Label>Volet de formation</Label>
            <Select defaultValue="Freelance">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Freelance">Freelance</SelectItem>
                <SelectItem value="Business">Business (Entrepreneuriat)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Mode de paiement</Label>
            <RadioGroup defaultValue="1x" className="grid grid-cols-2 gap-2">
              <Label className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm">
                <RadioGroupItem value="1x" /> 1 fois
              </Label>
              <Label className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm">
                <RadioGroupItem value="2x" /> 2 fois
              </Label>
            </RadioGroup>
          </div>
          <Button type="submit" className="w-full">Créer mon compte</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Déjà inscrit ? <Link to="/login" className="text-primary hover:underline">Se connecter</Link>
        </p>
      </Card>
    </div>
  );
}
