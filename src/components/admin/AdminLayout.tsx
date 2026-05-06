import { Navigate, Outlet, Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { PrinterStatus } from "./PrinterStatus";
import { PageTransition } from "./PageTransition";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { Button } from "@/components/ui/button";
  import { Shield, X, ExternalLink, Bell, CreditCard, BookOpen, LogOut } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { usePendingTableCallsData } from "@/hooks/usePendingTableCalls";

export function AdminLayout() {
  const { store, loading, hasStore, isOverride, clearOverride, refetch } = useCurrentStore();
  const { signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const pendingCalls = usePendingTableCallsData();

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  const toggleStoreActive = async () => {
    if (!store) return;
    const newStatus = !store.is_active;
    const { error } = await supabase
      .from("stores")
      .update({ is_active: newStatus })
      .eq("id", store.id);

    if (error) {
      toast({ title: "Erro", description: "Não foi possível alterar o status da loja.", variant: "destructive" });
    } else {
      toast({ title: newStatus ? "Loja aberta!" : "Loja fechada!", description: newStatus ? "Seu cardápio está visível ao público." : "Seu cardápio não está mais visível." });
      refetch();
    }
  };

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
          <header className="sticky top-0 z-20 flex h-16 items-center gap-2 sm:gap-4 border-b border-border/40 bg-background/60 px-4 sm:px-8 backdrop-blur-xl transition-all duration-300">
            <SidebarTrigger />
            <div className="flex items-center gap-2 sm:gap-4">
              {pendingCalls.length > 0 && (
                <button
                  onClick={() => navigate("/admin/mesas")}
                  className="flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-2 text-xs font-bold text-destructive ring-1 ring-inset ring-destructive/20 transition-all hover:bg-destructive/20 animate-pulse"
                >
                  {pendingCalls[0].type === "payment" ? (
                    <CreditCard className="h-3.5 w-3.5" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {pendingCalls.length === 1
                      ? `Mesa ${pendingCalls[0].table_number} ${pendingCalls[0].type === "payment" ? "quer pagar" : "chamando"}`
                      : `${pendingCalls.length} chamadas`}
                  </span>
                </button>
              )}
              {store && (
                <div className="hidden items-center gap-2 text-[13px] font-medium text-muted-foreground md:flex">
                  <span className="h-4 w-[1px] bg-border" />
                  <span className="opacity-60">seugenio.com/</span>
                  <span className="text-foreground">{store.slug}</span>
                </div>
              )}
            </div>
            <div className="ml-auto flex items-center gap-2 sm:gap-6">
              <div className="hidden items-center gap-2 sm:gap-4 lg:flex">
                <PrinterStatus />
                {store && (
                  <div className="flex items-center gap-3 rounded-full bg-secondary/50 px-4 py-1.5 ring-1 ring-border/50 transition-all hover:bg-secondary">
                    <Switch
                      checked={store.is_active}
                      onCheckedChange={toggleStoreActive}
                      className="scale-90"
                    />
                    <span className={`text-xs font-bold uppercase tracking-wider ${store.is_active ? "text-emerald-600" : "text-muted-foreground"}`}>
                      {store.is_active ? "Loja Online" : "Loja Offline"}
                    </span>
                  </div>
                )}
              </div>
              
              {store && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-8 sm:h-9 rounded-full bg-background px-3 sm:px-5 font-semibold shadow-soft hover:bg-secondary flex" 
                  asChild
                >
                  <Link 
                    to={`/${store.slug}`} 
                    target="_blank"
                   aria-label="Cardápio"
                   title="Cardápio"
                  >
                   <BookOpen className="h-3.5 w-3.5 text-orange-400 sm:mr-2" />
                    <span className="hidden xs:inline">Cardápio</span>
                  </Link>
                </Button>
              )}

              <Button 
                variant="default" 
                size="sm" 
                className="h-8 sm:h-9 rounded-full px-3 sm:px-5 bg-emerald-500 hover:bg-emerald-600 text-white border-none shadow-md transition-all flex items-center gap-1.5"
                onClick={handleLogout}
                aria-label="Sair do sistema"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline font-bold">Sair</span>
              </Button>
            </div>
          </header>
          <div className="p-6">
            <PageTransition>
              <Outlet context={{ store }} />
            </PageTransition>
          </div>
        </main>
      </div>
      <WhatsAppFab />
    </SidebarProvider>
  );
}
