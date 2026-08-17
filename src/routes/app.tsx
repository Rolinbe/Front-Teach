import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { RoleProvider, useRole } from "@/lib/role-context";
import { translate } from "@/lib/i18n";
import { Toaster } from "@/components/ui/sonner";
import { useEffect } from "react";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: `${translate("Espace Teach")}` }] }),
  component: AppLayout,
});

function AppLayout() {
  const { clearUser } = useRole();
  const navigate = useNavigate();

  useEffect(() => {
    const onUnauthorized = () => {
      clearUser();
      navigate({ to: "/login" });
    };
    window.addEventListener("teach:unauthorized", onUnauthorized);
    return () => window.removeEventListener("teach:unauthorized", onUnauthorized);
  }, [clearUser, navigate]);

  return (
    <RoleProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="relative flex-1 overflow-x-hidden bg-background p-4 sm:p-6">
            <div className="relative mx-auto max-w-6xl space-y-6">
              <Outlet />
            </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
      <Toaster />
    </RoleProvider>
  );
}
