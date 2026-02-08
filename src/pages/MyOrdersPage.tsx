import { useNavigate } from "react-router-dom";
import { useStore } from "@/contexts/StoreContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Clock,
  ChefHat,
  Truck,
  PackageCheck,
  XCircle,
  ShoppingBag,
  RotateCcw,
  Home,
  Eye,
} from "lucide-react";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types/delivery";
import type { OrderStatus } from "@/types/delivery";

const STATUS_ICONS: Record<OrderStatus, React.ReactNode> = {
  novo: <Clock className="h-4 w-4" />,
  preparando: <ChefHat className="h-4 w-4" />,
  saiu_entrega: <Truck className="h-4 w-4" />,
  entregue: <PackageCheck className="h-4 w-4" />,
  cancelado: <XCircle className="h-4 w-4" />,
};

export default function MyOrdersPage() {
  const navigate = useNavigate();
  const { orders } = useStore();

  // Filter only store orders (customer-facing)
  const myOrders = orders
    .filter((o) => o.origin === "loja")
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const activeOrders = myOrders.filter((o) => !["entregue", "cancelado"].includes(o.status));
  const pastOrders = myOrders.filter((o) => ["entregue", "cancelado"].includes(o.status));

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="font-display text-lg font-bold">Meus Pedidos</span>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        {myOrders.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center space-y-4">
              <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
              <h2 className="font-display text-xl font-bold">Nenhum pedido ainda</h2>
              <p className="text-muted-foreground">Faça seu primeiro pedido e acompanhe aqui.</p>
              <Button onClick={() => navigate("/")}>Ver Cardápio</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Active orders */}
            {activeOrders.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-base font-bold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" /> Em Andamento
                </h2>
                {activeOrders.map((order) => (
                  <Card
                    key={order.id}
                    className="cursor-pointer border-primary/30 transition-shadow hover:shadow-md"
                    onClick={() => navigate(`/acompanhar/${order.id}`)}
                  >
                    <CardContent className="py-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold">#{order.number}</span>
                          <Badge className={ORDER_STATUS_COLORS[order.status]}>
                            {STATUS_ICONS[order.status]}
                            <span className="ml-1">{ORDER_STATUS_LABELS[order.status]}</span>
                          </Badge>
                        </div>
                        <span className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {order.items.map((i) => `${i.qty}x ${i.product.name}`).join(", ")}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-primary">R$ {order.total.toFixed(2)}</span>
                        <Button size="sm" variant="outline" className="gap-1">
                          <Eye className="h-3.5 w-3.5" /> Acompanhar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Past orders */}
            {pastOrders.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-base font-bold flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-muted-foreground" /> Anteriores
                </h2>
                {pastOrders.map((order) => (
                  <Card
                    key={order.id}
                    className="cursor-pointer transition-shadow hover:shadow-md"
                    onClick={() => navigate(`/acompanhar/${order.id}`)}
                  >
                    <CardContent className="py-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold">#{order.number}</span>
                          <Badge variant={order.status === "cancelado" ? "destructive" : "secondary"}>
                            {STATUS_ICONS[order.status]}
                            <span className="ml-1">{ORDER_STATUS_LABELS[order.status]}</span>
                          </Badge>
                        </div>
                        <span className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {order.items.map((i) => `${i.qty}x ${i.product.name}`).join(", ")}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold">R$ {order.total.toFixed(2)}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="gap-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Navigate to store with items to re-add
                            navigate("/");
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Repetir
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        <Button variant="outline" className="w-full h-12 rounded-xl" onClick={() => navigate("/")}>
          <Home className="mr-2 h-4 w-4" /> Voltar ao Cardápio
        </Button>
      </div>
    </div>
  );
}
