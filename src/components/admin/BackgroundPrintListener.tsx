import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { useThermalPrinter, type OrderToPrint } from "@/hooks/useThermalPrinter";
import { playOrderNotificationSound, startAlertLoop, stopAlertLoop } from "@/utils/notificationSound";
import { toast } from "sonner";
import { enqueuePrintJob, startQueueWorker, processQueue } from "@/utils/printQueue";

type StoreOrderPayload = {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  items: unknown;
  status: string;
  origin: string;
  payment_method: string | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  notes: string | null;
  created_at: string;
  motoboy_id: string | null;
};

const AUTO_POLL_MS = 3_000;

/**
 * Global background listener mounted inside the admin layout.
 *
 * Responsibilities:
 * 1. Keep the thermal printer hook mounted so the auto-reconnect effect
 *    inside `useThermalPrinter` runs on every admin page load (auto-connect
 *    whenever the app/admin opens).
 * 2. Subscribe to Supabase Realtime INSERTs on `store_orders` for the
 *    current store and auto-print new orders, even when the user is NOT
 *    on the Pedidos page and even if the tab/window is inactive.
 *
 * Deduplication is handled via a `sessionStorage` key so printing also
 * doesn't happen twice when PedidosPage is open at the same time.
 */
export function BackgroundPrintListener() {
  const { store } = useCurrentStore();
  const printer = useThermalPrinter();
  const printerRef = useRef(printer);
  const lastSeenCreatedAtRef = useRef<string | null>(null);
  printerRef.current = printer;

  // Background worker: keeps draining the queue + retries failed jobs.
  useEffect(() => {
    if (!store?.id) return;
    return startQueueWorker(store.id, () => printerRef.current);
  }, [store?.id]);

  // When the printer reconnects, immediately try to drain the queue.
  useEffect(() => {
    if (store?.id && printer.connected) {
      processQueue(store.id, printerRef.current).catch(() => {});
    }
  }, [store?.id, printer.connected]);

  useEffect(() => {
    if (!store) return;

    const PRINTED_KEY = `printed_orders_${store.id}`;
    const SEEN_KEY = `seen_orders_${store.id}`;
    const wasPrinted = (id: string) => {
      try {
        const arr: string[] = JSON.parse(localStorage.getItem(PRINTED_KEY) || "[]");
        return arr.includes(id);
      } catch {
        return false;
      }
    };
    const markPrinted = (id: string) => {
      try {
        const arr: string[] = JSON.parse(localStorage.getItem(PRINTED_KEY) || "[]");
        arr.push(id);
        localStorage.setItem(PRINTED_KEY, JSON.stringify(arr.slice(-500)));
      } catch {}
    };
    const wasSeen = (id: string) => {
      try {
        const arr: string[] = JSON.parse(sessionStorage.getItem(SEEN_KEY) || "[]");
        return arr.includes(id);
      } catch {
        return false;
      }
    };
    const markSeen = (id: string) => {
      try {
        const arr: string[] = JSON.parse(sessionStorage.getItem(SEEN_KEY) || "[]");
        if (!arr.includes(id)) arr.push(id);
        sessionStorage.setItem(SEEN_KEY, JSON.stringify(arr.slice(-300)));
      } catch {}
    };

    const buildPrintableOrder = async (order: StoreOrderPayload): Promise<OrderToPrint> => {
      let motoboyName: string | undefined;
      if (order.motoboy_id) {
        const { data: mb } = await supabase
          .from("store_motoboys")
          .select("name")
          .eq("id", order.motoboy_id)
          .maybeSingle();
        motoboyName = mb?.name;
      }

      const items = Array.isArray(order.items) ? order.items : [];

      return {
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone || undefined,
        customerAddress: order.customer_address || undefined,
        motoboyName,
        items: items.map((item: Record<string, unknown>) => {
          let itemName = String(item.name || "Item");
          if (item.description) itemName += `\n(${String(item.description)})`;
          const addons = Array.isArray(item.addons) ? item.addons : [];
          const addonsText = addons
            .map((addon: Record<string, unknown>) => {
              const qty = Number(addon.qty || 1);
              return `  + ${String(addon.name || "Complemento")}${qty > 1 ? ` x${qty}` : ""}`;
            })
            .join("\n");
          if (addonsText) itemName += "\n" + addonsText;
          return {
            name: itemName,
            qty: Number(item.qty || 1),
            price: Number(item.price || 0),
            print_role: String(item.print_role || "kitchen"),
          };
        }),
        subtotal: order.subtotal,
        deliveryFee: order.delivery_fee,
        discount: order.discount,
        total: order.total,
        paymentMethod: order.payment_method || undefined,
        notes: order.notes || undefined,
        origin: order.origin,
        storeName: store.name,
      };
    };

    const handleIncomingOrder = async (incomingOrder: StoreOrderPayload, source: "realtime" | "poll") => {
      if (!incomingOrder?.id) return;

      if (!wasSeen(incomingOrder.id)) {
        markSeen(incomingOrder.id);
        playOrderNotificationSound();
        // Global looping alert until an order is accepted (status leaves "novo").
        if (incomingOrder.status === "novo") startAlertLoop();
        window.dispatchEvent(new CustomEvent("orders:changed", { detail: { storeId: store.id, source } }));
      }

      if (!store.auto_print || wasPrinted(incomingOrder.id)) return;

      let processed = incomingOrder;
      if ((store as any)?.auto_approve_orders !== false && incomingOrder.status === "novo") {
        const { data } = await supabase
          .from("store_orders")
          .update({ status: "preparando" })
          .eq("id", incomingOrder.id)
          .select("*")
          .single();
        if (data) processed = data as StoreOrderPayload;
      }

      const trigger = (store as any)?.printer_trigger || "received";
      if (trigger === "approval" && processed.status !== "preparando") return;

      const orderToPrint = await buildPrintableOrder(processed);

      markPrinted(processed.id);
      enqueuePrintJob(store.id, orderToPrint);
      if (!printerRef.current.connected) {
        toast.warning(`Pedido #${processed.order_number} na fila (impressora offline)`);
      } else {
        toast.success(`🖨️ Pedido #${processed.order_number} enviado para impressão`);
      }
      processQueue(store.id, printerRef.current).catch(() => {});
    };

    let pollingInitialized = false;
    const channel = supabase
      .channel(`bg-print-${store.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "store_orders", filter: `store_id=eq.${store.id}` },
        async (payload) => {
          await handleIncomingOrder(payload.new as StoreOrderPayload, "realtime");
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "store_orders", filter: `store_id=eq.${store.id}` },
        async () => {
          await checkPendingAndSyncLoop();
        }
      )
      .subscribe();

    // Whenever an order changes (accepted/finalized/canceled), stop the alert
    // loop if there are no more pending "novo" orders for this store.
    const checkPendingAndSyncLoop = async () => {
      const { count } = await supabase
        .from("store_orders")
        .select("id", { count: "exact", head: true })
        .eq("store_id", store.id)
        .eq("status", "novo");
      if ((count ?? 0) === 0) stopAlertLoop();
      else startAlertLoop();
    };

    // On mount: if there is already a pending order, start the loop.
    checkPendingAndSyncLoop().catch(() => {});

    const pollOrders = async () => {
      if (!pollingInitialized) {
        // On startup: mark all existing orders as seen/printed so we
        // NEVER reprint historical orders. Only orders arriving AFTER
        // the app is open will trigger auto-print.
        const { data } = await supabase
          .from("store_orders")
          .select("id, created_at")
          .eq("store_id", store.id)
          .order("created_at", { ascending: false })
          .limit(50);

        const orders = (data || []) as { id: string; created_at: string }[];
        if (orders.length) {
          lastSeenCreatedAtRef.current = orders[0].created_at;
          for (const o of orders) {
            markSeen(o.id);
            markPrinted(o.id);
          }
        } else {
          lastSeenCreatedAtRef.current = new Date().toISOString();
        }
        pollingInitialized = true;
        return;
      }

      let query = supabase
        .from("store_orders")
        .select("*")
        .eq("store_id", store.id)
        .order("created_at", { ascending: true })
        .limit(20);

      if (lastSeenCreatedAtRef.current) {
        query = query.gt("created_at", lastSeenCreatedAtRef.current);
      }

      const { data } = await query;

      const orders = ((data || []) as StoreOrderPayload[]).sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

      if (!orders.length) return;

      const newest = orders[orders.length - 1];
      lastSeenCreatedAtRef.current = newest.created_at;

      for (const order of orders) {
        await handleIncomingOrder(order, "poll");
      }
    };

    pollOrders().catch(() => {});
    const pollInterval = window.setInterval(() => {
      pollOrders().catch(() => {});
    }, AUTO_POLL_MS);

    return () => {
      window.clearInterval(pollInterval);
      supabase.removeChannel(channel);
      stopAlertLoop();
    };
  }, [store?.id, store?.auto_print, (store as any)?.printer_trigger, (store as any)?.auto_approve_orders]);

  return null;
}
