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
  Shield,
  LogOut,
  UtensilsCrossed,
  ChevronDown,
  Store,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import { useNavigate } from "react-router-dom";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNewOrdersCount } from "@/hooks/useNewOrdersCount";
import { usePendingTableCalls } from "@/hooks/usePendingTableCalls";
import { useLowStockIngredients } from "@/hooks/useLowStockIngredients";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { useState } from "react";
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
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard, color: "text-blue-400" },
  { title: "PDV", url: "/admin/pdv", icon: ShoppingBag, color: "text-orange-400" },
  { title: "Pedidos", url: "/admin/pedidos", icon: ClipboardList, color: "text-emerald-400" },
  { title: "Mesas", url: "/admin/mesas", icon: UtensilsCrossed, color: "text-amber-400" },
  { title: "Produtos", url: "/admin/produtos", icon: Package, color: "text-violet-400" },
  { title: "Categorias", url: "/admin/categorias", icon: LayoutList, color: "text-pink-400" },
];

const managementItems = [
  { title: "Estoque", url: "/admin/estoque", icon: Warehouse, color: "text-amber-500" },
  { title: "Ingredientes", url: "/admin/ingredientes", icon: Utensils, color: "text-red-400" },
  { title: "Financeiro", url: "/admin/financeiro", icon: DollarSign, color: "text-green-400" },
  { title: "Caixa", url: "/admin/caixa", icon: Calculator, color: "text-cyan-400" },
  { title: "Pagamentos", url: "/admin/pagamentos", icon: CreditCard, color: "text-indigo-400" },
];

const deliveryItems = [
  { title: "Taxas de Entrega", url: "/admin/taxas", icon: Truck, color: "text-sky-400" },
  { title: "Motoboys", url: "/admin/motoboys", icon: Bike, color: "text-lime-400" },
];

const growthItems = [
  { title: "Cupons", url: "/admin/cupons", icon: Ticket, color: "text-yellow-400" },
  { title: "Fidelidade", url: "/admin/fidelidade", icon: Heart, color: "text-rose-400" },
  { title: "Marketing", url: "/admin/marketing", icon: Megaphone, color: "text-fuchsia-400" },
  { title: "Relatórios", url: "/admin/relatorios", icon: BarChart3, color: "text-teal-400" },
  { title: "Avaliações", url: "/admin/avaliacoes", icon: Star, color: "text-amber-300" },
];

const systemItems = [
  { title: "Integrações", url: "/admin/integracoes", icon: Plug, color: "text-slate-400" },
  { title: "Configurações", url: "/admin/configuracoes", icon: Settings, color: "text-gray-400" },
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
  defaultOpen?: boolean;
}

function SidebarSection({ label, items, defaultOpen = true }: SidebarSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <SidebarGroup>
        <div className="relative">
          <HoverCard openDelay={200} closeDelay={300}>
            <HoverCardTrigger asChild>
              <CollapsibleTrigger className="flex w-full items-center justify-between px-3 py-1.5 group cursor-pointer">
                <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-sidebar-foreground/30">
                  {label}
                </span>
                <ChevronDown className={`h-3 w-3 text-sidebar-foreground/20 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
              </CollapsibleTrigger>
            </HoverCardTrigger>
            {!open && (
              <HoverCardContent side="right" align="start" sideOffset={8} className="w-48 p-1.5 border-sidebar-border bg-sidebar-background rounded-lg">
                <div className="flex flex-col gap-0.5">
                  {items.map((item) => (
                    <NavLink
                      key={item.title}
                      to={item.url}
                      end={item.url === "/admin"}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      activeClassName="bg-sidebar-primary/15 text-sidebar-primary-foreground"
                    >
                      <item.icon className={`h-3.5 w-3.5 shrink-0 ${item.color}`} />
                      <span>{item.title}</span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <Badge className="ml-auto h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">
                          {item.badge > 99 ? "99+" : item.badge}
                        </Badge>
                      )}
                    </NavLink>
                  ))}
                </div>
              </HoverCardContent>
            )}
          </HoverCard>
        </div>
        <CollapsibleContent>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/admin"}
                      className="group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground/50 transition-all duration-150 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                      activeClassName="bg-sidebar-primary/12 text-sidebar-primary-foreground before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-4 before:w-[2px] before:rounded-r before:bg-sidebar-primary hover:bg-sidebar-primary/15 hover:text-sidebar-primary-foreground"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-sidebar-foreground/[0.04] transition-colors group-hover:bg-sidebar-foreground/[0.08]">
                        <item.icon className={`h-3.5 w-3.5 shrink-0 ${item.color}`} />
                      </span>
                      <span className="flex-1 text-[13px] font-medium">{item.title}</span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <Badge className="ml-auto h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground animate-scale-in">
                          {item.badge > 99 ? "99+" : item.badge}
                        </Badge>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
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
  const { count: lowStockCount } = useLowStockIngredients();

  const mainItemsWithBadge: SidebarItemDef[] = mainItems.map((item) => {
    if (item.url === "/admin/pedidos") return { ...item, badge: newOrdersCount };
    if (item.url === "/admin/mesas") return { ...item, badge: pendingCalls };
    return item;
  });

  const managementItemsWithBadge: SidebarItemDef[] = managementItems.map((item) => {
    if (item.url === "/admin/ingredientes") return { ...item, badge: lowStockCount };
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
    <Sidebar className="border-r border-border/40 [&_[data-sidebar=sidebar]]:bg-gradient-to-b [&_[data-sidebar=sidebar]]:from-white [&_[data-sidebar=sidebar]]:via-gray-50/80 [&_[data-sidebar=sidebar]]:to-gray-100/60">
      <SidebarHeader className="p-4 pb-5">
        <NavLink to="/admin" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-gradient-to-b from-gray-100 to-gray-200/80 ring-1 ring-gray-200/80 shadow-sm">
            <img src={logoSeuGenio} alt="Seu Genio" className="h-6 w-6 rounded-sm object-contain" />
          </div>
          <div>
            <h1 className="font-display text-[13px] font-bold text-gray-800 tracking-tight">{storeName || "DeliveryApp"}</h1>
            <p className="text-[10px] text-gray-400 font-medium">Painel Admin</p>
          </div>
        </NavLink>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarSection label="Principal" items={mainItemsWithBadge} />
        <SidebarSection label="Gestão" items={managementItemsWithBadge} />
        <SidebarSection label="Entrega" items={deliveryItems} />
        <SidebarSection label="Crescimento" items={growthItems} />
        <SidebarSection label="Sistema" items={systemItems} />

        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.15em] font-semibold text-sidebar-foreground/30">
              Super Admin
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <a
                      href="/superadmin"
                      className="group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground/50 transition-all duration-150 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-sidebar-foreground/[0.04]">
                        <Shield className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      </span>
                      <span className="text-[13px] font-medium">Painel Super Admin</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/40 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-gradient-to-b from-sidebar-foreground/10 to-sidebar-foreground/5">
            <Store className="h-3.5 w-3.5 text-sidebar-foreground/50" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-medium text-sidebar-foreground/70 truncate">{storeName || "Minha Loja"}</p>
          </div>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sidebar-foreground/40 transition-colors hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[13px]">Sair</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
