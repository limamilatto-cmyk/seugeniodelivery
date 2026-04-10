import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Minus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue } from
"@/components/ui/select";
import {
  User,
  Phone,
  MapPin,
  Clock,
  Package,
  Printer,
  Bike,
  MessageCircle,
  Check,
  ChevronRight,
  Pencil,
  PlusCircle } from
"lucide-react";
import type { OrderStatus } from "@/types/delivery";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types/delivery";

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
  saiu_entrega: "entregue"
};

interface OrderDetailPanelProps {
  order: StoreOrder;
  motoboys: StoreMotoboy[];
  onAdvanceStatus: (order: StoreOrder) => void;
  onCancelOrder: (order: StoreOrder) => void;
  onPrintOrder: (order: StoreOrder) => void;
  onAssignMotoboy: (orderId: string, motoboyId: string | null) => void;
  onSendWhatsApp: (order: StoreOrder) => void;
  onEditOrder?: (order: StoreOrder) => void;
  onAddItems?: (order: StoreOrder) => void;
  onUpdateItemQty?: (order: StoreOrder, itemIndex: number, newQty: number) => void;
}

export function OrderDetailPanel({
  order,
  motoboys,
  onAdvanceStatus,
  onCancelOrder,
  onPrintOrder,
  onAssignMotoboy,
  onSendWhatsApp,
  onEditOrder,
  onAddItems,
  onUpdateItemQty
}: OrderDetailPanelProps) {
  const isEditable = order.status !== "cancelado" && order.status !== "entregue";
  return (
    <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
      {/* Header */}
      <div className="border-b px-5 py-4 space-y-2">
        <div className="flex items-center justify-center">
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
            <User className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
        <h2 className="font-display text-xl font-bold text-center">
          Detalhes do pedido #{order.order_number}
        </h2>

        {/* Action buttons */}
        <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
          {order.status === "novo" &&
          <Button
            size="sm"
            className="bg-success text-success-foreground hover:bg-success/90"
            onClick={() => onAdvanceStatus(order)}>

              <Check className="mr-1 h-3.5 w-3.5" />
              Aceitar Pedido
            </Button>
          }
          {order.status !== "novo" && NEXT_STATUS[order.status as OrderStatus] &&
          <Button
            size="sm"
            onClick={() => onAdvanceStatus(order)}>

              {ORDER_STATUS_LABELS[NEXT_STATUS[order.status as OrderStatus]!]}
              <ChevronRight className="ml-1 h-3 w-3" />
            </Button>
          }
          {order.status !== "cancelado" && order.status !== "entregue" &&
          <Button
            variant="destructive"
            size="sm"
            onClick={() => onCancelOrder(order)}>

              Cancelar
            </Button>
          }
          {onEditOrder && order.status !== "cancelado" && order.status !== "entregue" &&
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEditOrder(order)}>

              <Pencil className="mr-1 h-3.5 w-3.5" />
              Editar
            </Button>
          }
          {onAddItems && order.status !== "cancelado" && order.status !== "entregue" &&
          <Button
            variant="outline"
            size="sm"
            onClick={() => onAddItems(order)}>

              <PlusCircle className="mr-1 h-3.5 w-3.5" />
              Adicionar Itens
            </Button>
          }
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPrintOrder(order)}>

            <Printer className="mr-1 h-3.5 w-3.5" />
            Imprimir
          </Button>
        </div>
      </div>

      <div className="p-5 space-y-5 max-h-[calc(100vh-320px)] overflow-y-auto">
        {/* Customer info */}
        <fieldset className="rounded-lg border px-4 py-3 space-y-2">
          <legend className="text-xs font-medium text-muted-foreground px-1">Dados do Cliente</legend>
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">Nome:</span>
            <span>{order.customer_name}</span>
          </div>
          {order.customer_phone &&
          <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Telefone:</span>
              <span>{order.customer_phone}</span>
            </div>
          }
          {order.customer_address &&
          <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>{order.customer_address}</span>
            </div>
          }
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span>
              {new Date(order.created_at).toLocaleString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric"
              })}
            </span>
            <Badge variant="outline" className="text-xs">{order.origin}</Badge>
          </div>
        </fieldset>

        {/* Payment info */}
        <fieldset className="rounded-lg border px-4 py-3 space-y-3">
          <legend className="text-xs font-medium text-muted-foreground px-1">Dados de Pagamento</legend>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-md bg-primary px-3 py-2 text-primary-foreground">
              <span className="text-xs font-medium">Pedido</span>
              <p className="font-display font-bold text-lg">R${order.subtotal.toFixed(2)}</p>
            </div>
            <div className="rounded-md bg-destructive px-3 py-2 text-destructive-foreground">
              <span className="text-xs font-medium">Total</span>
              <p className="font-display font-bold text-lg">R${order.total.toFixed(2)}</p>
            </div>
          </div>
          {order.delivery_fee > 0 &&
          <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Taxa de entrega</span>
              <span>R$ {order.delivery_fee.toFixed(2)}</span>
            </div>
          }
          {order.discount > 0 &&
          <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Desconto</span>
              <span className="text-success">-R$ {order.discount.toFixed(2)}</span>
            </div>
          }
          {order.payment_method &&
          <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Forma de pagamento:</span>
              <span>{order.payment_method}</span>
            </div>
          }
        </fieldset>

        {/* Items */}
        <fieldset className="rounded-lg border px-4 py-3 space-y-2">
          <legend className="text-xs font-medium text-muted-foreground px-1">Detalhes do Pedido ({(order.items as any[]).length} {(order.items as any[]).length === 1 ? "item" : "itens"})</legend>
          <div className="divide-y">
            {(order.items as any[]).map((item: any, idx: number) =>
            <div key={idx} className="py-2.5 flex gap-3">
                <span className="text-2xl shrink-0">{item.emoji || "🍽️"}</span>
                <div className="flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <span className="font-medium text-sm">{item.name}</span>
                      {item.category &&
                        <span className="ml-1.5 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">{item.category}</span>
                      }
                    </div>
                    <span className="text-sm font-bold whitespace-nowrap">R$ {(item.price * item.qty).toFixed(2)}</span>
                  </div>

                  {item.size &&
                    <div className="text-xs text-muted-foreground">
                      📏 Tamanho: <span className="font-medium text-foreground">{item.size}</span>
                    </div>
                  }

                  {item.flavors && item.flavors.length > 0 &&
                    <div className="text-xs text-muted-foreground">
                      🍕 {item.flavors.length === 1 ? "Sabor" : "Sabores"}: <span className="font-medium text-foreground">{item.flavors.map((f: any) => typeof f === "string" ? f : f.name).join(" / ")}</span>
                    </div>
                  }

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Unit.: R$ {Number(item.price).toFixed(2)}</span>
                    <span>•</span>
                    {onUpdateItemQty && isEditable ?
                      <div className="flex items-center gap-1.5">
                        <Button variant="outline" size="icon" className="h-5 w-5" onClick={() => onUpdateItemQty(order, idx, item.qty - 1)}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="font-medium text-foreground min-w-[16px] text-center">{item.qty}x</span>
                        <Button variant="outline" size="icon" className="h-5 w-5" onClick={() => onUpdateItemQty(order, idx, item.qty + 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div> :
                      <span>Qtd: {item.qty}x</span>
                    }
                  </div>

                  {item.addons && item.addons.length > 0 &&
                    <div className="space-y-0.5 mt-1 pl-2 border-l-2 border-muted">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Adicionais</span>
                      {item.addons.map((addon: any, aIdx: number) =>
                        <div key={aIdx} className="flex justify-between text-xs text-muted-foreground">
                          <span>+ {addon.name} {addon.qty > 1 ? `x${addon.qty}` : ""}</span>
                          {addon.price > 0 && <span className="font-medium">R$ {(addon.price * (addon.qty || 1)).toFixed(2)}</span>}
                        </div>
                      )}
                    </div>
                  }

                  {item.notes &&
                    <div className="text-xs bg-muted/50 rounded px-2 py-1 mt-1">
                      <span className="text-muted-foreground">📝 </span><span>{item.notes}</span>
                    </div>
                  }
                  {item.observation &&
                    <div className="text-xs bg-muted/50 rounded px-2 py-1 mt-1">
                      <span className="text-muted-foreground">📝 </span><span>{item.observation}</span>
                    </div>
                  }
                </div>
              </div>
            )}
          </div>
        </fieldset>

        {/* Notes */}
        {order.notes &&
        <div className="rounded-lg bg-muted p-3">
            <p className="text-xs font-medium text-muted-foreground mb-1">Observações</p>
            <p className="text-sm">{order.notes}</p>
          </div>
        }

        {/* Motoboy */}
        <fieldset className="rounded-lg border px-4 py-3 space-y-2">
          <legend className="text-xs font-medium text-muted-foreground px-1">Motoboy</legend>
          <div className="flex items-center gap-2">
            <Select
              value={order.motoboy_id || "none"}
              onValueChange={(v) => onAssignMotoboy(order.id, v === "none" ? null : v)}>

              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Selecionar motoboy" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem motoboy</SelectItem>
                {motoboys.map((mb) =>
                <SelectItem key={mb.id} value={mb.id}>
                    {mb.name} • {mb.phone}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              disabled={!order.motoboy_id}
              onClick={() => onSendWhatsApp(order)}
              title="Enviar pedido no WhatsApp"
              className="shrink-0">

              <MessageCircle className="h-4 w-4" />
            </Button>
          </div>
          {motoboys.length === 0 &&
          <p className="text-xs text-muted-foreground">
              Nenhum motoboy cadastrado. Cadastre em Motoboys no menu lateral.
            </p>
          }
        </fieldset>
      </div>
    </div>);

}