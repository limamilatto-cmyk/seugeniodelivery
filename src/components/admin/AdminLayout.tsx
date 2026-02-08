import { Navigate, Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { Button } from "@/components/ui/button";
import { Shield, X } from "lucide-react";

export function AdminLayout() {
  const { store, loading, hasStore, isOverride, clearOverride } = useCurrentStore();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Carregando loja...</p>
        </div>
      </div>
    );
  }

  if (hasStore === false) {
    return <Navigate to="/criar-loja" replace />;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AdminSidebar storeName={store?.name} />
        <main className="flex-1 overflow-auto">
          {isOverride && (
            <div className="flex items-center justify-between bg-primary px-4 py-2 text-primary-foreground">
              <div className="flex items-center gap-2 text-sm">
                <Shield className="h-4 w-4" />
                <span>
                  Modo Super Admin — Gerenciando: <strong>{store?.name}</strong>
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearOverride}
                className="h-7 text-primary-foreground hover:bg-primary-foreground/20"
              >
                <X className="mr-1 h-3 w-3" />
                Sair
              </Button>
            </div>
          )}
          <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 px-6 backdrop-blur-sm">
            <SidebarTrigger />
            {store && (
              <span className="text-sm text-muted-foreground">
                /{store.slug}
              </span>
            )}
          </header>
          <div className="p-6">
            <Outlet context={{ store }} />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
