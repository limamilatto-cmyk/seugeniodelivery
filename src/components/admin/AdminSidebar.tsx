import { useState, useEffect } from "react";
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
  BookOpen,
  Bike as DeliveryIcon,
  ShoppingCart,
  Monitor,
  ChevronRight,
  Pin,
  PinOff,
  StarOff,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import { useNavigate, useLocation } from "react-router-dom";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNewOrdersCount } from "@/hooks/useNewOrdersCount";
import { usePendingTableCalls } from "@/hooks/usePendingTableCalls";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Sidebar, SidebarContent, SidebarHeader, SidebarFooter } from "@/components/ui/sidebar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

interface NavGroup {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  items: NavItem[];
}

const ALL_ITEMS: NavItem[] = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard, color: "text-blue-400" },
  { title: "Pedidos", url: "/admin/pedidos", icon: ClipboardList, color: "text-emerald-400" },
  { title: "Mesas", url: "/admin/mesas", icon: UtensilsCrossed, color: "text-amber-400" },
  { title: "PDV", url: "/admin/pdv", icon: ShoppingBag, color: "text-orange-400" },
  { title: "Editor de Produtos", url: "/admin/produtos", icon: Package, color: "text-violet-400" },
  { title: "Categorias", url: "/admin/categorias", icon: LayoutList, color: "text-pink-400" },
  { title: "Estoque", url: "/admin/estoque", icon: Warehouse, color: "text-amber-500" },
  { title: "Ingredientes", url: "/admin/ingredientes", icon: Utensils, color: "text-red-400" },
  { title: "Financeiro", url: "/admin/financeiro", icon: DollarSign, color: "text-green-400" },
  { title: "Caixa", url: "/admin/caixa", icon: Calculator, color: "text-cyan-400" },
  { title: "Pagamentos", url: "/admin/pagamentos", icon: CreditCard, color: "text-indigo-400" },
  { title: "Taxas de Entrega", url: "/admin/taxas", icon: Truck, color: "text-sky-400" },
  { title: "Motoboys", url: "/admin/motoboys", icon: Bike, color: "text-lime-400" },
  { title: "Cupons", url: "/admin/cupons", icon: Ticket, color: "text-yellow-400" },
  { title: "Fidelidade", url: "/admin/fidelidade", icon: Heart, color: "text-rose-400" },
  { title: "Marketing", url: "/admin/marketing", icon: Megaphone, color: "text-fuchsia-400" },
  { title: "Relatórios", url: "/admin/relatorios", icon: BarChart3, color: "text-teal-400" },
  { title: "Avaliações", url: "/admin/avaliacoes", icon: Star, color: "text-amber-300" },
  { title: "Integrações", url: "/admin/integracoes", icon: Plug, color: "text-slate-400" },
  { title: "Configurações", url: "/admin/configuracoes", icon: Settings, color: "text-gray-400" },
];

const ITEM_BY_URL = Object.fromEntries(ALL_ITEMS.map((i) => [i.url, i]));

const GROUPS: NavGroup[] = [
  {
    title: "Cardápio",
    icon: BookOpen,
    color: "text-violet-400",
    items: [ITEM_BY_URL["/admin/produtos"], ITEM_BY_URL["/admin/categorias"], ITEM_BY_URL["/admin/estoque"], ITEM_BY_URL["/admin/ingredientes"]],
  },
  {
    title: "Financeiro",
    icon: DollarSign,
    color: "text-green-400",
    items: [ITEM_BY_URL["/admin/financeiro"], ITEM_BY_URL["/admin/caixa"], ITEM_BY_URL["/admin/pagamentos"]],
  },
  {
    title: "Entrega",
    icon: DeliveryIcon,
    color: "text-sky-400",
    items: [ITEM_BY_URL["/admin/taxas"], ITEM_BY_URL["/admin/motoboys"]],
  },
  {
    title: "Fidelidade",
    icon: Heart,
    color: "text-rose-400",
    items: [ITEM_BY_URL["/admin/cupons"], ITEM_BY_URL["/admin/fidelidade"], ITEM_BY_URL["/admin/avaliacoes"]],
  },
  {
    title: "Venda+",
    icon: ShoppingCart,
    color: "text-orange-400",
    items: [ITEM_BY_URL["/admin/pdv"], ITEM_BY_URL["/admin/marketing"], ITEM_BY_URL["/admin/relatorios"]],
  },
  {
    title: "Sistema",
    icon: Monitor,
    color: "text-slate-400",
    items: [ITEM_BY_URL["/admin/integracoes"], ITEM_BY_URL["/admin/configuracoes"]],
  },
];

const TOP_ITEMS: NavItem[] = [
  ITEM_BY_URL["/admin"],
  ITEM_BY_URL["/admin/pedidos"],
  ITEM_BY_URL["/admin/mesas"],
];

const FAV_KEY = "admin_sidebar_favorites";
const PIN_KEY = "admin_sidebar_pinned";

function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || '["/admin/pedidos"]');
    } catch {
      return ["/admin/pedidos"];
    }
  });
  useEffect(() => {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  }, [favorites]);
  const toggle = (url: string) => {
    setFavorites((prev) => (prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]));
  };
  return { favorites, toggle, isFav: (url: string) => favorites.includes(url) };
}

function getBadge(url: string, newOrders: number, pendingCalls: number) {
  if (url === "/admin/pedidos") return newOrders;
  if (url === "/admin/mesas") return pendingCalls;
  return 0;
}

interface RowProps {
  item: NavItem;
  isFav: boolean;
  onToggleFav: (url: string) => void;
  badge?: number;
  compact?: boolean;
}

function NavRow({ item, isFav, onToggleFav, badge, compact }: RowProps) {
  return (
    <div className="group/row relative flex items-center">
      <NavLink
        to={item.url}
        end={item.url === "/admin"}
        className={cn(
          "group flex flex-1 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-300 transition-all hover:bg-white/5 hover:text-white",
          compact ? "py-2" : "py-2.5"
        )}
        activeClassName="bg-primary/15 text-white ring-1 ring-inset ring-primary/30"
      >
        <item.icon className={cn("h-4 w-4 shrink-0", item.color)} />
        <span className="flex-1 truncate">{item.title}</span>
        {badge !== undefined && badge > 0 && (
          <Badge className="h-5 min-w-5 rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white">
            {badge > 99 ? "99+" : badge}
          </Badge>
        )}
      </NavLink>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleFav(item.url);
        }}
        className={cn(
          "absolute right-2 flex h-6 w-6 items-center justify-center rounded-md text-slate-500 opacity-0 transition-all hover:bg-white/10 hover:text-yellow-400 group-hover/row:opacity-100",
          isFav && "opacity-100 text-yellow-400"
        )}
        title={isFav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      >
        <Star className={cn("h-3.5 w-3.5", isFav && "fill-yellow-400")} />
      </button>
    </div>
  );
}

interface GroupRowProps {
  group: NavGroup;
  pinned: boolean;
  isFav: (url: string) => boolean;
  toggleFav: (url: string) => void;
  newOrders: number;
  pendingCalls: number;
}

function GroupRow({ group, pinned, isFav, toggleFav, newOrders, pendingCalls }: GroupRowProps) {
  const { pathname } = useLocation();
  const containsActive = group.items.some((i) => pathname === i.url);
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          onMouseEnter={() => setOpen(true)}
          className={cn(
            "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-all hover:bg-white/5 hover:text-white",
            (containsActive || open) && "bg-white/5 text-white"
          )}
        >
          <group.icon className={cn("h-4 w-4 shrink-0", group.color)} />
          <span className="flex-1 text-left">{group.title}</span>
          <ChevronRight className={cn("h-3.5 w-3.5 text-slate-500 transition-transform", open && "rotate-90")} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={8}
        className="w-64 border-slate-700/50 bg-slate-800/95 p-2 shadow-2xl backdrop-blur-xl"
        onMouseLeave={() => setOpen(false)}
      >
        <div className="mb-2 px-3 pt-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          {group.title}
        </div>
        <div className="space-y-0.5">
          {group.items.filter(Boolean).map((item) => (
            <NavRow
              key={item.url}
              item={item}
              isFav={isFav(item.url)}
              onToggleFav={toggleFav}
              badge={getBadge(item.url, newOrders, pendingCalls)}
              compact
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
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
