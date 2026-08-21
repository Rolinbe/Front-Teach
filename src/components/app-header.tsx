import { Bell, LogOut, Search } from "lucide-react";
import { useEffect, useState } from "react";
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
import { getUnreadCount } from "@/api/notifications";
import { getOptimizedImageUrl } from "@/api/cloudinary";
import { FlagFR, FlagMG } from "@/components/flags";
import { ThemeToggle } from "@/components/theme-toggle";

export function AppHeader() {
  const { user, userName, clearUser } = useRole();
  const { locale, setLocale, t } = useI18n();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      try {
        const count = await getUnreadCount();
        if (active) setUnreadCount(count);
      } catch {
        // silencieux : la cloche ne bloque pas la navigation
      }
    };

    refresh();
    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("notifications-changed", refresh);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("notifications-changed", refresh);
    };
  }, []);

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
    <header className="relative flex h-14 items-center gap-3 border-b bg-background px-3 sm:px-4">
      <SidebarTrigger />
      <div className="relative hidden flex-1 max-w-md sm:block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder={t("Rechercher une formation, un module…")} className="pl-8" />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs font-medium"
          onClick={() => setLocale(locale === "FR" ? "MG" : "FR")}
          aria-label={locale === "FR" ? t("Passer en malgache") : t("Passer en français")}
          title={locale === "FR" ? t("Passer en malgache") : t("Passer en français")}
        >
          {locale === "FR" ? <FlagFR className="h-4 w-6" /> : <FlagMG className="h-4 w-6" />}
          {locale === "FR" ? "FR" : "MG"}
        </Button>
        <ThemeToggle />
        <Button asChild variant="ghost" size="icon" className="relative">
          <Link to="/app/notifications">
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            ) : (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
            )}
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
                    alt={t("Photo de profil")}
                  />
                ) : (
                  <AvatarFallback className="bg-primary text-xs text-primary-foreground">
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
