import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, BookOpen, TrendingUp, Calendar, MessageCircle, GraduationCapIcon,
  Bell, User, Users, ClipboardList, FileText, CreditCard, BarChart3, LogOut, PlaySquare
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useRole } from "@/lib/role-context";
import { logout } from "@/api/auth";
// import { teachLogo } from "../assets/img/teach.png";

const itemsApprenant = [
  { titre: "Tableau de bord", url: "/app/dashboard", icon: LayoutDashboard },
  { titre: "Formations", url: "/app/formations", icon: BookOpen },
  { titre: "Progression", url: "/app/progression", icon: TrendingUp },
  { titre: "Calendrier", url: "/app/calendrier", icon: Calendar },
  { titre: "Mentorat", url: "/app/mentorat", icon: MessageCircle },
  { titre: "Notifications", url: "/app/notifications", icon: Bell },
  { titre: "Profil", url: "/app/profil", icon: User },
];

const itemsMentor = [
  { titre: "Tableau de bord", url: "/app/dashboard", icon: LayoutDashboard },
  { titre: "Mes apprenants", url: "/app/mentor/apprenants", icon: Users },
  { titre: "Feedback", url: "/app/mentor/feedback", icon: ClipboardList },
  { titre: "Contenus", url: "/app/mentor/contenus", icon: FileText },
];

const itemsAdmin = [
  { titre: "Tableau de bord", url: "/app/dashboard", icon: LayoutDashboard },
  { titre: "Utilisateurs", url: "/app/admin/utilisateurs", icon: Users },
  { titre: "Formations", url: "/app/admin/formations", icon: BookOpen },
  { titre: "Cours & Supports", url: "/app/admin/cours", icon: PlaySquare },
  { titre: "Paiements", url: "/app/admin/paiements", icon: CreditCard },
  { titre: "Statistiques", url: "/app/admin/statistiques", icon: BarChart3 },
  { titre: "Contenus", url: "/app/admin/contenus", icon: FileText },
];

export function AppSidebar() {
  const { role, clearUser } = useRole();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const items = role === "admin" ? itemsAdmin : role === "mentor" ? itemsMentor : itemsApprenant;
  const isActive = (url: string) =>
    url === "/app/dashboard" ? pathname === url : pathname.startsWith(url);
  const sectionLabel =
    role === "admin" ? "Administration" : role === "mentor" ? "Espace mentor" : "Mon espace";

  const handleLogout = async () => {
    await logout();
    clearUser();
    navigate({ to: "/login" });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/app/dashboard" className="flex items-center gap-2 px-2 py-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
            <GraduationCapIcon className="h-4 w-4" />
            {/* <img src={teachLogo} alt="Teach Logo" className="relative z-10 h-36 w-auto self-start object-contain" /> */}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">Teach</span>
            <span className="truncate text-xs text-muted-foreground">Plateforme</span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{sectionLabel}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={isActive(item.url)}>
                    <Link to={item.url} className="flex items-center gap-2">
                      <item.icon className="h-4 w-4" />
                      <span>{item.titre}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Se déconnecter</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}