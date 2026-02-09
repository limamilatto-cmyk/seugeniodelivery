import { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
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
import { ChevronRight, Clock, MapPin, Phone, User, Package, RefreshCw, Printer, Bike, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useThermalPrinter, type OrderToPrint } from "@/hooks/useThermalPrinter";
import {
  type OrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
} from "@/types/delivery";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface StoreMotoboy {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
}

interface StoreOrder {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  items: any[];
  status: string;
  origin: string;
  payment_method: string | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  motoboy_id: string | null;
}

const KANBAN_COLUMNS: OrderStatus[] = ["novo", "preparando", "saiu_entrega", "entregue"];

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  novo: "preparando",
  preparando: "saiu_entrega",
  saiu_entrega: "entregue",
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h`;
}

export default function PedidosPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const printer = useThermalPrinter();
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [motoboys, setMotoboys] = useState<StoreMotoboy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("todos");
  const [autoPrint, setAutoPrint] = useState(() => {
    try { return localStorage.getItem("autoPrint") === "true"; } catch { return false; }
  });
  const autoPrintRef = useRef(autoPrint);
  const printerRef = useRef(printer);

  useEffect(() => {
    autoPrintRef.current = autoPrint;
    localStorage.setItem("autoPrint", String(autoPrint));
  }, [autoPrint]);

  useEffect(() => {
    printerRef.current = printer;
  }, [printer]);

  // Fetch motoboys
  useEffect(() => {
    if (!store) return;
    const fetchMotoboys = async () => {
      const { data } = await supabase
        .from("store_motoboys")
        .select("id, name, phone, vehicle")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("name");
      setMotoboys((data || []) as StoreMotoboy[]);
    };
    fetchMotoboys();
  }, [store]);

  const fetchOrders = useCallback(async () => {
    if (!store) return;
    const { data, error } = await supabase
      .from("store_orders")
      .select("*")
      .eq("store_id", store.id)
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Erro ao carregar pedidos", description: error.message, variant: "destructive" });
    } else {
      setOrders((data || []) as StoreOrder[]);
    }
    setLoading(false);
  }, [store, toast]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Auto-print a new order
  const autoPrintOrder = useCallback(async (newOrder: StoreOrder) => {
    const p = printerRef.current;
    if (!p.connected) return;

    const orderToPrint: OrderToPrint = {
      orderNumber: newOrder.order_number,
      customerName: newOrder.customer_name,
      customerPhone: newOrder.customer_phone || undefined,
      items: (newOrder.items as any[]).map((i: any) => {
        let itemName = i.name;
        const addonsText = (i.addons || [])
          .map((a: any) => `  + ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`)
          .join("\n");
        if (addonsText) itemName += "\n" + addonsText;
        return { name: itemName, qty: i.qty, price: i.price };
      }),
      subtotal: newOrder.subtotal,
      deliveryFee: newOrder.delivery_fee,
      discount: newOrder.discount,
      total: newOrder.total,
      paymentMethod: newOrder.payment_method || undefined,
      notes: newOrder.notes || undefined,
      origin: newOrder.origin,
      storeName: store?.name,
    };

    const success = await p.printOrder(orderToPrint);
    if (success) {
      toast({ title: "🖨️ Impressão automática", description: `Pedido #${newOrder.order_number} impresso.` });
    }
  }, [store?.name, toast]);

  // Realtime subscription for new/updated orders
  useEffect(() => {
    if (!store) return;

    const channel = supabase
      .channel(`admin-orders-${store.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "store_orders",
          filter: `store_id=eq.${store.id}`,
        },
        (payload) => {
          const newOrder = payload.new as StoreOrder;
          fetchOrders();
          // Auto-print if enabled
          if (autoPrintRef.current) {
            autoPrintOrder(newOrder);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "store_orders",
          filter: `store_id=eq.${store.id}`,
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [store, fetchOrders, autoPrintOrder]);

  const handleAdvanceStatus = async (order: StoreOrder) => {
    const next = NEXT_STATUS[order.status as OrderStatus];
    if (!next) return;

    const { error } = await supabase
      .from("store_orders")
      .update({ status: next })
      .eq("id", order.id);

    if (error) {
      toast({ title: "Erro ao atualizar status", description: error.message, variant: "destructive" });
    } else {
      // Update local state immediately
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: next } : o))
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({ ...order, status: next });
      }
    }
  };

  const handleCancelOrder = async (order: StoreOrder) => {
    const { error } = await supabase
      .from("store_orders")
      .update({ status: "cancelado" })
      .eq("id", order.id);

    if (error) {
      toast({ title: "Erro ao cancelar", description: error.message, variant: "destructive" });
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: "cancelado" } : o))
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({ ...order, status: "cancelado" });
      }
    }
  };

  const handlePrintOrder = async (order: StoreOrder) => {
    if (!printer.connected) {
      await printer.connect();
      // Wait briefly for connection to establish
      await new Promise((r) => setTimeout(r, 500));
    }

    if (!printer.connected) {
      toast({ title: "Impressora não conectada", description: "Conecte uma impressora térmica primeiro.", variant: "destructive" });
      return;
    }

    const orderToPrint: OrderToPrint = {
      orderNumber: order.order_number,
      customerName: order.customer_name,
      customerPhone: order.customer_phone || undefined,
      items: (order.items as any[]).map((i: any) => {
        let itemName = i.name;
        const addonsText = (i.addons || [])
          .map((a: any) => `  + ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`)
          .join("\n");
        if (addonsText) itemName += "\n" + addonsText;
        return { name: itemName, qty: i.qty, price: i.price };
      }),
      subtotal: order.subtotal,
      deliveryFee: order.delivery_fee,
      discount: order.discount,
      total: order.total,
      paymentMethod: order.payment_method || undefined,
      notes: order.notes || undefined,
      origin: order.origin,
      storeName: store?.name,
    };

    const success = await printer.printOrder(orderToPrint);
    if (success) {
      toast({ title: "Impresso!", description: `Pedido #${order.order_number} enviado para a impressora.` });
    }
  };

  const handleAssignMotoboy = async (orderId: string, motoboyId: string | null) => {
    const { error } = await supabase
      .from("store_orders")
      .update({ motoboy_id: motoboyId })
      .eq("id", orderId);

    if (error) {
      toast({ title: "Erro ao atribuir motoboy", description: error.message, variant: "destructive" });
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, motoboy_id: motoboyId } : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => prev ? { ...prev, motoboy_id: motoboyId } : null);
      }
      const mb = motoboys.find((m) => m.id === motoboyId);
      toast({ title: mb ? `Motoboy ${mb.name} atribuído!` : "Motoboy removido do pedido" });
    }
  };

  const handleSendWhatsApp = (order: StoreOrder) => {
    const motoboy = motoboys.find((m) => m.id === order.motoboy_id);
    if (!motoboy) {
      toast({ title: "Selecione um motoboy primeiro", variant: "destructive" });
      return;
    }

    const itemsList = (order.items as any[])
      .map((i: any) => {
        let line = `${i.qty}× ${i.name}`;
        if (i.addons && i.addons.length > 0) {
          line += "\n" + i.addons.map((a: any) => `   + ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`).join("\n");
        }
        return line;
      })
      .join("\n");

    const message = `🛵 *PEDIDO #${order.order_number}*\n\n` +
      `👤 *Cliente:* ${order.customer_name}\n` +
      (order.customer_phone ? `📱 *Tel:* ${order.customer_phone}\n` : "") +
      (order.customer_address ? `📍 *Endereço:* ${order.customer_address}\n` : "") +
      `\n📦 *Itens:*\n${itemsList}\n` +
      `\n💰 *Total:* R$ ${order.total.toFixed(2)}` +
      (order.payment_method ? `\n💳 *Pagamento:* ${order.payment_method}` : "") +
      (order.notes ? `\n📝 *Obs:* ${order.notes}` : "");

    const phone = motoboy.phone.replace(/\D/g, "");
    const fullPhone = phone.startsWith("55") ? phone : `55${phone}`;
    const url = `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const filteredOrders = filterStatus === "todos"
    ? orders
    : orders.filter((o) => o.status === filterStatus);

  const ordersByStatus = KANBAN_COLUMNS.reduce((acc, status) => {
    acc[status] = filteredOrders.filter((o) => o.status === status);
    return acc;
  }, {} as Record<OrderStatus, StoreOrder[]>);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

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
        <div className="flex items-center gap-2 flex-wrap">
          {/* Auto-print toggle */}
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm cursor-pointer transition-colors ${
              autoPrint && printer.connected
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground"
            }`}
            onClick={async () => {
              if (!autoPrint && !printer.connected) {
                await printer.connect();
              }
              setAutoPrint(!autoPrint);
            }}
          >
            <Printer className="h-4 w-4" />
            <span className="hidden sm:inline">Auto-print</span>
            <div className={`h-2 w-2 rounded-full ${autoPrint && printer.connected ? "bg-primary animate-pulse" : "bg-muted-foreground/30"}`} />
          </div>
          <Button variant="outline" size="icon" onClick={fetchOrders}>
            <RefreshCw className="h-4 w-4" />
          </Button>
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
                      <span className="font-display font-bold text-sm">#{order.order_number}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {timeAgo(order.created_at)}
                      </span>
                    </div>

                    <div className="text-sm font-medium">{order.customer_name}</div>

                    <div className="text-xs text-muted-foreground line-clamp-1">
                      {(order.items as any[]).map((i: any) => `${i.qty}× ${i.name}`).join(", ")}
                    </div>

                    {order.motoboy_id && (() => {
                      const mb = motoboys.find((m) => m.id === order.motoboy_id);
                      return mb ? (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Bike className="h-3 w-3" />
                          <span>{mb.name}</span>
                        </div>
                      ) : null;
                    })()}

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-display font-bold text-primary">
                        R$ {order.total.toFixed(2)}
                      </span>
                      {NEXT_STATUS[order.status as OrderStatus] && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAdvanceStatus(order);
                          }}
                        >
                          {ORDER_STATUS_LABELS[NEXT_STATUS[order.status as OrderStatus]!]}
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
                  Pedido #{selectedOrder.order_number}
                  <Badge className={ORDER_STATUS_COLORS[selectedOrder.status as OrderStatus] || "bg-muted"}>
                    {ORDER_STATUS_LABELS[selectedOrder.status as OrderStatus] || selectedOrder.status}
                  </Badge>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                {/* Customer info */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{selectedOrder.customer_name}</span>
                  </div>
                  {selectedOrder.customer_phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedOrder.customer_phone}</span>
                    </div>
                  )}
                  {selectedOrder.customer_address && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedOrder.customer_address}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{new Date(selectedOrder.created_at).toLocaleTimeString("pt-BR")}</span>
                    <Badge variant="outline" className="text-xs">{selectedOrder.origin}</Badge>
                    {selectedOrder.payment_method && (
                      <Badge variant="outline" className="text-xs">{selectedOrder.payment_method}</Badge>
                    )}
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-2">
                  <h4 className="font-display font-semibold flex items-center gap-2">
                    <Package className="h-4 w-4" /> Itens
                  </h4>
                  <div className="rounded-lg border divide-y">
                    {(selectedOrder.items as any[]).map((item: any, idx: number) => (
                      <div key={idx} className="p-2.5 text-sm space-y-0.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span>{item.emoji || "🍽️"}</span>
                            <span>{item.qty}× {item.name}</span>
                          </div>
                          <span className="font-medium">R$ {(item.price * item.qty).toFixed(2)}</span>
                        </div>
                        {item.addons && item.addons.length > 0 && (
                          <div className="ml-8 space-y-0.5">
                            {item.addons.map((addon: any, aIdx: number) => (
                              <div key={aIdx} className="flex justify-between text-xs text-muted-foreground">
                                <span>+ {addon.name} {addon.qty > 1 ? `x${addon.qty}` : ""}</span>
                                {addon.price > 0 && <span>R$ {(addon.price * addon.qty).toFixed(2)}</span>}
                              </div>
                            ))}
                          </div>
                        )}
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
                  {selectedOrder.delivery_fee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Taxa de entrega</span>
                      <span>R$ {selectedOrder.delivery_fee.toFixed(2)}</span>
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

                {/* Motoboy */}
                <div className="space-y-2 border-t pt-3">
                  <h4 className="font-display font-semibold flex items-center gap-2 text-sm">
                    <Bike className="h-4 w-4" /> Motoboy
                  </h4>
                  <div className="flex items-center gap-2">
                    <Select
                      value={selectedOrder.motoboy_id || "none"}
                      onValueChange={(v) => handleAssignMotoboy(selectedOrder.id, v === "none" ? null : v)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Selecionar motoboy" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sem motoboy</SelectItem>
                        {motoboys.map((mb) => (
                          <SelectItem key={mb.id} value={mb.id}>
                            {mb.name} • {mb.phone}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="icon"
                      disabled={!selectedOrder.motoboy_id}
                      onClick={() => handleSendWhatsApp(selectedOrder)}
                      title="Enviar pedido no WhatsApp"
                      className="shrink-0"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                  </div>
                  {motoboys.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Nenhum motoboy cadastrado. Cadastre em Motoboys no menu lateral.
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => handlePrintOrder(selectedOrder)}
                  >
                    <Printer className="mr-1 h-4 w-4" />
                    Imprimir
                  </Button>
                  {NEXT_STATUS[selectedOrder.status as OrderStatus] && (
                    <Button
                      className="flex-1"
                      onClick={() => handleAdvanceStatus(selectedOrder)}
                    >
                      Avançar para {ORDER_STATUS_LABELS[NEXT_STATUS[selectedOrder.status as OrderStatus]!]}
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  )}
                  {selectedOrder.status !== "cancelado" && selectedOrder.status !== "entregue" && (
                    <Button
                      variant="destructive"
                      onClick={() => handleCancelOrder(selectedOrder)}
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
