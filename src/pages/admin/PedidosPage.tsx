import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronRight, Clock, MapPin, Phone, User, Package } from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import {
  type Order,
  type OrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
} from "@/types/delivery";

const KANBAN_COLUMNS: OrderStatus[] = ["novo", "preparando", "saiu_entrega", "entregue"];

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  novo: "preparando",
  preparando: "saiu_entrega",
  saiu_entrega: "entregue",
};

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h`;
}

export default function PedidosPage() {
  const { orders, updateOrderStatus } = useStore();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("todos");

  const filteredOrders = filterStatus === "todos"
    ? orders
    : orders.filter((o) => o.status === filterStatus);

  const ordersByStatus = KANBAN_COLUMNS.reduce((acc, status) => {
    acc[status] = filteredOrders.filter((o) => o.status === status);
    return acc;
  }, {} as Record<OrderStatus, Order[]>);

  const handleAdvanceStatus = (order: Order) => {
    const next = NEXT_STATUS[order.status];
    if (next) {
      updateOrderStatus(order.id, next);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Pedidos</h1>
          <p className="text-muted-foreground">
            {orders.filter((o) => o.status === "novo").length} novos •{" "}
            {orders.filter((o) => o.status === "preparando").length} preparando •{" "}
            {orders.filter((o) => o.status === "saiu_entrega").length} em entrega
          </p>
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filtrar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            {KANBAN_COLUMNS.map((s) => (
              <SelectItem key={s} value={s}>{ORDER_STATUS_LABELS[s]}</SelectItem>
            ))}
            <SelectItem value="cancelado">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Kanban Board */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KANBAN_COLUMNS.map((status) => (
          <div key={status} className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge className={ORDER_STATUS_COLORS[status]}>
                {ORDER_STATUS_LABELS[status]}
              </Badge>
              <span className="text-sm text-muted-foreground">
                ({ordersByStatus[status].length})
              </span>
            </div>

            <div className="space-y-2 min-h-[200px]">
              {ordersByStatus[status].map((order) => (
                <Card
                  key={order.id}
                  className="cursor-pointer transition-all hover:shadow-md hover:border-primary/20"
                  onClick={() => setSelectedOrder(order)}
                >
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm">#{order.number}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {timeAgo(order.createdAt)}
                      </span>
                    </div>

                    <div className="text-sm font-medium">{order.customer}</div>

                    <div className="text-xs text-muted-foreground">
                      {order.items.map((i) => `${i.qty}× ${i.product.name}`).join(", ")}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-display font-bold text-primary">
                        R$ {order.total.toFixed(2)}
                      </span>
                      {NEXT_STATUS[order.status] && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAdvanceStatus(order);
                          }}
                        >
                          {ORDER_STATUS_LABELS[NEXT_STATUS[order.status]!]}
                          <ChevronRight className="ml-1 h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}

              {ordersByStatus[status].length === 0 && (
                <div className="flex items-center justify-center h-24 rounded-lg border-2 border-dashed text-sm text-muted-foreground">
                  Nenhum pedido
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Order Detail Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-lg">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display flex items-center gap-2">
                  Pedido #{selectedOrder.number}
                  <Badge className={ORDER_STATUS_COLORS[selectedOrder.status]}>
                    {ORDER_STATUS_LABELS[selectedOrder.status]}
                  </Badge>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                {/* Customer info */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{selectedOrder.customer}</span>
                  </div>
                  {selectedOrder.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedOrder.phone}</span>
                    </div>
                  )}
                  {selectedOrder.address && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedOrder.address}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedOrder.createdAt.toLocaleTimeString("pt-BR")}</span>
                    <Badge variant="outline" className="text-xs">{selectedOrder.origin}</Badge>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-2">
                  <h4 className="font-display font-semibold flex items-center gap-2">
                    <Package className="h-4 w-4" /> Itens
                  </h4>
                  <div className="rounded-lg border divide-y">
                    {selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 text-sm">
                        <div className="flex items-center gap-2">
                          <span>{item.product.emoji}</span>
                          <span>{item.qty}× {item.product.name}</span>
                        </div>
                        <span className="font-medium">R$ {(item.product.price * item.qty).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="space-y-1 border-t pt-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>R$ {selectedOrder.subtotal.toFixed(2)}</span>
                  </div>
                  {selectedOrder.deliveryFee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Taxa de entrega</span>
                      <span>R$ {selectedOrder.deliveryFee.toFixed(2)}</span>
                    </div>
                  )}
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Desconto</span>
                      <span className="text-success">-R$ {selectedOrder.discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-display font-bold text-lg pt-1">
                    <span>Total</span>
                    <span className="text-primary">R$ {selectedOrder.total.toFixed(2)}</span>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Observações</p>
                    <p className="text-sm">{selectedOrder.notes}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  {NEXT_STATUS[selectedOrder.status] && (
                    <Button
                      className="flex-1"
                      onClick={() => {
                        handleAdvanceStatus(selectedOrder);
                        setSelectedOrder({
                          ...selectedOrder,
                          status: NEXT_STATUS[selectedOrder.status]!,
                          updatedAt: new Date(),
                        });
                      }}
                    >
                      Avançar para {ORDER_STATUS_LABELS[NEXT_STATUS[selectedOrder.status]!]}
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  )}
                  {selectedOrder.status !== "cancelado" && selectedOrder.status !== "entregue" && (
                    <Button
                      variant="destructive"
                      onClick={() => {
                        updateOrderStatus(selectedOrder.id, "cancelado");
                        setSelectedOrder({ ...selectedOrder, status: "cancelado" });
                      }}
                    >
                      Cancelar
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
