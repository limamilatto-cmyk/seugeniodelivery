import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ClipboardList, TrendingUp, Package, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface DashboardStats {
  ordersToday: number;
  revenueToday: number;
  activeProducts: number;
  totalOrders: number;
}

interface RecentOrder {
  id: string;
  order_number: number;
  customer_name: string;
  total: number;
  status: string;
  origin: string;
  created_at: string;
}

interface TopProduct {
  name: string;
  emoji: string;
  qty: number;
  revenue: number;
}

const STAT_CARD_STYLES = [
  { gradient: "from-blue-500/10 via-blue-500/5 to-transparent", iconBg: "bg-gradient-to-br from-blue-500 to-blue-600", icon: ClipboardList },
  { gradient: "from-emerald-500/10 via-emerald-500/5 to-transparent", iconBg: "bg-gradient-to-br from-emerald-500 to-emerald-600", icon: TrendingUp },
  { gradient: "from-violet-500/10 via-violet-500/5 to-transparent", iconBg: "bg-gradient-to-br from-violet-500 to-violet-600", icon: Package },
  { gradient: "from-amber-500/10 via-amber-500/5 to-transparent", iconBg: "bg-gradient-to-br from-amber-500 to-amber-600", icon: Users },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export default function DashboardPage() {
  const { store } = useOutletContext<{ store: CurrentStore | null }>();
  const [stats, setStats] = useState<DashboardStats>({
    ordersToday: 0,
    revenueToday: 0,
    activeProducts: 0,
    totalOrders: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);

  useEffect(() => {
    if (!store) {
      setLoading(false);
      return;
    }

    const fetchStats = async () => {
      setLoading(true);

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [productsRes, totalOrdersRes, todayOrdersRes, recentRes, allOrdersItemsRes] = await Promise.all([
        supabase
          .from("store_products")
          .select("id", { count: "exact", head: true })
          .eq("store_id", store.id)
          .eq("is_active", true),
        supabase
          .from("store_orders")
          .select("id", { count: "exact", head: true })
          .eq("store_id", store.id),
        supabase
          .from("store_orders")
          .select("total")
          .eq("store_id", store.id)
          .gte("created_at", todayStart.toISOString()),
        supabase
          .from("store_orders")
          .select("id, order_number, customer_name, total, status, origin, created_at")
          .eq("store_id", store.id)
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("store_orders")
          .select("items")
          .eq("store_id", store.id)
          .neq("status", "cancelado"),
      ]);

      const todayOrders = todayOrdersRes.data || [];
      const revenueToday = todayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

      const productMap = new Map<string, { emoji: string; qty: number; revenue: number }>();
      for (const row of allOrdersItemsRes.data || []) {
        const items = Array.isArray(row.items) ? row.items : [];
        for (const item of items as Array<{ name?: string; product_name?: string; emoji?: string; qty?: number; quantity?: number; price?: number; unit_price?: number }>) {
          const name = item.name || item.product_name || "Produto";
          const qty = Number(item.qty || item.quantity || 1);
          const price = Number(item.price || item.unit_price || 0);
          const existing = productMap.get(name);
          if (existing) {
            existing.qty += qty;
            existing.revenue += price * qty;
          } else {
            productMap.set(name, { emoji: (item.emoji as string) || "🍽️", qty, revenue: price * qty });
          }
        }
      }
      const sorted = Array.from(productMap.entries())
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5);
      setTopProducts(sorted);

      setStats({
        ordersToday: todayOrders.length,
        revenueToday,
        activeProducts: productsRes.count || 0,
        totalOrders: totalOrdersRes.count || 0,
      });
      setRecentOrders((recentRes.data as RecentOrder[]) || []);
      setLoading(false);
    };

    fetchStats();
  }, [store]);

  const formatCurrency = (value: number) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const STATUS_LABELS: Record<string, string> = {
    novo: "Novo", preparando: "Preparando", saiu_entrega: "Saiu p/ Entrega",
    entregue: "Entregue", cancelado: "Cancelado", finalizado: "Finalizado",
  };

  const STATUS_COLORS: Record<string, string> = {
    novo: "bg-blue-100 text-blue-800 border-blue-200",
    preparando: "bg-yellow-100 text-yellow-800 border-yellow-200",
    saiu_entrega: "bg-primary/10 text-primary border-primary/20",
    entregue: "bg-green-100 text-green-800 border-green-200",
    cancelado: "bg-destructive/10 text-destructive border-destructive/20",
    finalizado: "bg-green-100 text-green-800 border-green-200",
  };

  const statCards = [
    { label: "Pedidos Hoje", value: String(stats.ordersToday), styleIdx: 0 },
    { label: "Faturamento Hoje", value: formatCurrency(stats.revenueToday), styleIdx: 1 },
    { label: "Produtos Ativos", value: String(stats.activeProducts), styleIdx: 2 },
    { label: "Total de Pedidos", value: String(stats.totalOrders), styleIdx: 3 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground tracking-tight">
          {getGreeting()}{store?.name ? `, ${store.name}` : ""} 👋
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Aqui está o resumo do seu negócio</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const style = STAT_CARD_STYLES[stat.styleIdx];
          return (
            <Card
              key={stat.label}
              className={`relative overflow-hidden rounded-[10px] border border-border/60 bg-gradient-to-br ${style.gradient} shadow-none transition-all duration-200 hover:shadow-md hover:border-border hover:-translate-y-0.5`}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-[13px] font-medium text-muted-foreground">{stat.label}</CardTitle>
                <div className={`flex h-8 w-8 items-center justify-center rounded-[8px] ${style.iconBg} shadow-sm`}>
                  <style.icon className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-display text-foreground tracking-tight">
                  {loading ? (
                    <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
                  ) : (
                    stat.value
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-[10px] border border-border/60 shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-[15px] font-semibold tracking-tight">Pedidos Recentes</CardTitle>
              <Badge variant="secondary" className="text-[10px] font-medium rounded-md">{recentOrders.length} últimos</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="text-muted-foreground text-sm py-8 text-center">Nenhum pedido recente</p>
            ) : (
              <div className="space-y-0.5">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/50">
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-medium">#{order.order_number} — {order.customer_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(order.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`text-[10px] border rounded-md ${STATUS_COLORS[order.status] || ""}`}>
                        {STATUS_LABELS[order.status] || order.status}
                      </Badge>
                      <span className="text-[13px] font-semibold min-w-[70px] text-right">{formatCurrency(Number(order.total))}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="rounded-[10px] border border-border/60 shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-[15px] font-semibold tracking-tight">Produtos Mais Vendidos</CardTitle>
              <Badge variant="secondary" className="text-[10px] font-medium rounded-md">Top {topProducts.length}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-muted-foreground text-sm py-8 text-center">Sem dados disponíveis</p>
            ) : (
              <div className="space-y-0.5">
                {topProducts.map((product) => (
                  <div key={product.name} className="flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/50">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-muted/80 text-base">{product.emoji}</span>
                      <div>
                        <p className="text-[13px] font-medium">{product.name}</p>
                        <p className="text-[11px] text-muted-foreground">{product.qty} vendido{product.qty !== 1 ? "s" : ""}</p>
                      </div>
                    </div>
                    <span className="text-[13px] font-semibold">{formatCurrency(product.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
