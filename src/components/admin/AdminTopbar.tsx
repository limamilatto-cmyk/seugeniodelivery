import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  SidebarTrigger 
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Bell, 
  CreditCard, 
  BookOpen, 
  LogOut, 
  Shield, 
  User
} from "lucide-react";
import { PrinterStatus } from "./PrinterStatus";
import { Switch } from "@/components/ui/switch";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import React from "react";

// Map paths to friendly names
const routeMap: Record<string, string> = {
  admin: "Dashboard",
  pdv: "PDV",
  pedidos: "Pedidos",
  produtos: "Editor de Produtos",
  categorias: "Categorias",
  mesas: "Mesas",
  estoque: "Estoque",
  ingredientes: "Ingredientes",
  financeiro: "Financeiro",
  caixa: "Caixa",
  pagamentos: "Pagamentos",
  taxas: "Taxas de Entrega",
  motoboys: "Motoboys",
  cupons: "Cupons",
  fidelidade: "Fidelidade",
  marketing: "Marketing",
  relatorios: "Relatórios",
  integracoes: "Integrações",
  impressora: "Impressora",
  configuracoes: "Configurações",
};

interface AdminTopbarProps {
  store: any;
  isOverride: boolean;
  clearOverride: () => void;
  toggleStoreActive: () => void;
  handleLogout: () => void;
  pendingCalls: any[];
}

export function AdminTopbar({ 
  store, 
  isOverride, 
  clearOverride, 
  toggleStoreActive, 
  handleLogout,
  pendingCalls
}: AdminTopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathnames = location.pathname.split("/").filter((x) => x);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="-ml-1" />
        <div className="hidden h-6 w-px bg-border md:block" />
        
        <Breadcrumb className="hidden md:block">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/admin">Início</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {pathnames.slice(1).map((value, index) => {
              const last = index === pathnames.slice(1).length - 1;
              const to = `/${pathnames.slice(0, index + 2).join("/")}`;
              const name = routeMap[value] || value;

              return (
                <React.Fragment key={to}>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    {last ? (
                      <BreadcrumbPage>{name}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link to={to}>{name}</Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 max-w-md">
        <div className="relative w-full group">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            type="search"
            placeholder="Buscar..."
            className="w-full bg-secondary/50 pl-10 transition-all focus:bg-background h-9 rounded-full border-none ring-1 ring-border/50 focus:ring-primary/50"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {pendingCalls.length > 0 && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/admin/mesas")}
            className="relative h-9 w-9 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 animate-pulse"
          >
            {pendingCalls[0].type === "payment" ? (
              <CreditCard className="h-4 w-4" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
              {pendingCalls.length}
            </span>
          </Button>
        )}

        <div className="hidden items-center gap-4 lg:flex">
          <PrinterStatus />
          {store && (
            <div className="flex items-center gap-2 rounded-full border bg-secondary/30 px-3 py-1 ring-1 ring-border/50">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${store.is_active ? "text-emerald-600" : "text-muted-foreground"}`}>
                {store.is_active ? "Online" : "Offline"}
              </span>
              <Switch
                checked={store.is_active}
                onCheckedChange={toggleStoreActive}
                className="scale-75 data-[state=checked]:bg-emerald-500"
              />
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-border hidden sm:block" />

        <Button 
          variant="outline" 
          size="sm" 
          className="hidden xs:flex h-8 rounded-full gap-2 border-orange-200 bg-orange-50/50 hover:bg-orange-100/50 transition-all hover:scale-105" 
          asChild
        >
          <Link to={`/${store?.slug}`} target="_blank">
            <BookOpen className="h-3.5 w-3.5 text-orange-500" />
            <span className="text-xs font-bold text-orange-700">PDV</span>
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full hover:bg-secondary/80">
              <Avatar className="h-9 w-9 border-2 border-background ring-2 ring-border/50">
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-[10px] uppercase">
                  {store?.name?.substring(0, 2) || "SG"}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64 mt-2 shadow-xl border-border/50" align="end" forceMount>
            <DropdownMenuLabel className="font-normal p-4">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-bold leading-none">{store?.name}</p>
                <p className="text-[11px] font-medium leading-none text-muted-foreground mt-1">
                  seugenio.com/{store?.slug}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/admin/configuracoes")} className="p-2.5 cursor-pointer">
              <User className="mr-3 h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Perfil & Loja</span>
            </DropdownMenuItem>
            {isOverride && (
              <DropdownMenuItem onClick={clearOverride} className="p-2.5 cursor-pointer text-primary bg-primary/5">
                <Shield className="mr-3 h-4 w-4" />
                <span className="font-bold">Sair do Super Admin</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="p-2.5 cursor-pointer text-destructive focus:bg-destructive/5 focus:text-destructive">
              <LogOut className="mr-3 h-4 w-4" />
              <span className="font-bold">Sair do Sistema</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}