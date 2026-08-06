import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { RoleProvider, useRole } from "@/lib/role-context";
import { Toaster } from "@/components/ui/sonner";
import { useEffect } from "react";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "Espace Teach" }] }),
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
      <SidebarProvider className="sidebar-dark">
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="relative flex-1 overflow-hidden bg-gradient-to-b from-[oklch(0.97_0.012_240)] via-[oklch(0.99_0.005_220)] to-[oklch(0.98_0.012_190)] p-4 sm:p-6">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,oklch(0.72_0.13_180_/_0.16),transparent)]"
            />
            <div className="relative mx-auto max-w-6xl animate-fade-in-up space-y-6">
              <Outlet />
            </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
      <Toaster />
    </RoleProvider>
  );
}
