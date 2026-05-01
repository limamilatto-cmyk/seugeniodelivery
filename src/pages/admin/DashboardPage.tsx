import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ClipboardList, TrendingUp, Package, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface DashboardStats {
  ordersToday: number;
  revenueToday: number;
  activeProducts: number;
  totalOrders: number;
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

  useEffect(() => {
    if (!store) {
      setLoading(false);
      return;
    }

    const fetchStats = async () => {
      setLoading(true);

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [productsRes, totalOrdersRes, todayOrdersRes] = await Promise.all([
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
      ]);

      const todayOrders = todayOrdersRes.data || [];
      const revenueToday = todayOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

      setStats({
        ordersToday: todayOrders.length,
        revenueToday,
        activeProducts: productsRes.count || 0,
        totalOrders: totalOrdersRes.count || 0,
      });
      setLoading(false);
    };

    fetchStats();
  }, [store]);

  const formatCurrency = (value: number) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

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
            <p className="text-muted-foreground">Nenhum pedido recente</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Produtos Mais Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Sem dados disponíveis</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}