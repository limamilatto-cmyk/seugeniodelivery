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

      // Aggregate top products from order items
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
    novo: "bg-blue-100 text-blue-800", preparando: "bg-yellow-100 text-yellow-800",
    saiu_entrega: "bg-primary/10 text-primary", entregue: "bg-green-100 text-green-800",
    cancelado: "bg-destructive/10 text-destructive", finalizado: "bg-green-100 text-green-800",
  };

  const statCards = [
    { label: "Pedidos Hoje", value: String(stats.ordersToday), icon: ClipboardList },
    { label: "Faturamento Hoje", value: formatCurrency(stats.revenueToday), icon: TrendingUp },
    { label: "Produtos Ativos", value: String(stats.activeProducts), icon: Package },
    { label: "Total de Pedidos", value: String(stats.totalOrders), icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Visão geral do seu negócio</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-display">
                {loading ? (
                  <div className="h-8 w-20 animate-pulse rounded bg-muted" />
                ) : (
                  stat.value
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Pedidos Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="text-muted-foreground">Nenhum pedido recente</p>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">#{order.order_number} — {order.customer_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className={`text-xs ${STATUS_COLORS[order.status] || ""}`}>
                        {STATUS_LABELS[order.status] || order.status}
                      </Badge>
                      <span className="text-sm font-semibold">{formatCurrency(Number(order.total))}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Produtos Mais Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-muted-foreground">Sem dados disponíveis</p>
            ) : (
              <div className="space-y-3">
                {topProducts.map((product, i) => (
                  <div key={product.name} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{product.emoji}</span>
                      <div>
                        <p className="text-sm font-medium">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.qty} vendido{product.qty !== 1 ? "s" : ""}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold">{formatCurrency(product.revenue)}</span>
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