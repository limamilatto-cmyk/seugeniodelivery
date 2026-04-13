import { Navigate, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { PrinterStatus } from "./PrinterStatus";
import { PageTransition } from "./PageTransition";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { Button } from "@/components/ui/button";
import { Shield, X, ExternalLink, Bell, CreditCard, AlertTriangle } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { usePendingTableCallsData } from "@/hooks/usePendingTableCalls";
import { useLowStockIngredients } from "@/hooks/useLowStockIngredients";
import { ThermalPrinterProvider } from "@/contexts/ThermalPrinterContext";

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/pdv": "PDV",
  "/admin/pedidos": "Pedidos",
  "/admin/mesas": "Mesas",
  "/admin/produtos": "Produtos",
  "/admin/categorias": "Categorias",
  "/admin/estoque": "Estoque",
  "/admin/ingredientes": "Ingredientes",
  "/admin/financeiro": "Financeiro",
  "/admin/caixa": "Caixa",
  "/admin/pagamentos": "Pagamentos",
  "/admin/taxas": "Taxas de Entrega",
  "/admin/motoboys": "Motoboys",
  "/admin/cupons": "Cupons",
  "/admin/fidelidade": "Fidelidade",
  "/admin/marketing": "Marketing",
  "/admin/relatorios": "Relatórios",
  "/admin/avaliacoes": "Avaliações",
  "/admin/integracoes": "Integrações",
  "/admin/configuracoes": "Configurações",
};

export function AdminLayout() {
  const { store, loading, hasStore, isOverride, clearOverride, refetch } = useCurrentStore();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const pendingCalls = usePendingTableCallsData();
  const { count: lowStockCount, outOfStock, lowStock } = useLowStockIngredients();

  const currentPageTitle = PAGE_TITLES[location.pathname] || "Admin";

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
    <ThermalPrinterProvider>
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AdminSidebar storeName={store?.name} />
        <main className="flex-1 overflow-auto bg-gradient-to-br from-background via-background to-muted/40">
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
          <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b border-border/50 bg-background/80 px-6 backdrop-blur-xl">
            <SidebarTrigger />
            
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold font-display text-foreground tracking-tight">{currentPageTitle}</h2>
            </div>

            {pendingCalls.length > 0 && (
              <button
                onClick={() => navigate("/admin/mesas")}
                className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-1.5 text-xs font-semibold text-destructive animate-pulse"
              >
                {pendingCalls[0].type === "payment" ? (
                  <CreditCard className="h-3.5 w-3.5" />
                ) : (
                  <Bell className="h-3.5 w-3.5" />
                )}
                {pendingCalls.length === 1
                  ? `Mesa ${pendingCalls[0].table_number} ${pendingCalls[0].type === "payment" ? "quer pagar" : "chamando"}`
                  : `${pendingCalls.length} chamadas pendentes`}
              </button>
            )}
            {lowStockCount > 0 && (
              <button
                onClick={() => navigate("/admin/ingredientes")}
                className="flex items-center gap-2 rounded-lg bg-warning/10 border border-warning/20 px-3 py-1.5 text-xs font-semibold text-warning"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {outOfStock.length > 0
                  ? `${outOfStock.length} esgotado${outOfStock.length > 1 ? "s" : ""}`
                  : `${lowStock.length} estoque baixo`}
              </button>
            )}

            <div className="ml-auto flex items-center gap-3">
              <PrinterStatus />
              {store && (
                <>
                  <div className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-1.5 border border-border/50">
                    <span className={`h-2 w-2 rounded-full ${store.is_active ? "bg-emerald-500 animate-pulse-dot" : "bg-muted-foreground/40"}`} />
                    <Switch
                      checked={store.is_active}
                      onCheckedChange={toggleStoreActive}
                      className="scale-[0.85]"
                    />
                    <span className={`text-xs font-medium ${store.is_active ? "text-emerald-600" : "text-muted-foreground"}`}>
                      {store.is_active ? "Aberta" : "Fechada"}
                    </span>
                  </div>
                  <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs shadow-none border-border/60" asChild>
                    <Link to={`/${store.slug}`} target="_blank">
                      <ExternalLink className="mr-1.5 h-3 w-3" />
                      Cardápio
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </header>
          <div className="p-6 max-w-[1600px] mx-auto">
            <ErrorBoundary>
              <PageTransition>
                <Outlet context={{ store }} />
              </PageTransition>
            </ErrorBoundary>
          </div>
        </main>
      </div>
      <WhatsAppFab />
    </SidebarProvider>
    </ThermalPrinterProvider>
  );
}
