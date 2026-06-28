import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useState } from "react";
// import { login } from "@/api/auth"

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Connexion — Teach" }] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  // States
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  // login("lucas@gmail.com", "12345678")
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
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/app/dashboard" });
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
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Pas encore de compte ? <Link to="/register" className="text-primary hover:underline">S'inscrire</Link>
        </p>
      </Card>
    </div>
  );
}
