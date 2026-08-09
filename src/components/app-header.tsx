import { Bell, LogOut, Search, Languages } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useNavigate } from "@tanstack/react-router";
import { useRole } from "@/lib/role-context";
import { useI18n } from "@/lib/i18n";
import { logout } from "@/api/auth";
import { getOptimizedImageUrl } from "@/api/cloudinary";

export function AppHeader() {
  const { user, userName, clearUser } = useRole();
  const { locale, setLocale, t } = useI18n();
  const navigate = useNavigate();

  const initials = userName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  async function handleLogout() {
    await logout();
    clearUser();
    navigate({ to: "/login" });
  }

  return (
    <header className="relative flex h-14 items-center gap-3 border-b bg-gradient-to-b from-background to-secondary/20 px-3 sm:px-4">
      <SidebarTrigger />
      <div className="relative hidden flex-1 max-w-md sm:block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder={t("Rechercher une formation, un module…")} className="pl-8 bg-white/70" />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1 text-xs font-medium"
          onClick={() => setLocale(locale === "FR" ? "MG" : "FR")}
          aria-label="Changer de langue"
        >
          <Languages className="h-3.5 w-3.5" />
          {locale === "FR" ? "MG" : "FR"}
        </Button>
        <Button asChild variant="ghost" size="icon" className="relative">
          <Link to="/app/notifications">
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-gradient-to-r from-primary to-[oklch(0.62_0.16_230)]" />
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full transition-transform duration-200 hover:scale-105">
              <Avatar className="h-8 w-8">
                {user?.photoUrl ? (
                  <AvatarImage
                    src={
                      getOptimizedImageUrl(user.photoUrl, { width: 64, height: 64 }) ??
                      user.photoUrl
                    }
                    alt="Photo de profil"
                  />
                ) : (
                  <AvatarFallback className="bg-gradient-to-br from-primary to-[oklch(0.62_0.16_230)] text-xs text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                )}
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link to="/app/profil">{t("Profil")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              {t("Déconnexion")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
