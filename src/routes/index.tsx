import { createFileRoute, Link } from "@tanstack/react-router";
import { GraduationCap, ArrowRight, CheckCircle2, Users, BookOpen, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Teach — Plateforme de formation digitale" },
      { name: "description", content: "Apprends le freelancing et l'entrepreneuriat avec un accès illimité, un mentor dédié et de nouveaux cours chaque semaine." },
      { property: "og:title", content: "Teach — Apprends. Entreprends. Réussis." },
      { property: "og:description", content: "Formations en freelancing, métiers du digital et entrepreneuriat, avec mentorat et accès illimité." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-base font-semibold">Teach</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
            <a href="#volets" className="hover:text-foreground">Formations</a>
            <a href="#avantages" className="hover:text-foreground">Avantages</a>
            <a href="#parcours" className="hover:text-foreground">Parcours</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link to="/login">Se connecter</Link></Button>
            <Button asChild size="sm"><Link to="/register">S'inscrire</Link></Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <Badge variant="secondary" className="mb-4">Nouveaux cours chaque semaine</Badge>
        <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Apprends le freelancing et l'entrepreneuriat à ton rythme
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground">
          Une plateforme simple, encadrée et évolutive pour développer tes compétences digitales et créer des opportunités économiques.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg"><Link to="/register">Commencer maintenant <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/app/dashboard">Voir la démo</Link></Button>
        </div>
      </section>

      <section id="volets" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold">Deux volets pour deux ambitions</h2>
        <p className="mt-2 text-sm text-muted-foreground">Choisis ton parcours selon ton objectif.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card className="p-6">
            <Badge>Freelance</Badge>
            <h3 className="mt-3 text-lg font-semibold">Lance ton activité de freelance</h3>
            <p className="mt-2 text-sm text-muted-foreground">Positionnement, offres, prospection, clients, gestion. Tout pour vivre de tes compétences.</p>
          </Card>
          <Card className="p-6">
            <Badge>Business</Badge>
            <h3 className="mt-3 text-lg font-semibold">Construis ton entreprise</h3>
            <p className="mt-2 text-sm text-muted-foreground">Idée, modèle économique, marketing, finances. Structure ton activité étape par étape.</p>
          </Card>
        </div>
      </section>

      <section id="avantages" className="border-t bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold">Ce que tu obtiens</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { icon: BookOpen, t: "Accès illimité", d: "Tous les cours, mis à jour chaque semaine." },
              { icon: MessageCircle, t: "Mentorat dédié", d: "Un coach pour valider tes acquis et te faire progresser." },
              { icon: Users, t: "Communauté", d: "Apprends avec d'autres entrepreneurs et freelances." },
            ].map((a) => (
              <Card key={a.t} className="p-6">
                <a.icon className="h-5 w-5 text-primary" />
                <h3 className="mt-3 font-semibold">{a.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{a.d}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="parcours" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold">Ton parcours en 4 étapes</h2>
        <ol className="mt-6 space-y-3">
          {["Inscris-toi et choisis ton volet", "Accède aux formations en ligne et hors connexion", "Travaille avec ton mentor", "Suis ta progression et valide tes compétences"].map((s, i) => (
            <li key={s} className="flex items-start gap-3 text-sm">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <span><span className="font-medium">Étape {i + 1}.</span> {s}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Teach. Tous droits réservés.</p>
          <p>Plateforme de formation digitale.</p>
        </div>
      </footer>
    </div>
  );
}
