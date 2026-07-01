import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Search, RefreshCw, Printer, User, ChevronLeft, ChevronRight, History, ShoppingBag, Users, CalendarIcon, X, Download, Clock, Check, Bell, BellOff, Volume2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useThermalPrinter, type OrderToPrint } from "@/hooks/useThermalPrinter";
import type { OrderStatus } from "@/types/delivery";
import {
  playOrderNotificationSound,
  startAlertLoop,
  stopAlertLoop,
  getAlertSound,
  setAlertSound,
  previewAlertSound,
  getAlertVolume,
  setAlertVolume,
  type AlertSoundId,
} from "@/utils/notificationSound";
import { ORDER_STATUS_LABELS } from "@/types/delivery";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import { OrderStatusFilters } from "@/components/admin/orders/OrderStatusFilters";
import { OrderListItem } from "@/components/admin/orders/OrderListItem";
import { OrderDetailPanel } from "@/components/admin/orders/OrderDetailPanel";
import { CustomerListPanel } from "@/components/admin/orders/CustomerListPanel";
import { OrderEditDialog } from "@/components/admin/orders/OrderEditDialog";
import { OrderAddItemsDialog } from "@/components/admin/orders/OrderAddItemsDialog";
import { AllOrdersDialog } from "@/components/admin/orders/AllOrdersDialog";
import { parsePrepTimes, encodePrepTimes } from "@/utils/prepTimes";
import { buildOrderCounterConfig } from "@/utils/orderCounter";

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

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  novo: "preparando",
  preparando: "saiu_entrega",
  saiu_entrega: "entregue",
};

const ORIGIN_LABELS: Record<string, string> = {
  loja: "Loja",
  mesa: "Mesa",
  pdv: "PDV",
  telefone: "Telefone",
  whatsapp: "WhatsApp",
};

 export default function PedidosPage() {
   const { store, refetch } = useOutletContext<{ store: CurrentStore; refetch: () => Promise<void> }>();
  const { toast } = useToast();
  const printer = useThermalPrinter();
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [motoboys, setMotoboys] = useState<StoreMotoboy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("todos");
  const [filterOrigin, setFilterOrigin] = useState<string>("todos");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"active" | "history" | "customers">("active");
  const [editingOrder, setEditingOrder] = useState<StoreOrder | null>(null);
  const [addingItemsOrder, setAddingItemsOrder] = useState<StoreOrder | null>(null);
  const [allOrdersOpen, setAllOrdersOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  // Fuso horário do sistema (Brasil). Garante que a virada do dia
  // aconteça à meia-noite em São Paulo, independente do fuso do navegador.
  const SYSTEM_TZ = "America/Sao_Paulo";

  const getTodayStartInTZ = (tz: string): number => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    // Momento atual expresso em SP como se fosse UTC:
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"));
    // Offset entre "agora em SP" e "agora real":
    const nowInTz = Date.UTC(
      get("year"), get("month") - 1, get("day"),
      get("hour"), get("minute"), get("second")
    );
    const offset = nowInTz - Date.now();
    return asUtc - offset;
  };

  const [todayStart, setTodayStart] = useState(() => getTodayStartInTZ(SYSTEM_TZ));

  // Auto-reset "active" view à meia-noite de São Paulo.
  useEffect(() => {
    let timeoutId: number;
    const schedule = () => {
      const nextMidnight = getTodayStartInTZ(SYSTEM_TZ) + 24 * 60 * 60 * 1000 + 5_000;
      const delay = Math.max(1000, nextMidnight - Date.now());
      timeoutId = window.setTimeout(() => {
        setTodayStart(getTodayStartInTZ(SYSTEM_TZ));
        schedule();
      }, delay);
    };
    schedule();
    return () => window.clearTimeout(timeoutId);
  }, []);
  
  const ITEMS_PER_PAGE = 20;
   const printerRef = useRef(printer);
 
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

  // Stop alert loop as soon as no order is pending ("novo") anymore.
  useEffect(() => {
    const hasPending = orders.some((o) => o.status === "novo");
    if (!hasPending) stopAlertLoop();
  }, [orders]);

  // Ensure loop stops when leaving the page.
  useEffect(() => () => stopAlertLoop(), []);

  useEffect(() => {
    if (!store?.id) return;

    const handleOrdersChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ storeId?: string }>).detail;
      if (detail?.storeId === store.id) {
        fetchOrders();
      }
    };

    window.addEventListener("orders:changed", handleOrdersChanged);
    return () => window.removeEventListener("orders:changed", handleOrdersChanged);
  }, [store?.id, fetchOrders]);

  // Auto-print a new order
  const autoPrintOrder = useCallback(async (newOrder: StoreOrder) => {
    const p = printerRef.current;
    if (!p.connected) return;

    // Dedupe with the global BackgroundPrintListener
    try {
      const KEY = `printed_orders_${store?.id}`;
      const arr: string[] = JSON.parse(sessionStorage.getItem(KEY) || "[]");
      if (arr.includes(newOrder.id)) return;
      arr.push(newOrder.id);
      sessionStorage.setItem(KEY, JSON.stringify(arr.slice(-200)));
    } catch {}

    const orderToPrint: OrderToPrint = {
      orderNumber: newOrder.order_number,
      customerName: newOrder.customer_name,
      customerPhone: newOrder.customer_phone || undefined,
      customerAddress: newOrder.customer_address || undefined,
      motoboyName: motoboys.find((m) => m.id === newOrder.motoboy_id)?.name,
      items: (newOrder.items as any[]).map((i: any) => {
        let itemName = i.name;
        if (i.description) {
          itemName += `\n(${i.description})`;
        }
        const addonsText = (i.addons || [])
          .map((a: any) => `  + ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`)
          .join("\n");
        if (addonsText) itemName += "\n" + addonsText;
        return { 
          name: itemName, 
          qty: i.qty, 
          price: i.price,
          print_role: i.print_role || 'kitchen'
        };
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

  // Realtime subscription
  useEffect(() => {
    if (!store) return;

    const channel = supabase
      .channel(`admin-orders-${store.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "store_orders", filter: `store_id=eq.${store.id}` },
        (payload) => {
          const newOrder = payload.new as StoreOrder;
          playOrderNotificationSound();
          startAlertLoop();
          toast({ title: "🔔 Novo pedido!", description: `Pedido #${newOrder.order_number} de ${newOrder.customer_name}` });
          fetchOrders();
          // Logic for automatic approval and printing
          const handleAutoProcessing = async () => {
            let processedOrder = newOrder;
            
            // 1. Automatic Approval
            const autoApprove = (store as any)?.auto_approve_orders ?? true;
            if (autoApprove && newOrder.status === "novo") {
              const { data: updatedOrder, error: approveError } = await supabase
                .from("store_orders")
                .update({ status: "preparando" })
                .eq("id", newOrder.id)
                .select("*")
                .single();
              
              if (!approveError && updatedOrder) {
                processedOrder = updatedOrder as StoreOrder;
                toast({ title: "✅ Pedido aprovado automaticamente" });
                fetchOrders(); // Refresh UI
              }
            }

            // 2. Automatic Printing
            const trigger = (store as any)?.printer_trigger || "received";
            if (store?.auto_print) {
              // Check if it's an online payment that hasn't been paid yet
              const isOnlinePayment = newOrder.payment_method?.toLowerCase().includes("pix") || 
                                    newOrder.payment_method?.toLowerCase().includes("cartão");
              
              // We only skip if it's explicitly stated "Except online payments" in the requirement, 
              // but usually we print anyway if it's "received". 
              // Let's implement the trigger logic:
              if (trigger === "received") {
                autoPrintOrder(processedOrder);
              } else if (trigger === "approval" && processedOrder.status === "preparando") {
                autoPrintOrder(processedOrder);
              }
            }
          };

          handleAutoProcessing();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "store_orders", filter: `store_id=eq.${store.id}` },
        () => fetchOrders()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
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
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: next } : o)));
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({ ...order, status: next });
      }

      // Trigger automatic printing if configured for approval/next status
      const trigger = (store as any)?.printer_trigger || "received";
      if (store?.auto_print && trigger === "approval" && next === "preparando") {
        autoPrintOrder({ ...order, status: next });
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
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: "cancelado" } : o)));
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({ ...order, status: "cancelado" });
      }
    }
  };

  const handlePrintOrder = async (order: StoreOrder) => {
    if (!printer.connected) {
      await printer.connect();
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
      customerAddress: order.customer_address || undefined,
      motoboyName: motoboys.find((m) => m.id === order.motoboy_id)?.name,
       items: (order.items as any[]).map((i: any) => {
         let itemName = i.name;
         if (i.description) {
           itemName += `\n(${i.description})`;
         }
         const addonsText = (i.addons || [])
           .map((a: any) => `  + ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`)
           .join("\n");
         if (addonsText) itemName += "\n" + addonsText;
         return { 
           name: itemName, 
           qty: i.qty, 
           price: i.price,
           print_role: i.print_role || 'kitchen'
         };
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
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, motoboy_id: motoboyId } : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => prev ? { ...prev, motoboy_id: motoboyId } : null);
      }
      const mb = motoboys.find((m) => m.id === motoboyId);
      toast({ title: mb ? `Motoboy ${mb.name} atribuído!` : "Motoboy removido do pedido" });
    }
  };

  const handleSendWhatsApp = (order: StoreOrder, customMessage?: string) => {
    const motoboy = motoboys.find((m) => m.id === order.motoboy_id);

    const message = customMessage || (() => {
      const itemsList = (order.items as any[])
        .map((i: any) => {
          let line = `${i.qty}× ${i.name}`;
          if (i.description) line += `\n   📝 _${i.description}_`;
          if (i.addons && i.addons.length > 0) {
            line += "\n" + i.addons.map((a: any) => `   ﹂+ ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`).join("\n");
          }
          return line;
        })
        .join("\n");

      return `🛵 *PEDIDO #${order.order_number}*\n\n` +
        `👤 *Cliente:* ${order.customer_name}\n` +
        (order.customer_phone ? `📱 *Tel:* ${order.customer_phone}\n` : "") +
        (order.customer_address ? `📍 *Endereço:* ${order.customer_address}\n` : "") +
        `\n📦 *Itens:*\n${itemsList}\n` +
        `\n💰 *Total:* R$ ${order.total.toFixed(2)}` +
        (order.payment_method ? `\n💳 *Pagamento:* ${order.payment_method}` : "") +
        (order.notes ? `\n📝 *Obs:* ${order.notes}` : "");
    })();

    // If there's a motoboy assigned, send to them. Otherwise, open just the message for general sharing/preview.
    const phone = motoboy ? motoboy.phone.replace(/\D/g, "") : "";
    const fullPhone = phone ? (phone.startsWith("55") ? phone : `55${phone}`) : "";
    
    const url = fullPhone 
      ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
      
    window.open(url, "_blank");
  };

  const handleEditOrder = async (orderId: string, data: Partial<StoreOrder>) => {
    const { error } = await supabase
      .from("store_orders")
      .update(data)
      .eq("id", orderId);

    if (error) {
      toast({ title: "Erro ao editar pedido", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Pedido atualizado!" });
      fetchOrders();
    }
  };

  const handleUpdateItemQty = async (order: StoreOrder, itemIndex: number, newQty: number) => {
    const items = [...(order.items as any[])];
    if (newQty <= 0) {
      if (items.length <= 1) return; // don't remove last item
      items.splice(itemIndex, 1);
    } else {
      items[itemIndex] = { ...items[itemIndex], qty: newQty };
    }
    const newSubtotal = items.reduce((sum: number, i: any) => {
      const addonsTotal = (i.addons || []).reduce((s: number, a: any) => s + (a.price || 0) * (a.qty || 1), 0);
      return sum + (i.price + addonsTotal) * i.qty;
    }, 0);
    const newTotal = newSubtotal + order.delivery_fee - order.discount;

    const { error } = await supabase
      .from("store_orders")
      .update({ items, subtotal: newSubtotal, total: newTotal })
      .eq("id", order.id);

    if (error) {
      toast({ title: "Erro ao atualizar item", description: error.message, variant: "destructive" });
    } else {
      fetchOrders();
    }
  };

  const handleAddItems = async (order: StoreOrder, newItems: any[]) => {
    if (newItems.length === 0) return;
    const updatedItems = [...(order.items as any[]), ...newItems];
    const addedSubtotal = newItems.reduce((sum, i) => {
      const addonsTotal = (i.addons || []).reduce((s: number, a: any) => s + (a.price || 0) * (a.qty || 1), 0);
      return sum + (i.price + addonsTotal) * i.qty;
    }, 0);
    const newSubtotal = order.subtotal + addedSubtotal;
    const newTotal = newSubtotal + order.delivery_fee - order.discount;

    const { error } = await supabase
      .from("store_orders")
      .update({
        items: updatedItems,
        subtotal: newSubtotal,
        total: newTotal,
      })
      .eq("id", order.id);

    if (error) {
      toast({ title: "Erro ao adicionar itens", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Itens adicionados ao pedido!" });
      fetchOrders();
    }
  };

  // ---------- Computed ----------

  // Today's orders for counters (so they reflect the current day, not all time)
  const todayOrders = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return orders.filter((o) => new Date(o.created_at) >= today);
  }, [orders]);

  // Counts for status filter cards (based on today's orders)
  const statusCounts: Record<string, number> = {
    novo: todayOrders.filter((o) => o.status === "novo").length,
    preparando: todayOrders.filter((o) => o.status === "preparando").length,
    saiu_entrega: todayOrders.filter((o) => o.status === "saiu_entrega").length,
    entregue: todayOrders.filter((o) => o.status === "entregue").length,
    cancelado: todayOrders.filter((o) => o.status === "cancelado").length,
  };

  const statusCards = [
    { key: "entregue", label: "Concluído", count: statusCounts.entregue, borderColor: "border-success", activeColor: "border-success bg-success/10" },
    { key: "saiu_entrega", label: "Saiu p/ Entrega", count: statusCounts.saiu_entrega, borderColor: "border-primary", activeColor: "border-primary bg-primary/10" },
    { key: "preparando", label: "Em Preparação", count: statusCounts.preparando, borderColor: "border-warning", activeColor: "border-warning bg-warning/10" },
    { key: "novo", label: "Novo", count: statusCounts.novo, borderColor: "border-info", activeColor: "border-info bg-info/10" },
    { key: "cancelado", label: "Cancelado", count: statusCounts.cancelado, borderColor: "border-destructive", activeColor: "border-destructive bg-destructive/10" },
  ];

  // Counts for origin filter cards (based on today's orders)
  const originKeys = [...new Set(todayOrders.map((o) => o.origin))];
  const originCards = originKeys.map((key) => ({
    key,
    label: ORIGIN_LABELS[key] || key,
    count: todayOrders.filter((o) => o.origin === key).length,
  }));

  // Filtered orders
  const filteredOrders = useMemo(() => {
    let result = orders;

    // Split by view mode
    if (viewMode === "active") {
      result = result.filter(
        (o) =>
          o.status !== "entregue" &&
          o.status !== "cancelado" &&
          new Date(o.created_at).getTime() >= todayStart
      );
    } else {
      result = result.filter((o) => o.status === "entregue" || o.status === "cancelado");

      // Date range filter (history only)
      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        result = result.filter((o) => new Date(o.created_at) >= from);
      }
      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        result = result.filter((o) => new Date(o.created_at) <= to);
      }
    }

    if (filterStatus !== "todos") {
      result = result.filter((o) => o.status === filterStatus);
    }

    if (filterOrigin !== "todos") {
      result = result.filter((o) => o.origin === filterOrigin);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (o) =>
          o.customer_name.toLowerCase().includes(q) ||
          String(o.order_number).includes(q)
      );
    }

    return result;
  }, [orders, viewMode, filterStatus, filterOrigin, searchQuery, dateFrom, dateTo, todayStart]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterOrigin, searchQuery, viewMode]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ITEMS_PER_PAGE));
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Keep selectedOrder in sync with updated orders
  const currentSelected = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) || null
    : null;

  const handleExportCSV = useCallback(() => {
    const headers = ["Pedido", "Data", "Cliente", "Telefone", "Endereço", "Status", "Origem", "Pagamento", "Subtotal", "Taxa Entrega", "Desconto", "Total", "Observações"];
    const rows = filteredOrders.map((o) => [
      o.order_number,
      format(new Date(o.created_at), "dd/MM/yyyy HH:mm"),
      o.customer_name,
      o.customer_phone || "",
      o.customer_address || "",
      ORDER_STATUS_LABELS[o.status as OrderStatus] || o.status,
      o.origin,
      o.payment_method || "",
      o.subtotal.toFixed(2).replace(".", ","),
      o.delivery_fee.toFixed(2).replace(".", ","),
      o.discount.toFixed(2).replace(".", ","),
      o.total.toFixed(2).replace(".", ","),
      (o.notes || "").replace(/\n/g, " "),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(";"))
      .join("\n");

    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pedidos-historico-${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV exportado!", description: `${filteredOrders.length} pedidos exportados.` });
  }, [filteredOrders, toast]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-3xl font-bold">Pedidos</h1>
        <div className="flex items-center gap-2">
          <div
             className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm cursor-pointer transition-colors ${
               store?.auto_print && printer.connected
                 ? "border-primary bg-primary/10 text-primary"
                 : "border-border text-muted-foreground"
             }`}
             onClick={async () => {
               if (!store?.auto_print && !printer.connected) {
                 await printer.connect();
               }
                const newVal = !store?.auto_print;
                await supabase.from("stores").update({ auto_print: newVal } as any).eq("id", store.id);
                await refetch();
             }}
          >
            <Printer className="h-4 w-4" />
            <span className="hidden sm:inline">Auto-print</span>
             <div className={`h-2 w-2 rounded-full ${store?.auto_print && printer.connected ? "bg-primary animate-pulse" : "bg-muted-foreground/30"}`} />
          </div>
          <AlertSoundChip />
          <PrepTimeChip store={store} refetch={refetch} />
          <Button variant="outline" size="icon" onClick={fetchOrders}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {viewMode !== "customers" && (
        <OrderStatusFilters
          statusCards={statusCards}
          originCards={originCards}
          activeStatus={filterStatus}
          activeOrigin={filterOrigin}
          onStatusChange={setFilterStatus}
          onOriginChange={setFilterOrigin}
        />
      )}

      {/* Tabs: Ativos / Histórico */}
      <Tabs
        value={viewMode === "history" ? "active" : viewMode}
        onValueChange={(v) => {
          if (v === "history") {
            setAllOrdersOpen(true);
            return;
          }
          setViewMode(v as "active" | "history" | "customers");
        }}
        className="w-full"
      >
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
          <TabsList>
            <TabsTrigger value="active" className="gap-1.5">
              <ShoppingBag className="h-4 w-4" />
              Pedidos Ativos
              <span className="rounded-full bg-primary/10 px-1.5 text-xs font-bold text-primary">
                {orders.filter((o) => o.status !== "entregue" && o.status !== "cancelado" && new Date(o.created_at).getTime() >= todayStart).length}
              </span>
            </TabsTrigger>
            <TabsTrigger 
              value="history" 
              className="gap-1.5 data-[state=inactive]:bg-emerald-500 data-[state=inactive]:text-white hover:data-[state=inactive]:bg-emerald-600 transition-colors"
            >
              <History className="h-4 w-4" />
              <span className="font-bold">Todos pedidos</span>
            </TabsTrigger>
          </TabsList>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
              type="button"
              size="sm"
              className="bg-red-600 hover:bg-red-700 text-white"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Zerar #
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Zerar numeração das comandas?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação vai reiniciar a contagem. O próximo pedido será <b>#1</b>. Não pode ser desfeito.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-600 hover:bg-red-700 text-white"
                  onClick={async () => {
                    if (!store?.id) return;
                    const resetAt = new Date().toISOString();
                    const { data: currentStore, error: fetchError } = await supabase
                      .from("stores")
                      .select("fcm_config")
                      .eq("id", store.id)
                      .maybeSingle();

                    if (fetchError) {
                      toast({ title: "Erro ao zerar", description: fetchError.message, variant: "destructive" });
                      return;
                    }

                    const { error } = await supabase
                      .from("stores")
                      .update({ fcm_config: buildOrderCounterConfig(currentStore?.fcm_config, resetAt) })
                      .eq("id", store.id);
                    if (error) {
                      toast({ title: "Erro ao zerar", description: error.message, variant: "destructive" });
                    } else {
                      toast({ title: "Numeração zerada", description: "O próximo pedido será #1." });
                      await refetch();
                    }
                  }}
                >
                  Sim, zerar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant={filterStatus === "todos" && filterOrigin === "todos" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setFilterStatus("todos");
                setFilterOrigin("todos");
                setSearchQuery("");
              }}
            >
              Limpar Filtros
            </Button>
            <div className="relative min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Pesquisar pedidos"
                className="pl-9 h-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </Tabs>

      {/* Date range filter for history */}
      {viewMode === "history" && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-muted-foreground">Período:</span>
          {[
            { label: "Hoje", days: 0 },
            { label: "7 dias", days: 6 },
            { label: "30 dias", days: 29 },
            { label: "90 dias", days: 89 },
          ].map((preset) => (
            <Button
              key={preset.label}
              variant="outline"
              size="sm"
              onClick={() => {
                const to = new Date();
                const from = new Date();
                from.setDate(from.getDate() - preset.days);
                setDateFrom(from);
                setDateTo(to);
              }}
            >
              {preset.label}
            </Button>
          ))}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("gap-1.5", !dateFrom && "text-muted-foreground")}>
                <CalendarIcon className="h-3.5 w-3.5" />
                {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "Data início"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateFrom}
                onSelect={setDateFrom}
                initialFocus
                className="p-3 pointer-events-auto"
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
          <span className="text-sm text-muted-foreground">até</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("gap-1.5", !dateTo && "text-muted-foreground")}>
                <CalendarIcon className="h-3.5 w-3.5" />
                {dateTo ? format(dateTo, "dd/MM/yyyy") : "Data fim"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateTo}
                onSelect={setDateTo}
                initialFocus
                className="p-3 pointer-events-auto"
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
          {(dateFrom || dateTo) && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-muted-foreground"
              onClick={() => { setDateFrom(undefined); setDateTo(undefined); }}
            >
              <X className="h-3.5 w-3.5" />
              Limpar datas
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportCSV}>
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>
        </div>
      )}

      {viewMode === "customers" ? (
        <CustomerListPanel orders={orders} />
      ) : (
      <>
      {/* Results count */}
      <div className="flex items-center gap-2 border-b pb-3">
        <span className="text-sm font-medium">
          {viewMode === "active" ? "Pedidos Ativos" : "Histórico de Pedidos"}
        </span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {filteredOrders.length}
        </span>
      </div>

      {/* Main content: List + Detail Panel */}
      <div className="flex gap-5">
        <div className="flex-1 space-y-2 min-w-0 max-h-[calc(100vh-340px)] overflow-y-auto pr-1">
          {filteredOrders.length === 0 ? (
            <div className="flex items-center justify-center h-40 rounded-lg border-2 border-dashed text-sm text-muted-foreground">
              Nenhum pedido encontrado.
            </div>
          ) : (
            <>
              {paginatedOrders.map((order) => (
                <OrderListItem
                  key={order.id}
                  order={order}
                  isSelected={currentSelected?.id === order.id}
                  onClick={() => setSelectedOrder(order)}
                  onPrint={() => handlePrintOrder(order)}
                />
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-3 border-t">
                  <span className="text-sm text-muted-foreground">
                    {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredOrders.length)} de {filteredOrders.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => p - 1)}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Anterior
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((page) => {
                        if (totalPages <= 7) return true;
                        if (page === 1 || page === totalPages) return true;
                        if (Math.abs(page - currentPage) <= 1) return true;
                        return false;
                      })
                      .reduce<(number | "ellipsis")[]>((acc, page, idx, arr) => {
                        if (idx > 0 && page - (arr[idx - 1] as number) > 1) {
                          acc.push("ellipsis");
                        }
                        acc.push(page);
                        return acc;
                      }, [])
                      .map((item, idx) =>
                        item === "ellipsis" ? (
                          <span key={`e-${idx}`} className="px-2 text-muted-foreground">…</span>
                        ) : (
                          <Button
                            key={item}
                            variant={currentPage === item ? "default" : "outline"}
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => setCurrentPage(item as number)}
                          >
                            {item}
                          </Button>
                        )
                      )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => p + 1)}
                    >
                      Próximo
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Detail panel (desktop) */}
        <div className="hidden lg:block w-[480px] shrink-0 sticky top-20 self-start">
          {currentSelected ? (
            <OrderDetailPanel
              order={currentSelected}
              motoboys={motoboys}
              onAdvanceStatus={handleAdvanceStatus}
              onCancelOrder={handleCancelOrder}
              onPrintOrder={handlePrintOrder}
              onAssignMotoboy={handleAssignMotoboy}
              onSendWhatsApp={handleSendWhatsApp}
              onEditOrder={(order) => setEditingOrder(order)}
              onAddItems={(order) => setAddingItemsOrder(order)}
              onUpdateItemQty={handleUpdateItemQty}
            />
          ) : (
            <div className="rounded-xl border bg-card shadow-sm flex flex-col items-center justify-center h-64 text-muted-foreground">
              <User className="h-10 w-10 mb-3 opacity-40" />
              <p className="text-sm">Selecione um pedido para ver detalhes</p>
            </div>
          )}
        </div>
      </div>

      {/* Mobile detail panel - shown as sheet/overlay */}
      {currentSelected && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedOrder(null)} />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-background overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background px-4 py-3">
              <h3 className="font-display font-bold">Pedido #{currentSelected.order_number}</h3>
              <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(null)}>
                ✕
              </Button>
            </div>
            <div className="p-1">
              <OrderDetailPanel
                order={currentSelected}
                motoboys={motoboys}
                onAdvanceStatus={handleAdvanceStatus}
                onCancelOrder={handleCancelOrder}
                onPrintOrder={handlePrintOrder}
                onAssignMotoboy={handleAssignMotoboy}
                onSendWhatsApp={handleSendWhatsApp}
                onEditOrder={(order) => setEditingOrder(order)}
                onAddItems={(order) => setAddingItemsOrder(order)}
                onUpdateItemQty={handleUpdateItemQty}
              />
            </div>
          </div>
        </div>
      )}
      </>
      )}

      <OrderEditDialog
        order={editingOrder}
        open={!!editingOrder}
        onOpenChange={(open) => { if (!open) setEditingOrder(null); }}
        onSave={handleEditOrder}
      />

      {store && (
        <OrderAddItemsDialog
          storeId={store.id}
          open={!!addingItemsOrder}
          onOpenChange={(open) => { if (!open) setAddingItemsOrder(null); }}
          onConfirm={(items) => {
            if (addingItemsOrder) handleAddItems(addingItemsOrder, items);
          }}
        />
      )}

      <AllOrdersDialog
        open={allOrdersOpen}
        onClose={() => setAllOrdersOpen(false)}
          orders={orders as any}
          motoboys={motoboys as any}
          storeName={store?.name}
        onSelectOrder={(id) => {
          const found = orders.find((o) => o.id === id);
          if (found) {
            setSelectedOrder(found);
            setAllOrdersOpen(false);
          }
        }}
      />
    </div>
  );
}

function PrepTimeChip({ store, refetch }: { store: CurrentStore | null; refetch: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const initial = parsePrepTimes(store?.estimated_prep_time);
  const [delivery, setDelivery] = useState(initial.delivery);
  const [pickup, setPickup] = useState(initial.pickup);
  const [errorDelivery, setErrorDelivery] = useState<string | null>(null);
  const [errorPickup, setErrorPickup] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const t = parsePrepTimes(store?.estimated_prep_time);
    setDelivery(t.delivery);
    setPickup(t.pickup);
    setErrorDelivery(null);
    setErrorPickup(null);
  }, [store?.estimated_prep_time]);

  if (!store) return null;

  // Aceita: vazio, "30 min", "30-45 min", "45min", "1h", "1-2h", números 1-999
  const validate = (raw: string): string | null => {
    const v = raw.trim();
    if (!v) return null; // vazio limpa o campo
    if (v.length > 30) return "Máximo de 30 caracteres";
    if (!/^[0-9hHmMinIN\s\-–]+$/.test(v)) return "Use apenas números, 'min', 'h' e '-'";
    const nums = v.match(/\d+/g)?.map(Number) ?? [];
    if (nums.length === 0) return "Informe ao menos um número";
    if (nums.some((n) => n < 0 || n > 999)) return "Valores devem estar entre 0 e 999";
    if (nums.length === 2 && nums[0] > nums[1]) return "Intervalo inválido (mín > máx)";
    return null;
  };

  const save = async () => {
    const eD = validate(delivery);
    const eP = validate(pickup);
    setErrorDelivery(eD);
    setErrorPickup(eP);
    if (eD || eP) {
      toast({ title: "Valor inválido", description: eD || eP || "", variant: "destructive" });
      return;
    }
    const encoded = encodePrepTimes(delivery, pickup);
    const { error } = await supabase
      .from("stores")
      .update({ estimated_prep_time: encoded } as any)
      .eq("id", store.id);
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
      return;
    }
    await refetch();
    toast({ title: "Tempos atualizados" });
    setOpen(false);
  };

  const displayTimes = parsePrepTimes(store.estimated_prep_time);
  const chipLabel = displayTimes.delivery || displayTimes.pickup
    ? [displayTimes.delivery && `🛵 ${displayTimes.delivery}`, displayTimes.pickup && `📦 ${displayTimes.pickup}`]
        .filter(Boolean)
        .join(" · ")
    : "Tempo de entrega";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          title="Alterar tempo de entrega e retirada"
        >
          <Clock className="h-4 w-4" />
          <span className="hidden sm:inline">{chipLabel}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3 space-y-3" align="end">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            🛵 Tempo de entrega
          </label>
          <Input
            autoFocus
            value={delivery}
            maxLength={30}
            onChange={(e) => {
              setDelivery(e.target.value);
              setErrorDelivery(validate(e.target.value));
            }}
            placeholder="Ex.: 30-45 min"
          />
          {errorDelivery && <p className="text-xs text-destructive">{errorDelivery}</p>}
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            📦 Tempo de retirada
          </label>
          <Input
            value={pickup}
            maxLength={30}
            onChange={(e) => {
              setPickup(e.target.value);
              setErrorPickup(validate(e.target.value));
            }}
            placeholder="Ex.: 15 min"
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
          />
          {errorPickup && <p className="text-xs text-destructive">{errorPickup}</p>}
        </div>
        <Button className="w-full" onClick={save} disabled={!!(errorDelivery || errorPickup)}>
          <Check className="h-4 w-4 mr-1" /> Salvar
        </Button>
      </PopoverContent>
    </Popover>
  );
}

const SOUND_OPTIONS: { id: AlertSoundId; label: string }[] = [
  { id: "chime", label: "Sino suave" },
  { id: "bell", label: "Campainha" },
  { id: "siren", label: "Sirene" },
  { id: "horn", label: "Buzina" },
];

function AlertSoundChip() {
  const [sound, setSound] = useState<AlertSoundId>(() => getAlertSound());
  const [volume, setVolume] = useState<number>(() => getAlertVolume());

  const update = (id: AlertSoundId) => {
    setSound(id);
    setAlertSound(id);
    if (id === "off") {
      stopAlertLoop();
    } else {
      previewAlertSound(id);
    }
  };

  const isOff = sound === "off";
  const label = isOff ? "Som off" : SOUND_OPTIONS.find((s) => s.id === sound)?.label ?? "Som";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
            isOff
              ? "border-border text-muted-foreground"
              : "border-primary bg-primary/10 text-primary"
          }`}
        >
          {isOff ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          <span className="hidden sm:inline">{label}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>Som de novo pedido</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {SOUND_OPTIONS.map((opt) => (
          <DropdownMenuItem key={opt.id} onClick={() => update(opt.id)}>
            <Volume2 className="h-4 w-4 mr-2" />
            {opt.label}
            {sound === opt.id && <Check className="h-4 w-4 ml-auto" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => update("off")}>
          <BellOff className="h-4 w-4 mr-2" />
          Desativar som
          {isOff && <Check className="h-4 w-4 ml-auto" />}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="px-2 py-2 space-y-1.5" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Volume2 className="h-3 w-3" /> Volume</span>
            <span>{Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setAlertVolume(v);
            }}
            onMouseUp={() => !isOff && previewAlertSound(sound)}
            onTouchEnd={() => !isOff && previewAlertSound(sound)}
            className="w-full accent-primary"
          />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
