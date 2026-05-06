import { Navigate, Outlet, useNavigate, NavLink } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { PageTransition } from "./PageTransition";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { Button } from "@/components/ui/button";
import { 
  LayoutDashboard, 
  ClipboardList, 
  UtensilsCrossed, 
  BookOpen, 
  Package, 
  Settings, 
  LogOut, 
  Shield, 
  X, 
  User 
} from "lucide-react";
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
    <div className="flex min-h-screen bg-slate-50 font-sans">
      {/* Mobile Navbar */}
      <div className="fixed top-0 left-0 right-0 z-50 flex h-16 items-center justify-between border-b bg-white px-4 md:hidden">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-slate-800">Admin</span>
        </div>
        <Button variant="ghost" size="icon" onClick={handleLogout}>
          <LogOut className="h-5 w-5 text-slate-500" />
        </Button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="fixed bottom-0 left-0 top-0 hidden w-64 flex-col border-r bg-white md:flex">
        <div className="flex h-16 items-center border-b px-6">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-slate-800">Admin Panel</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {[
            { icon: LayoutDashboard, label: "Dashboard", path: "/admin" },
            { icon: ClipboardList, label: "Pedidos", path: "/admin/pedidos" },
            { icon: UtensilsCrossed, label: "Mesas", path: "/admin/mesas" },
            { icon: BookOpen, label: "Cardápio", path: "/admin/pdv" },
            { icon: Package, label: "Produtos", path: "/admin/produtos" },
            { icon: Settings, label: "Configurações", path: "/admin/configuracoes" },
          ].map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) => 
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t p-4">
          <div className="mb-4 flex items-center gap-3 rounded-lg bg-slate-50 p-2">
            <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center">
              <User className="h-4 w-4 text-slate-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-800">{store?.name}</p>
              <p className="truncate text-[10px] text-slate-500">Administrador</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-slate-600 hover:bg-red-50 hover:text-red-600"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Sair
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64">
        <div className="min-h-screen pt-16 md:pt-0">
          {isOverride && (
            <div className="sticky top-0 z-40 flex items-center justify-between bg-primary px-4 py-2 text-primary-foreground shadow-sm">
              <div className="flex items-center gap-2 text-sm">
                <Shield className="h-4 w-4" />
                <span>Modo Super Admin: <strong>{store?.name}</strong></span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearOverride}
                className="h-7 text-primary-foreground hover:bg-white/20"
              >
                <X className="mr-1 h-3 w-3" /> Sair
              </Button>
            </div>
          )}

          <div className="mx-auto max-w-7xl p-4 md:p-8">
            <PageTransition>
              <Outlet context={{ store }} />
            </PageTransition>
          </div>
        </div>
      </main>
      <WhatsAppFab />
    </div>
  );
}
