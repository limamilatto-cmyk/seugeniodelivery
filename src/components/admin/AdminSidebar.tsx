import { useState, useEffect } from "react";
import {
  LayoutDashboard,
   BookOpen,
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
   LayoutGrid,
  Bike as DeliveryIcon,
  ShoppingCart,
   Monitor,
   Printer,
  ChevronRight,
  ChevronLeft,
  Pin,
  PinOff,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";
import logoSeuGenio from "@/assets/logo-seu-genio-painel.png";
import logoSeuGenioFull from "@/assets/logo-seu-genio-painel.png";
import genioMascote from "@/assets/genio-mascote.png";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNewOrdersCount } from "@/hooks/useNewOrdersCount";
import { usePendingTableCalls } from "@/hooks/usePendingTableCalls";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarHeader, 
  SidebarFooter,
  useSidebar
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
    { title: "PDV", url: "/admin/pdv", icon: BookOpen, color: "text-orange-400" },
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
  { title: "Marketing", url: "/admin/marketing", icon: Megaphone, color: "text-fuchsia-400" },
  { title: "Relatórios", url: "/admin/relatorios", icon: BarChart3, color: "text-teal-400" },
  { title: "Integrações", url: "/admin/integracoes", icon: Plug, color: "text-slate-400" },
  { title: "Impressora", url: "/admin/impressora", icon: Printer, color: "text-blue-400" },
  { title: "Configurações", url: "/admin/configuracoes", icon: Settings, color: "text-gray-400" },
];

const ITEM_BY_URL = Object.fromEntries(ALL_ITEMS.map((i) => [i.url, i]));

const GROUPS: NavGroup[] = [
   {
     title: "Gestão do Cardápio",
     icon: LayoutGrid,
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
    title: "Venda+",
    icon: ShoppingCart,
    color: "text-orange-400",
    items: [ITEM_BY_URL["/admin/cupons"], ITEM_BY_URL["/admin/relatorios"]],
  },
  {
    title: "Sistema",
    icon: Monitor,
    color: "text-slate-400",
    items: [ITEM_BY_URL["/admin/integracoes"], ITEM_BY_URL["/admin/impressora"], ITEM_BY_URL["/admin/configuracoes"]],
  },
];

const TOP_ITEMS: NavItem[] = [
  ITEM_BY_URL["/admin"],         // Dashboard
  ITEM_BY_URL["/admin/pedidos"], // Pedidos
  ITEM_BY_URL["/admin/pdv"],     // Cardápio (PDV)
  ITEM_BY_URL["/admin/mesas"],   // Mesas
];

const FAV_KEY = "admin_sidebar_pinned_items";
const PIN_KEY = "admin_sidebar_pinned";

function useFavorites() {
  const [pinnedItems, setPinnedItems] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || '["/admin/pedidos", "/admin/produtos"]');
    } catch {
      return ["/admin/pedidos", "/admin/produtos"];
    }
  });
  useEffect(() => {
    localStorage.setItem(FAV_KEY, JSON.stringify(pinnedItems));
  }, [pinnedItems]);
  const toggle = (url: string) => {
    setPinnedItems((prev) => (prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]));
  };
  return { pinnedItems, toggle, isPinned: (url: string) => pinnedItems.includes(url) };
}

function getBadge(url: string, newOrders: number, pendingCalls: number) {
  if (url === "/admin/pedidos") return newOrders;
  if (url === "/admin/mesas") return pendingCalls;
  return 0;
}

interface RowProps {
  item: NavItem;
  isPinned: boolean;
  onTogglePin: (url: string) => void;
  badge?: number;
  compact?: boolean;
}

function NavRow({ item, isPinned, onTogglePin, badge, compact }: RowProps) {
  const { slug } = useParams();
  const isDashboard = item.url === "/admin" || item.url === `/${slug}/editar`;

  return (
    <div className="group/row relative flex items-center">
       <NavLink
         to={item.url}
         end={isDashboard}
         className={cn(
            "group flex flex-1 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-300 transition-all hover:bg-white/5 hover:text-white group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0",
            compact ? "py-2" : "py-2.5"
          )}
          activeClassName="bg-primary/15 text-white ring-1 ring-inset ring-primary/30"
         aria-label={item.title}
         title={item.title}
       >
         <item.icon className={cn("h-4 w-4 shrink-0", item.color)} aria-hidden="true" />
          <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">{item.title}</span>
        {badge !== undefined && badge > 0 && (
           <Badge className="h-5 min-w-5 rounded-full bg-orange-500 px-1.5 text-[10px] font-bold text-white group-data-[collapsible=icon]:hidden">
            {badge > 99 ? "99+" : badge}
          </Badge>
        )}
      </NavLink>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onTogglePin(item.url);
        }}
        className={cn(
          "absolute right-2 flex h-6 w-6 items-center justify-center rounded-md text-slate-500 opacity-0 transition-all hover:bg-white/10 hover:text-primary group-hover/row:opacity-100 group-data-[collapsible=icon]:hidden",
          isPinned && "opacity-100 text-primary"
        )}
        title={isPinned ? "Desafixar item" : "Fixar item no topo"}
      >
        <Pin className={cn("h-3.5 w-3.5", isPinned && "fill-primary")} />
      </button>
    </div>
  );
}

interface GroupRowProps {
  group: NavGroup;
  sidebarPinned: boolean;
  isPinned: (url: string) => boolean;
  togglePin: (url: string) => void;
  newOrders: number;
  pendingCalls: number;
}

function GroupRow({ group, sidebarPinned, isPinned, togglePin, newOrders, pendingCalls }: GroupRowProps) {
  const { pathname } = useLocation();
  const containsActive = group.items.some((i) => pathname === i.url);
  const [open, setOpen] = useState(false);
  const { isMobile } = useSidebar();

  if (isMobile) {
    return (
      <Collapsible open={open} onOpenChange={setOpen} className="w-full">
        <CollapsibleTrigger asChild>
          <button
            className={cn(
              "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-all hover:bg-white/5 hover:text-white group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0",
              (containsActive || open) && "bg-white/5 text-white"
            )}
          >
            <group.icon className={cn("h-4 w-4 shrink-0", group.color)} aria-hidden="true" />
            <span className="flex-1 text-left group-data-[collapsible=icon]:hidden">{group.title}</span>
           <ChevronRight className={cn("h-3.5 w-3.5 text-slate-500 transition-transform group-data-[collapsible=icon]:hidden", open && "rotate-90")} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-1 space-y-0.5 pl-4 border-l border-slate-800 ml-5">
          {group.items.filter(Boolean).map((item) => (
            <NavRow
              key={item.url}
              item={item}
              isPinned={isPinned(item.url)}
              onTogglePin={togglePin}
              badge={getBadge(item.url, newOrders, pendingCalls)}
              compact
            />
          ))}
        </CollapsibleContent>
      </Collapsible>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          onMouseEnter={() => setOpen(true)}
           className={cn(
             "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-all hover:bg-white/5 hover:text-white group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-0",
             (containsActive || open) && "bg-white/5 text-white"
           )}
           aria-expanded={open}
           aria-haspopup="true"
           aria-label={`Menu de ${group.title}`}
         >
           <group.icon className={cn("h-4 w-4 shrink-0", group.color)} aria-hidden="true" />
           <span className="flex-1 text-left group-data-[collapsible=icon]:hidden">{group.title}</span>
          <ChevronRight className={cn("h-3.5 w-3.5 text-slate-500 transition-transform group-data-[collapsible=icon]:hidden", open && "rotate-90")} />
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
              isPinned={isPinned(item.url)}
              onTogglePin={togglePin}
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
  const { toggleSidebar, state } = useSidebar();
  const { slug } = useParams();
  const { pathname } = useLocation();
  
  // Function to rewrite URLs if we are in the context of /:slug/editar
  const getUrl = (originalUrl: string) => {
    if (!slug) return originalUrl;
    
    // If it's the dashboard (/admin)
    if (originalUrl === "/admin") return `/${slug}/editar`;
    
    // If it's a sub-page (/admin/pedidos -> /:slug/editar/pedidos)
    return originalUrl.replace("/admin/", `/${slug}/editar/`);
  };

  const [logoError, setLogoError] = useState(false);
  const [footerLogoError, setFooterLogoError] = useState(false);

  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const { toast } = useToast();
  const newOrdersCount = useNewOrdersCount();
  const pendingCalls = usePendingTableCalls();
  const { pinnedItems, toggle, isPinned } = useFavorites();
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => localStorage.getItem(PIN_KEY) !== "false");
  const { isMobile } = useSidebar();

  useEffect(() => {
    localStorage.setItem(PIN_KEY, String(sidebarPinned));
  }, [sidebarPinned]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({ title: "Erro ao sair", description: error.message, variant: "destructive" });
    } else {
      navigate("/auth");
    }
  };

  const pinnedNavItems = pinnedItems.map((url) => {
    const item = ITEM_BY_URL[url];
    if (!item) return null;
    return { ...item, url: getUrl(item.url) };
  }).filter(Boolean) as NavItem[];

    return (
       <Sidebar 
         collapsible={isMobile ? "offcanvas" : "icon"}
         className="border-r-0 bg-slate-900 transition-colors duration-300"
       >
        <SidebarHeader className="bg-slate-900 px-3 py-4 sm:px-4 sm:py-5 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-3">
          <div className="relative flex w-full items-center justify-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <NavLink
                    to="/admin"
                    className="flex items-center justify-center group-data-[collapsible=icon]:hidden"
                  >
                    {!logoError ? (
                      <img
                        src={logoSeuGenioFull}
                        alt="Seu Gênio"
                        className="h-12 w-auto max-w-[144px] object-contain xs:h-14 xs:max-w-[168px] sm:h-16 sm:max-w-[192px] md:h-20 md:max-w-[240px] lg:h-24 lg:max-w-[288px] xl:h-28 xl:max-w-[336px]"
                        onError={() => setLogoError(true)}
                      />
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Seu Gênio</p>
                      </div>
                    )}
                  </NavLink>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="bg-slate-800 border-slate-700 text-white">
                  <p>Seu Gênio</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <button
              onClick={toggleSidebar}
              className="absolute right-0 top-1/2 -translate-y-1/2 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white group-data-[collapsible=icon]:static group-data-[collapsible=icon]:translate-y-0"
              title="Recolher Menu"
            >
              {state === "expanded" ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </div>
        </SidebarHeader>

       <SidebarContent className="scrollbar-hide bg-slate-900 px-3 py-4 group-data-[collapsible=icon]:px-1.5">
        {/* Favoritos / Pinados */}
          <div className="mb-2">
          <div className="mb-2 flex items-center gap-1.5 px-3 group-data-[collapsible=icon]:hidden">
            <Pin className="h-3 w-3 fill-primary text-primary" />
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Favoritos</h3>
          </div>
          <div className="space-y-0.5">
            {pinnedNavItems.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs italic text-slate-500 group-data-[collapsible=icon]:hidden">
                <PinOff className="h-3 w-3" />
                Fixe itens importantes aqui
              </div>
            ) : (
              pinnedNavItems.map((item) => (
                <NavRow
                  key={"fav-" + item.url}
                  item={item}
                  isPinned
                  onTogglePin={() => {
                    // We need the original /admin URL to toggle the pin in storage
                    const originalUrl = item.url.startsWith(`/${slug}/editar`) 
                      ? item.url.replace(`/${slug}/editar`, "/admin").replace("//", "/")
                      : item.url;
                    toggle(originalUrl);
                  }}
                  badge={getBadge(item.url.startsWith(`/${slug}/editar`) ? item.url.replace(`/${slug}/editar`, "/admin").replace("//", "/") : item.url, newOrdersCount, pendingCalls)}
                  compact
                />
              ))
            )}
          </div>
        </div>

        <div className="my-3 h-px bg-slate-800 group-data-[collapsible=icon]:hidden" />

        {/* Itens principais */}
        <div className="mb-2 space-y-0.5">
          {TOP_ITEMS.map((item) => {
            const adjustedItem = { ...item, url: getUrl(item.url) };
            return (
              <NavRow
                key={adjustedItem.url}
                item={adjustedItem}
                isPinned={isPinned(item.url)}
                onTogglePin={toggle}
                badge={getBadge(item.url, newOrdersCount, pendingCalls)}
              />
            );
          })}
        </div>

        <div className="my-3 h-px bg-slate-800 group-data-[collapsible=icon]:hidden" />

        {/* Grupos com flyout */}
        <div className="space-y-0.5">
          {GROUPS.map((group) => {
            const adjustedGroup = {
              ...group,
              items: group.items.map(item => ({ ...item, url: getUrl(item.url) }))
            };
            return (
              <GroupRow
                key={group.title}
                group={adjustedGroup}
                sidebarPinned={sidebarPinned}
                isPinned={(url) => {
                  const originalUrl = url.startsWith(`/${slug}/editar`) 
                    ? url.replace(`/${slug}/editar`, "/admin").replace("//", "/")
                    : url;
                  return isPinned(originalUrl);
                }}
                togglePin={(url) => {
                  const originalUrl = url.startsWith(`/${slug}/editar`) 
                    ? url.replace(`/${slug}/editar`, "/admin").replace("//", "/")
                    : url;
                  toggle(originalUrl);
                }}
                newOrders={newOrdersCount}
                pendingCalls={pendingCalls}
              />
            );
          })}
        </div>

        {isAdmin && (
          <>
            <div className="my-3 h-px bg-slate-800 group-data-[collapsible=icon]:hidden" />
            <a
              href="/superadmin"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-all hover:bg-white/5 hover:text-white group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            >
              <Shield className="h-4 w-4 text-amber-400" />
              <span className="group-data-[collapsible=icon]:hidden">Super Admin</span>
            </a>
            <div className="mt-3 flex justify-center transition-all duration-300 ease-in-out group-data-[collapsible=icon]:mt-2">
              <img
                src={genioMascote}
                alt="Gênio"
                className="h-12 w-auto max-w-[48px] object-contain opacity-90 transition-all duration-300 ease-in-out hover:scale-105 sm:h-14 sm:max-w-[56px] lg:h-16 lg:max-w-[64px] group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:max-w-[32px]"
              />
            </div>
          </>
        )}
      </SidebarContent>

        <SidebarFooter className="space-y-4 border-t border-slate-800 bg-slate-900 p-3 group-data-[collapsible=icon]:hidden sm:p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          className="hidden md:flex w-full items-center gap-2 justify-start hover:bg-white/5 text-slate-400 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <ChevronLeft className={`h-4 w-4 transition-transform duration-300 ${state === "collapsed" ? "rotate-180" : ""}`} />
          <span className="text-xs font-semibold group-data-[collapsible=icon]:hidden">Recolher Menu</span>
        </Button>

        <div className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center">
          {!footerLogoError ? (
            <img 
              src={logoSeuGenio} 
              alt="Logo" 
              className="h-8 w-8 shrink-0 rounded-lg bg-white p-1 ring-1 ring-slate-700" 
              onError={() => setFooterLogoError(true)}
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 ring-1 ring-slate-700">
              <span className="text-[10px] font-bold text-primary">SG</span>
            </div>
          )}
            <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
             <p className="truncate text-xs font-bold text-white dark:text-white light:text-slate-900 uppercase tracking-wider">{storeName || "DeliveryApp"}</p>
             <p className="text-[10px] text-slate-500 font-medium">Gestão Seu Gênio</p>
           </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
