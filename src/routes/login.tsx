import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { login } from "@/api/auth";
import { useRole } from "@/lib/role-context";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Connexion — Teach" }] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { setUser } = useRole();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid min-h-screen place-items-center bg-muted/30 px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-semibold">Teach</span>
        </div>
        <h1 className="mt-6 text-xl font-semibold">Se connecter</h1>
        <p className="mt-1 text-sm text-muted-foreground">Accède à ton espace d'apprentissage.</p>
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            try {
              const data = await login(email, password);
              setUser(data.data.user);
              navigate({ to: "/app/dashboard" });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Connexion échouée.");
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="toi@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full">Se connecter</Button>
          {error && <p className="text-sm text-destructive text-center">{error}</p>}
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Pas encore de compte ? <Link to="/register" className="text-primary hover:underline">S'inscrire</Link>
        </p>
      </Card>
    </div>
  );
}