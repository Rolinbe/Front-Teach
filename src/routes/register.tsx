import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Briefcase, Rocket, Sparkles, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerUser, AuthApiError } from "@/api/auth";
import { translate, useI18n } from "@/lib/i18n";
import { ThemeToggle } from "@/components/theme-toggle";
import teachLogo from "@/assets/img/teach.png";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: `${translate("Inscription")} — Teach` }] }),
  component: Register,
});

const CONSTELLATION_DOTS = [
  { cx: 30, cy: 20, r: 2, delay: 0 },
  { cx: 110, cy: 8, r: 1.5, delay: 0.6 },
  { cx: 190, cy: 34, r: 2.5, delay: 1.2 },
  { cx: 60, cy: 62, r: 1.5, delay: 1.8 },
  { cx: 155, cy: 70, r: 2, delay: 0.3 },
  { cx: 225, cy: 50, r: 1.5, delay: 2.1 },
  { cx: 15, cy: 90, r: 1.5, delay: 1.5 },
];
const CONSTELLATION_LINES = [
  [0, 1],
  [1, 2],
  [0, 3],
  [3, 4],
  [4, 5],
  [3, 6],
];

function Register() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const VOLETS = [
    {
      value: "FREELANCE" as const,
      label: t("Freelance"),
      accent: "oklch(0.72 0.17 170)",
      icon: Briefcase,
      tagline: t("Accélère ton activité indépendante"),
      features: [t("Gestion de clients"), t("Tarification & Pitch"), t("Autonomie totale")],
    },
    {
      value: "BUSINESS" as const,
      label: t("Business"),
      accent: "oklch(0.68 0.18 220)",
      icon: Rocket,
      tagline: t("Structure et développe ton entreprise"),
      features: [t("Business Model"), t("Stratégie de Scale"), t("Gestion d'équipe")],
    },
  ];

  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [telephone, setTelephone] = useState("");
  const [adresse, setAdresse] = useState("");
  const [volet, setVolet] = useState<"FREELANCE" | "BUSINESS">("FREELANCE");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeVolet = VOLETS.find((v) => v.value === volet)!;
  const ActiveIcon = activeVolet.icon;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await registerUser({ nom, prenom, email, password, telephone, adresse, volet });
      toast.success(t("Compte créé avec succès !"));
      navigate({ to: "/login" });
    } catch (err) {
      if (err instanceof AuthApiError) {
        toast.error(err.message || t("Erreur lors de la création du compte."));
      } else {
        toast.error(t("Une erreur inattendue est survenue. Réessaie plus tard."));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="relative grid min-h-screen md:grid-cols-[1fr_1.15fr] bg-background text-foreground"
      style={{ "--accent-volet": activeVolet.accent } as React.CSSProperties}
    >
      <ThemeToggle className="absolute right-4 top-4 z-20" />
      <style>{`
        @keyframes drawPath { to { stroke-dashoffset: 0; } }
        @keyframes riseIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes popIn { from { transform: scale(0); } to { transform: scale(1); } }
        @keyframes twinkle { 0%, 100% { opacity: 0.15; transform: scale(0.85); } 50% { opacity: 0.9; transform: scale(1.15); } }
        @keyframes drift { 0% { transform: translate(0, 0); } 50% { transform: translate(4px, -6px); } 100% { transform: translate(0, 0); } }
        @keyframes pulseGlow { 0%, 100% { opacity: 0.25; transform: scale(1); } 50% { opacity: 0.45; transform: scale(1.08); } }
        
        .path-line { stroke-dasharray: 500; stroke-dashoffset: 500; animation: drawPath 1.1s cubic-bezier(.16,1,.3,1) forwards; }
        .path-branch { transition: stroke 0.4s ease; }
        .path-dot { animation: popIn 0.4s cubic-bezier(.34,1.56,.64,1) 1s backwards; }
        .field { animation: riseIn 0.5s cubic-bezier(.16,1,.3,1) backwards; }
        .field:nth-child(1) { animation-delay: 0.05s; }
        .field:nth-child(2) { animation-delay: 0.1s; }
        .field:nth-child(3) { animation-delay: 0.15s; }
        .field:nth-child(4) { animation-delay: 0.2s; }
        .field:nth-child(5) { animation-delay: 0.25s; }
        .field:nth-child(6) { animation-delay: 0.3s; }
        .field:nth-child(7) { animation-delay: 0.35s; }
        .volet-btn { transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
        .submit-btn { transition: opacity 0.2s ease, transform 0.15s ease; }
        .submit-btn:active { transform: scale(0.98); }
        .constellation-group { animation: drift 8s ease-in-out infinite; }
        .constellation-dot { transform-origin: center; animation: twinkle 3.2s ease-in-out infinite; }
        .glow-effect { animation: pulseGlow 6s ease-in-out infinite; }
        
        @media (prefers-reduced-motion: reduce) {
          .path-line, .field, .path-dot, .constellation-group, .constellation-dot, .glow-effect { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; transform: none !important; }
        }
      `}</style>

      {/* Panneau latéral gauche */}
      <div className="relative hidden md:flex flex-col justify-between overflow-hidden bg-[oklch(0.16_0.03_220)] px-10 py-10 text-white">
        {/* Halo lumineux d'arrière-plan réactif */}
        <div
          className="glow-effect pointer-events-none absolute -left-20 top-1/3 h-[300px] w-[300px] rounded-full blur-[90px] transition-all duration-700 ease-out"
          style={{ backgroundColor: "var(--accent-volet)" }}
        />

        <img
          src={teachLogo}
          alt={t("Teach Logo")}
          className="relative z-10 h-36 w-auto self-start object-contain"
        />

        {/* Zone centrale : Texte + Constellation + Badges dynamiques */}
        <div className="relative z-10 my-auto py-6">
          <svg
            viewBox="0 0 240 100"
            className="pointer-events-none absolute -left-6 -top-10 h-[160px] w-[300px] opacity-60"
            aria-hidden="true"
          >
            <g
              className="constellation-group"
              stroke="var(--accent-volet)"
              strokeWidth="0.6"
              opacity="0.4"
            >
              {CONSTELLATION_LINES.map(([a, b], i) => {
                const from = CONSTELLATION_DOTS[a];
                const to = CONSTELLATION_DOTS[b];
                return <line key={i} x1={from.cx} y1={from.cy} x2={to.cx} y2={to.cy} />;
              })}
              {CONSTELLATION_DOTS.map((d, i) => (
                <circle
                  key={i}
                  className="constellation-dot"
                  cx={d.cx}
                  cy={d.cy}
                  r={d.r}
                  fill="var(--accent-volet)"
                  style={{ animationDelay: `${d.delay}s` }}
                />
              ))}
            </g>
          </svg>

          <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6 items-center">
            {/* Texte de bienvenue réagencé */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium backdrop-blur-md transition-colors duration-300">
                <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent-volet)" }} />
                <span
                  className="text-slate-300"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {t("Bienvenue sur Teach")}
                </span>
              </div>

              <h1
                className="mt-4 text-[36px] leading-[1.12] font-semibold text-white tracking-tight"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {t("Deux chemins,")}
                <br />
                <span
                  style={{ color: "var(--accent-volet)" }}
                  className="transition-colors duration-300"
                >
                  {t("une destination.")}
                </span>
              </h1>

              <p className="mt-3 max-w-[320px] text-[15px] leading-relaxed text-slate-300">
                {activeVolet.tagline}. {t("Choisis la formule qui correspond à tes ambitions.")}
              </p>
            </div>

            {/* Cartes d'attributs animées selon le volet sélectionné */}
            <div className="hidden xl:flex flex-col gap-2.5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md transition-all duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                <ActiveIcon className="h-4 w-4" style={{ color: "var(--accent-volet)" }} />
                <span className="text-xs font-semibold uppercase tracking-wider text-white">
                  {t("Volet")} {activeVolet.label}
                </span>
              </div>
              <ul className="space-y-2">
                {activeVolet.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: "var(--accent-volet)" }}
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* SVG dynamique des chemins en bas */}
        <div className="relative z-10">
          <svg viewBox="0 0 300 260" className="w-full max-w-[260px]" aria-hidden="true">
            <path
              className="path-line"
              d="M150 10 L150 130"
              stroke="oklch(0.3 0.04 260)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
            <path
              className="path-line path-branch"
              d="M150 130 Q150 170 90 200"
              stroke={volet === "FREELANCE" ? activeVolet.accent : "oklch(0.3 0.04 260)"}
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              style={{ animationDelay: "0.15s" }}
            />
            <path
              className="path-line path-branch"
              d="M150 130 Q150 170 210 200"
              stroke={volet === "BUSINESS" ? activeVolet.accent : "oklch(0.3 0.04 260)"}
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              style={{ animationDelay: "0.15s" }}
            />
            <circle className="path-dot" cx="150" cy="10" r="4" fill="oklch(0.6 0.03 260)" />
            <circle
              className="path-dot path-branch"
              cx="90"
              cy="200"
              r="5"
              fill={volet === "FREELANCE" ? activeVolet.accent : "oklch(0.3 0.04 260)"}
            />
            <circle
              className="path-dot path-branch"
              cx="210"
              cy="200"
              r="5"
              fill={volet === "BUSINESS" ? activeVolet.accent : "oklch(0.3 0.04 260)"}
            />
            <text
              x="90"
              y="222"
              textAnchor="middle"
              fill={volet === "FREELANCE" ? activeVolet.accent : "oklch(0.6 0.03 260)"}
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 12,
                transition: "fill 0.3s ease",
              }}
            >
              {t("Freelance")}
            </text>
            <text
              x="210"
              y="222"
              textAnchor="middle"
              fill={volet === "BUSINESS" ? activeVolet.accent : "oklch(0.6 0.03 260)"}
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 12,
                transition: "fill 0.3s ease",
              }}
            >
              {t("Business")}
            </text>
          </svg>
        </div>
      </div>

      {/* Formulaire à droite */}
      <div className="flex items-center justify-center px-6 py-10 md:px-16">
        <div className="w-full max-w-sm">
          <div className="field flex items-center gap-2 md:hidden">
            <img src={teachLogo} alt={t("Teach Logo")} className="h-8 w-auto object-contain" />
          </div>

          <h2
            className="field mt-6 text-2xl font-semibold text-foreground"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            {t("Créer un compte")}
          </h2>
          <p className="field mt-1 text-sm text-muted-foreground">
            {t("Renseigne tes informations pour démarrer.")}
          </p>

          <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
            <div className="field grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prenom">{t("Prénom")}</Label>
                <Input
                  id="prenom"
                  placeholder={t("Ton prénom")}
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  style={{ "--ring": "var(--accent-volet)" } as React.CSSProperties}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nom">{t("Nom")}</Label>
                <Input
                  id="nom"
                  placeholder={t("Ton nom")}
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  style={{ "--ring": "var(--accent-volet)" } as React.CSSProperties}
                  required
                />
              </div>
            </div>

            <div className="field space-y-1.5">
              <Label htmlFor="email">{t("Email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t("toi@example.com")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ "--ring": "var(--accent-volet)" } as React.CSSProperties}
                required
              />
            </div>

            <div className="field space-y-1.5">
              <Label htmlFor="password">{t("Mot de passe")}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ "--ring": "var(--accent-volet)" } as React.CSSProperties}
                required
              />
            </div>

            <div className="field grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="telephone">{t("Téléphone")}</Label>
                <Input
                  id="telephone"
                  type="tel"
                  placeholder={t("034 00 000 00")}
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  style={{ "--ring": "var(--accent-volet)" } as React.CSSProperties}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adresse">{t("Adresse")}</Label>
                <Input
                  id="adresse"
                  placeholder={t("Ton adresse")}
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
                  style={{ "--ring": "var(--accent-volet)" } as React.CSSProperties}
                  required
                />
              </div>
            </div>

            <div className="field space-y-1.5">
              <Label>{t("Volet de formation")}</Label>
              <div className="flex gap-2 rounded-md border border-border p-1 bg-muted/30">
                {VOLETS.map((v) => {
                  const isSelected = volet === v.value;
                  return (
                    <button
                      key={v.value}
                      type="button"
                      onClick={() => setVolet(v.value)}
                      className="volet-btn flex-1 rounded-[6px] py-2 text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: isSelected ? v.accent : "transparent",
                        color: isSelected ? "#0F172A" : "var(--color-muted-foreground)",
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      <v.icon className="h-4 w-4" />
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              type="submit"
              className="submit-btn field w-full font-semibold text-slate-950 hover:opacity-90"
              style={{ backgroundColor: "var(--accent-volet)" }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("Création en cours...")}
                </>
              ) : (
                t("Créer mon compte")
              )}
            </Button>
          </form>

          <p className="field mt-4 text-center text-sm text-muted-foreground">
            {t("Déjà inscrit ?")}{" "}
            <Link
              to="/login"
              className="font-medium hover:underline"
              style={{ color: "var(--accent-volet)" }}
            >
              {t("Se connecter")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
