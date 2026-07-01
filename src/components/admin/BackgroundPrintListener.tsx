import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { useThermalPrinter, type OrderToPrint } from "@/hooks/useThermalPrinter";
import { playOrderNotificationSound } from "@/utils/notificationSound";
import { toast } from "sonner";
import { enqueuePrintJob, startQueueWorker, processQueue } from "@/utils/printQueue";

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
    const wasPrinted = (id: string) => {
      try {
        const arr: string[] = JSON.parse(sessionStorage.getItem(PRINTED_KEY) || "[]");
        return arr.includes(id);
      } catch {
        return false;
      }
    };
    const markPrinted = (id: string) => {
      try {
        const arr: string[] = JSON.parse(sessionStorage.getItem(PRINTED_KEY) || "[]");
        arr.push(id);
        sessionStorage.setItem(PRINTED_KEY, JSON.stringify(arr.slice(-200)));
      } catch {}
    };

    const channel = supabase
      .channel(`bg-print-${store.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "store_orders", filter: `store_id=eq.${store.id}` },
        async (payload) => {
          const newOrder: any = payload.new;
          if (!newOrder?.id || wasPrinted(newOrder.id)) return;

          playOrderNotificationSound();

          if (!store.auto_print) return;

          // Optional auto-approve
          let processed = newOrder;
          if ((store as any)?.auto_approve_orders !== false && newOrder.status === "novo") {
            const { data } = await supabase
              .from("store_orders")
              .update({ status: "preparando" })
              .eq("id", newOrder.id)
              .select("*")
              .single();
            if (data) processed = data;
          }

          const trigger = (store as any)?.printer_trigger || "received";
          if (trigger === "approval" && processed.status !== "preparando") return;

          let motoboyName: string | undefined;
          if (processed.motoboy_id) {
            const { data: mb } = await supabase
              .from("store_motoboys")
              .select("name")
              .eq("id", processed.motoboy_id)
              .maybeSingle();
            motoboyName = mb?.name;
          }

          const orderToPrint: OrderToPrint = {
            orderNumber: processed.order_number,
            customerName: processed.customer_name,
            customerPhone: processed.customer_phone || undefined,
            customerAddress: processed.customer_address || undefined,
            motoboyName,
            items: (processed.items as any[]).map((i: any) => {
              let itemName = i.name;
              if (i.description) itemName += `\n(${i.description})`;
              const addonsText = (i.addons || [])
                .map((a: any) => `  + ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`)
                .join("\n");
              if (addonsText) itemName += "\n" + addonsText;
              return {
                name: itemName,
                qty: i.qty,
                price: i.price,
                print_role: i.print_role || "kitchen",
              };
            }),
            subtotal: processed.subtotal,
            deliveryFee: processed.delivery_fee,
            discount: processed.discount,
            total: processed.total,
            paymentMethod: processed.payment_method || undefined,
            notes: processed.notes || undefined,
            origin: processed.origin,
            storeName: store.name,
          };

          markPrinted(processed.id);
          // Always enqueue: the worker prints immediately if the printer
          // is online, otherwise it retries until it succeeds.
          enqueuePrintJob(store.id, orderToPrint);
          if (!printerRef.current.connected) {
            toast.warning(`Pedido #${processed.order_number} na fila (impressora offline)`);
          } else {
            toast.success(`🖨️ Pedido #${processed.order_number} enviado para impressão`);
          }
          processQueue(store.id, printerRef.current).catch(() => {});
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [store?.id, store?.auto_print, (store as any)?.printer_trigger, (store as any)?.auto_approve_orders]);

  return null;
}
