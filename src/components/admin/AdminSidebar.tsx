import {
  LayoutDashboard,
  ShoppingBag,
  ClipboardList,
  Package,
  LayoutList,
  Warehouse,
  DollarSign,
  Calculator,
  Utensils,
  CreditCard,
  Truck,
  Bike,
  Ticket,
  Heart,
  Megaphone,
  BarChart3,
  Star,
  Plug,
  Settings,
  Store,
  Shield,
  LogOut,
  UtensilsCrossed,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import { useNavigate } from "react-router-dom";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNewOrdersCount } from "@/hooks/useNewOrdersCount";
import { usePendingTableCalls } from "@/hooks/usePendingTableCalls";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard, color: "text-blue-500" },
  { title: "PDV", url: "/admin/pdv", icon: ShoppingBag, color: "text-orange-500" },
  { title: "Pedidos", url: "/admin/pedidos", icon: ClipboardList, color: "text-emerald-500" },
  { title: "Mesas", url: "/admin/mesas", icon: UtensilsCrossed, color: "text-amber-500" },
  { title: "Produtos", url: "/admin/produtos", icon: Package, color: "text-violet-500" },
  { title: "Categorias", url: "/admin/categorias", icon: LayoutList, color: "text-pink-500" },
];

const managementItems = [
  { title: "Estoque", url: "/admin/estoque", icon: Warehouse, color: "text-amber-600" },
  { title: "Ingredientes", url: "/admin/ingredientes", icon: Utensils, color: "text-red-400" },
  { title: "Financeiro", url: "/admin/financeiro", icon: DollarSign, color: "text-green-500" },
  { title: "Caixa", url: "/admin/caixa", icon: Calculator, color: "text-cyan-500" },
  { title: "Pagamentos", url: "/admin/pagamentos", icon: CreditCard, color: "text-indigo-500" },
];

const deliveryItems = [
  { title: "Taxas de Entrega", url: "/admin/taxas", icon: Truck, color: "text-sky-500" },
  { title: "Motoboys", url: "/admin/motoboys", icon: Bike, color: "text-lime-500" },
];

const growthItems = [
  { title: "Cupons", url: "/admin/cupons", icon: Ticket, color: "text-yellow-500" },
  { title: "Fidelidade", url: "/admin/fidelidade", icon: Heart, color: "text-rose-500" },
  { title: "Marketing", url: "/admin/marketing", icon: Megaphone, color: "text-fuchsia-500" },
  { title: "Relatórios", url: "/admin/relatorios", icon: BarChart3, color: "text-teal-500" },
  { title: "Avaliações", url: "/admin/avaliacoes", icon: Star, color: "text-amber-400" },
];

const systemItems = [
  { title: "Integrações", url: "/admin/integracoes", icon: Plug, color: "text-slate-500" },
  { title: "Configurações", url: "/admin/configuracoes", icon: Settings, color: "text-gray-500" },
];

interface SidebarItemDef {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  badge?: number;
}

interface SidebarSectionProps {
  label: string;
  items: SidebarItemDef[];
}

function SidebarSection({ label, items }: SidebarSectionProps) {
  return (
    <div className="px-3 py-2">
      <h3 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground/60">
        {label}
      </h3>
      <div className="space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.title}
            to={item.url}
            end={item.url === "/admin"}
            className="group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-all duration-300 hover:bg-secondary hover:text-foreground"
            activeClassName="bg-primary text-primary-foreground shadow-premium hover:bg-primary hover:text-primary-foreground"
          >
            <div className={`flex h-6 w-6 items-center justify-center rounded-lg bg-background shadow-soft transition-transform duration-300 group-hover:scale-110 group-active:scale-95 group-[.active]:bg-primary-foreground/10 group-[.active]:shadow-none`}>
              <item.icon className={`h-3.5 w-3.5 ${item.color} group-[.active]:text-white`} />
            </div>
            <span className="flex-1">{item.title}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <Badge className="ml-auto h-5 min-w-5 items-center justify-center rounded-full bg-destructive/90 px-1.5 text-[10px] font-bold text-destructive-foreground shadow-sm ring-2 ring-background">
                {item.badge > 99 ? "99+" : item.badge}
              </Badge>
            )}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

interface AdminSidebarProps {
  storeName?: string;
}

export function AdminSidebar({ storeName }: AdminSidebarProps) {
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const { toast } = useToast();
  const newOrdersCount = useNewOrdersCount();
  const pendingCalls = usePendingTableCalls();

  const mainItemsWithBadge: SidebarItemDef[] = mainItems.map((item) => {
    if (item.url === "/admin/pedidos") return { ...item, badge: newOrdersCount };
    if (item.url === "/admin/mesas") return { ...item, badge: pendingCalls };
    return item;
  });

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({ title: "Erro ao sair", description: error.message, variant: "destructive" });
    } else {
      navigate("/auth");
    }
  };

  return (
    <Sidebar className="border-r border-border/50 bg-background/50 backdrop-blur-xl">
      <SidebarHeader className="border-b border-border/50 p-6">
        <NavLink to="/admin" className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute -inset-1 rounded-xl bg-gradient-to-tr from-primary/20 to-primary/0 blur-sm" />
            <img src={logoSeuGenio} alt="Seu Genio" className="relative h-10 w-10 rounded-xl bg-white p-1.5 shadow-soft ring-1 ring-border/50" />
          </div>
          <div className="overflow-hidden">
            <h1 className="truncate font-display text-base font-bold tracking-tight text-foreground">{storeName || "DeliveryApp"}</h1>
            <div className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-emerald-500" />
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">Admin Panel</p>
            </div>
          </div>
        </NavLink>
      </SidebarHeader>

      <SidebarContent className="scrollbar-hide py-4">
        <SidebarSection label="Principal" items={mainItemsWithBadge} />
        <SidebarSection label="Gestão" items={managementItems} />
        <SidebarSection label="Entrega" items={deliveryItems} />
        <SidebarSection label="Crescimento" items={growthItems} />
        <SidebarSection label="Sistema" items={systemItems} />

        {isAdmin && (
          <div className="mt-4 px-3 py-2">
            <h3 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground/60">
              Super Admin
            </h3>
            <a
              href="/superadmin"
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-secondary hover:text-foreground"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-background shadow-soft">
                <Shield className="h-3.5 w-3.5 text-slate-500" />
              </div>
              <span>Painel Super Admin</span>
            </a>
          </div>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-border/50 p-4">
        <Button
          variant="ghost"
          onClick={handleLogout}
          className="group w-full justify-start gap-3 rounded-xl px-3 py-6 text-muted-foreground transition-all hover:bg-destructive/5 hover:text-destructive"
        >
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-background shadow-soft transition-transform group-hover:scale-110">
            <LogOut className="h-3.5 w-3.5" />
          </div>
          <span className="font-medium">Sair da conta</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
