import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  BookOpen,
  TrendingUp,
  Calendar,
  MessageCircle,
  GraduationCapIcon,
  Bell,
  User,
  Users,
  ClipboardList,
  FileText,
  CreditCard,
  BarChart3,
  LogOut,
  PlaySquare,
  MessagesSquare,
  FolderKanban,
  ScrollText,
  Award,
  Trophy,
  Download,
  UserRound,
  ClipboardCheck,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useRole } from "@/lib/role-context";
import { useI18n } from "@/lib/i18n";
import { logout } from "@/api/auth";
// import { teachLogo } from "../assets/img/teach.png";

const itemsApprenant = [
  { titre: "Tableau de bord", url: "/app/dashboard", icon: LayoutDashboard },
  { titre: "Formations", url: "/app/formations", icon: BookOpen },
  { titre: "Profil", url: "/app/profil", icon: User },
  { titre: "Progression", url: "/app/progression", icon: TrendingUp },
  { titre: "Certificats", url: "/app/certificats", icon: Award },
  { titre: "Récompenses", url: "/app/gamification", icon: Trophy },
  { titre: "Hors-ligne", url: "/app/offline", icon: Download },
  { titre: "Calendrier", url: "/app/calendrier", icon: Calendar },
  { titre: "Mentorat", url: "/app/mentorat", icon: MessageCircle },
  { titre: "Rendus", url: "/app/rendus", icon: ClipboardCheck },
  { titre: "Portfolio", url: "/app/portfolio", icon: FolderKanban },
  { titre: "Forum Club", url: "/app/forum", icon: MessagesSquare },
  { titre: "Notifications", url: "/app/notifications", icon: Bell },
];

const itemsMentor = [
  { titre: "Tableau de bord", url: "/app/dashboard", icon: LayoutDashboard },
  { titre: "Mes apprenants", url: "/app/mentor/apprenants", icon: Users },
  { titre: "Feedback", url: "/app/mentor/feedback", icon: ClipboardList },
  { titre: "Rendus", url: "/app/rendus", icon: ClipboardCheck },
  { titre: "Contenus", url: "/app/mentor/contenus", icon: FileText },
  { titre: "Mentorat", url: "/app/mentorat", icon: MessageCircle },
  { titre: "Calendrier", url: "/app/calendrier", icon: Calendar },
  { titre: "Portfolio", url: "/app/portfolio", icon: FolderKanban },
  { titre: "Forum Club", url: "/app/forum", icon: MessagesSquare },
];

const itemsFormateur = [
  { titre: "Tableau de bord", url: "/app/dashboard", icon: LayoutDashboard },
  { titre: "Mes formations", url: "/app/formateur/formations", icon: BookOpen },
  { titre: "Calendrier", url: "/app/calendrier", icon: Calendar },
  { titre: "Portfolio", url: "/app/portfolio", icon: FolderKanban },
  { titre: "Forum Club", url: "/app/forum", icon: MessagesSquare },
];

const itemsAdmin = [
  { titre: "Tableau de bord", url: "/app/dashboard", icon: LayoutDashboard },
  { titre: "Utilisateurs", url: "/app/admin/utilisateurs", icon: Users },
  { titre: "Assignation mentors", url: "/app/admin/mentors", icon: UserRound },
  { titre: "Formations", url: "/app/admin/formations", icon: BookOpen },
  { titre: "Cours & Supports", url: "/app/admin/cours", icon: PlaySquare },
  { titre: "Paiements", url: "/app/admin/paiements", icon: CreditCard },
  { titre: "Statistiques", url: "/app/admin/statistiques", icon: BarChart3 },
  { titre: "Contenus", url: "/app/admin/contenus", icon: FileText },
  { titre: "Journal d'audit", url: "/app/admin/audit", icon: ScrollText },
];

const apprenantAllowed = new Set(["/app/dashboard", "/app/formations", "/app/profil"]);

export function AppSidebar() {
  const { role, clearUser } = useRole();
  const { t } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const items =
    role === "admin"
      ? itemsAdmin
      : role === "formateur"
        ? itemsFormateur
        : role === "mentor"
          ? itemsMentor
          : itemsApprenant;
  const isActive = (url: string) =>
    url === "/app/dashboard" ? pathname === url : pathname.startsWith(url);
  const sectionLabel = t(
    role === "admin"
      ? "Administration"
      : role === "formateur"
        ? "Espace formateur"
        : role === "mentor"
          ? "Espace mentor"
          : "Mon espace",
  );

  const handleLogout = async () => {
    await logout();
    clearUser();
    navigate({ to: "/login" });
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader>
        <Link to="/app/dashboard" className="flex items-center gap-2 px-2 py-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCapIcon className="h-4 w-4" />
            {/* <img src={teachLogo} alt="Teach Logo" className="relative z-10 h-36 w-auto self-start object-contain" /> */}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-sidebar-foreground">Teach</span>
            <span className="truncate text-xs text-sidebar-muted">Plateforme</span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{sectionLabel}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const disabled = role === "apprenant" && !apprenantAllowed.has(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    {disabled ? (
                      <SidebarMenuButton
                        disabled
                        aria-disabled="true"
                        title={t("Bientôt disponible")}
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{t(item.titre)}</span>
                      </SidebarMenuButton>
                    ) : (
                      <SidebarMenuButton asChild isActive={isActive(item.url)}>
                        <Link to={item.url} className="flex items-center gap-2">
                          <item.icon className="h-4 w-4" />
                          <span>{t(item.titre)}</span>
                        </Link>
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="mx-2 h-px bg-sidebar-border" />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="text-sidebar-muted hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span>{t("Se déconnecter")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
