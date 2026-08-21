import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Loader2,
  Sparkles,
  CheckCircle2,
  TrendingUp,
  BookOpen,
  Users,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/api/auth";
import { useRole } from "@/lib/role-context";
import { translate, useI18n } from "@/lib/i18n";
import { ThemeToggle } from "@/components/theme-toggle";
import teachLogo from "@/assets/img/teach.png";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: `${translate("Connexion")} — Teach` }] }),
  component: Login,
});

const ACCENT = "oklch(0.72 0.17 170)"; // même teal que le volet Freelance sur /register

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

const ROLE_REDIRECTS: Record<string, string> = {
  admin: "/app/admin/statistiques",
  mentor: "/app/mentor/apprenants",
  formateur: "/app/formateur/formations",
  apprenant: "/app/dashboard",
};

function Login() {
  const navigate = useNavigate();
  const { setUser } = useRole();
  const { t } = useI18n();

  const HIGHLIGHTS = [
    { icon: TrendingUp, label: t("Suivi de progression en temps réel") },
    { icon: BookOpen, label: t("Contenus premium à ton rythme") },
    { icon: Users, label: t("Une communauté d'apprenants actifs") },
  ];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const data = await login(email, password);
      setUser(data.data.user);
      navigate({ to: ROLE_REDIRECTS[data.data.user.role] ?? "/app/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Connexion échouée."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="relative grid min-h-screen md:grid-cols-[1fr_1.15fr] bg-background text-foreground"
      style={{ "--accent-volet": ACCENT } as React.CSSProperties}
    >
      <ThemeToggle className="absolute right-4 top-4 z-20" />
      <style>{`
        @keyframes drawPath { to { stroke-dashoffset: 0; } }
        @keyframes riseIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes popIn { from { transform: scale(0); } to { transform: scale(1); } }
        @keyframes twinkle { 0%, 100% { opacity: 0.15; transform: scale(0.85); } 50% { opacity: 0.9; transform: scale(1.15); } }
        @keyframes drift { 0% { transform: translate(0, 0); } 50% { transform: translate(4px, -6px); } 100% { transform: translate(0, 0); } }
        @keyframes pulseGlow { 0%, 100% { opacity: 0.25; transform: scale(1); } 50% { opacity: 0.45; transform: scale(1.08); } }
        @keyframes arrive { 0%, 100% { r: 5; opacity: 0.9; } 50% { r: 7; opacity: 1; } }

        .path-line { stroke-dasharray: 500; stroke-dashoffset: 500; animation: drawPath 1.1s cubic-bezier(.16,1,.3,1) forwards; }
        .path-dot { animation: popIn 0.4s cubic-bezier(.34,1.56,.64,1) 1s backwards; }
        .arrival-dot { animation: arrive 2.4s ease-in-out 1.4s infinite; transform-origin: center; }
        .field { animation: riseIn 0.5s cubic-bezier(.16,1,.3,1) backwards; }
        .field:nth-child(1) { animation-delay: 0.05s; }
        .field:nth-child(2) { animation-delay: 0.1s; }
        .field:nth-child(3) { animation-delay: 0.15s; }
        .submit-btn { transition: opacity 0.2s ease, transform 0.15s ease; }
        .submit-btn:active { transform: scale(0.98); }
        .constellation-group { animation: drift 8s ease-in-out infinite; }
        .constellation-dot { transform-origin: center; animation: twinkle 3.2s ease-in-out infinite; }
        .glow-effect { animation: pulseGlow 6s ease-in-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .path-line, .field, .path-dot, .arrival-dot, .constellation-group, .constellation-dot, .glow-effect { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; transform: none !important; }
        }
      `}</style>

      {/* Panneau latéral gauche */}
      <div className="relative hidden md:flex flex-col justify-between overflow-hidden bg-[oklch(0.16_0.03_220)] px-10 py-10 text-white">
        <div
          className="glow-effect pointer-events-none absolute -left-20 top-1/3 h-[300px] w-[300px] rounded-full blur-[90px]"
          style={{ backgroundColor: "var(--accent-volet)" }}
        />

        <img
          src={teachLogo}
          alt={t("Teach Logo")}
          className="relative z-10 h-36 w-auto self-start object-contain"
        />

        {/* Zone centrale : Texte + Constellation + Points forts */}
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
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent-volet)" }} />
                <span
                  className="text-slate-300"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {t("Bon retour sur Teach")}
                </span>
              </div>

              <h1
                className="mt-4 text-[36px] leading-[1.12] font-semibold text-white tracking-tight"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {t("Une destination,")}
                <br />
                <span style={{ color: "var(--accent-volet)" }}>{t("retrouvée.")}</span>
              </h1>

              <p className="mt-3 max-w-[320px] text-[15px] leading-relaxed text-slate-300">
                {t("Reprends exactement là où tu t'es arrêté. Ton parcours t'attend.")}
              </p>
            </div>

            <div className="hidden xl:flex flex-col gap-2.5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                <Sparkles className="h-4 w-4" style={{ color: "var(--accent-volet)" }} />
                <span className="text-xs font-semibold uppercase tracking-wider text-white">
                  {t("Sur Teach")}
                </span>
              </div>
              <ul className="space-y-2">
                {HIGHLIGHTS.map((h, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: "var(--accent-volet)" }}
                    />
                    <span>{h.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* SVG : deux chemins qui convergent vers une même destination */}
        <div className="relative z-10">
          <svg viewBox="0 0 300 260" className="w-full max-w-[260px]" aria-hidden="true">
            <path
              className="path-line"
              d="M90 20 Q150 60 150 130"
              stroke="var(--accent-volet)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
            <path
              className="path-line"
              d="M210 20 Q150 60 150 130"
              stroke="var(--accent-volet)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              style={{ animationDelay: "0.1s" }}
            />
            <path
              className="path-line"
              d="M150 130 L150 210"
              stroke="oklch(0.4 0.04 260)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              style={{ animationDelay: "0.3s" }}
            />
            <circle
              className="path-dot"
              cx="90"
              cy="20"
              r="4"
              fill="var(--accent-volet)"
              opacity="0.6"
            />
            <circle
              className="path-dot"
              cx="210"
              cy="20"
              r="4"
              fill="var(--accent-volet)"
              style={{ animationDelay: "0.15s" }}
              opacity="0.6"
            />
            <circle
              className="path-dot arrival-dot"
              cx="150"
              cy="210"
              r="5"
              fill="var(--accent-volet)"
              style={{ animationDelay: "1.1s" }}
            />
            <text
              x="150"
              y="234"
              textAnchor="middle"
              fill="var(--accent-volet)"
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}
            >
              {t("Ton espace")}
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
            {t("Se connecter")}
          </h2>
          <p className="field mt-1 text-sm text-muted-foreground">
            {t("Accède à ton espace d'apprentissage.")}
          </p>

          <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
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

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  style={{ "--ring": "var(--accent-volet)" } as React.CSSProperties}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={t(showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe")}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <p className="field text-sm text-destructive text-center">{error}</p>}

            <Button
              type="submit"
              className="submit-btn field w-full font-semibold text-slate-950 hover:opacity-90"
              style={{ backgroundColor: "var(--accent-volet)" }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("Connexion en cours...")}
                </>
              ) : (
                t("Se connecter")
              )}
            </Button>
          </form>

          <p className="field mt-4 text-center text-sm text-muted-foreground">
            {t("Pas encore de compte ?")}{" "}
            <Link to="/register" className="font-medium hover:underline" style={{ color: ACCENT }}>
              {t("S'inscrire")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
