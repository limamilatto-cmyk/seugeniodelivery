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
  Store,
  Pin,
  PinOff,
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
import { useState, useCallback, useRef, useEffect } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";

const PINNED_KEY = "admin-sidebar-pinned";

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
  pinnedUrls: Set<string>;
  onTogglePin: (url: string) => void;
}

function PinnedItem({ item }: { item: SidebarItemDef }) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild>
        <NavLink
          to={item.url}
          end={item.url === "/admin"}
          className="group relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-gray-500 transition-all duration-150 hover:bg-white/80 hover:text-gray-800 hover:shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
          activeClassName="bg-white text-gray-900 shadow-[0_1px_3px_rgba(0,0,0,0.08)] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-4 before:w-[2px] before:rounded-r before:bg-primary hover:bg-white hover:text-gray-900"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-gray-100/80 transition-colors group-hover:bg-gray-200/60">
            <item.icon className={`h-3.5 w-3.5 shrink-0 ${item.color}`} />
          </span>
          <span className="flex-1 text-[13px] font-medium tracking-tight">{item.title}</span>
          {item.badge !== undefined && item.badge > 0 && (
            <Badge className="ml-auto h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground animate-scale-in">
              {item.badge > 99 ? "99+" : item.badge}
            </Badge>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function SidebarSection({ label, items, pinnedUrls, onTogglePin }: SidebarSectionProps) {
  const [hovering, setHovering] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);

  const showFlyout = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setHovering(true);
  }, []);

  const hideFlyout = useCallback(() => {
    timeoutRef.current = setTimeout(() => setHovering(false), 250);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <SidebarGroup>
      <div
        ref={containerRef}
        className="relative"
        onMouseEnter={showFlyout}
        onMouseLeave={hideFlyout}
      >
        <div className="flex w-full items-center justify-between px-3 py-1.5 cursor-default select-none">
          <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-gray-400">
            {label}
          </span>
          <span className="text-[9px] text-gray-300">›</span>
        </div>

        {hovering && (
          <div
            ref={flyoutRef}
            className="absolute left-full top-0 z-50 ml-1 w-56 animate-in fade-in slide-in-from-left-2 duration-150"
            onMouseEnter={showFlyout}
            onMouseLeave={hideFlyout}
          >
            <div className="rounded-[12px] border border-gray-200/80 bg-white p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
              <div className="px-2.5 py-1.5 mb-1">
                <span className="text-[10px] uppercase tracking-[0.12em] font-semibold text-gray-400">{label}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const isPinned = pinnedUrls.has(item.url);
                  return (
                    <div key={item.url} className="flex items-center gap-1">
                      <NavLink
                        to={item.url}
                        end={item.url === "/admin"}
                        className="flex flex-1 items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-gray-600 transition-all hover:bg-gray-50 hover:text-gray-900"
                        activeClassName="bg-gray-100 text-gray-900 font-semibold"
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-gray-100/80">
                          <item.icon className={`h-3.5 w-3.5 shrink-0 ${item.color}`} />
                        </span>
                        <span className="flex-1 font-medium">{item.title}</span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <Badge className="h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">
                            {item.badge > 99 ? "99+" : item.badge}
                          </Badge>
                        )}
                      </NavLink>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePin(item.url);
                        }}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] transition-all ${
                          isPinned
                            ? "bg-primary/10 text-primary hover:bg-primary/20"
                            : "text-gray-300 hover:bg-gray-100 hover:text-gray-500"
                        }`}
                        title={isPinned ? "Desafixar da barra" : "Fixar na barra"}
                      >
                        {isPinned ? (
                          <PinOff className="h-3 w-3" />
                        ) : (
                          <Pin className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </SidebarGroup>
  );
}

interface AdminSidebarProps {
  storeName?: string;
}

function loadPinned(): Set<string> {
  try {
    const raw = localStorage.getItem(PINNED_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch {}
  return new Set(["/admin", "/admin/pedidos", "/admin/pdv"]);
}

function savePinned(urls: Set<string>) {
  try {
    localStorage.setItem(PINNED_KEY, JSON.stringify([...urls]));
  } catch {}
}

const allSections = [
  { label: "Principal", items: mainItems },
  { label: "Gestão", items: managementItems },
  { label: "Entrega", items: deliveryItems },
  { label: "Crescimento", items: growthItems },
  { label: "Sistema", items: systemItems },
];

const allItemsMap = new Map<string, SidebarItemDef>();
allSections.forEach((s) => s.items.forEach((i) => allItemsMap.set(i.url, i)));

export function AdminSidebar({ storeName }: AdminSidebarProps) {
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const { toast } = useToast();
  const newOrdersCount = useNewOrdersCount();
  const pendingCalls = usePendingTableCalls();
  const { count: lowStockCount } = useLowStockIngredients();
  const [pinnedUrls, setPinnedUrls] = useState<Set<string>>(loadPinned);

  const togglePin = useCallback((url: string) => {
    setPinnedUrls((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      savePinned(next);
      return next;
    });
  }, []);

  const withBadge = useCallback((item: SidebarItemDef): SidebarItemDef => {
    if (item.url === "/admin/pedidos") return { ...item, badge: newOrdersCount };
    if (item.url === "/admin/mesas") return { ...item, badge: pendingCalls };
    if (item.url === "/admin/ingredientes") return { ...item, badge: lowStockCount };
    return item;
  }, [newOrdersCount, pendingCalls, lowStockCount]);

  const pinnedItems = [...pinnedUrls]
    .map((url) => allItemsMap.get(url))
    .filter(Boolean)
    .map((item) => withBadge(item!));

  const sectionsWithBadge = allSections.map((s) => ({
    ...s,
    items: s.items.map(withBadge),
  }));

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
      <SidebarHeader className="p-4 pb-3">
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
        {/* Pinned items always visible */}
        {pinnedItems.length > 0 && (
          <SidebarGroup>
            <div className="px-3 py-1.5">
              <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-gray-400">Fixados</span>
            </div>
            <SidebarGroupContent>
              <SidebarMenu>
                {pinnedItems.map((item) => (
                  <PinnedItem key={item.url} item={item} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Separator */}
        <div className="mx-3 my-1 border-t border-gray-200/50" />

        {/* Hover categories */}
        {sectionsWithBadge.map((section) => (
          <SidebarSection
            key={section.label}
            label={section.label}
            items={section.items}
            pinnedUrls={pinnedUrls}
            onTogglePin={togglePin}
          />
        ))}

        {isAdmin && (
          <SidebarGroup>
            <div className="px-3 py-1.5">
              <span className="text-[10px] uppercase tracking-[0.15em] font-semibold text-gray-400">Super Admin</span>
            </div>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <a
                      href="/superadmin"
                      className="group relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-gray-500 transition-all duration-150 hover:bg-white/80 hover:text-gray-800"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-gray-100/80">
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

      <SidebarFooter className="border-t border-gray-200/60 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-gradient-to-b from-gray-100 to-gray-200/60">
            <Store className="h-3.5 w-3.5 text-gray-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-medium text-gray-600 truncate">{storeName || "Minha Loja"}</p>
          </div>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-[10px] px-3 py-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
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
