import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Minus, MessageSquare, Copy } from "lucide-react";
import { ProductEmoji } from "@/lib/productPlaceholder";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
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
  onSendWhatsApp: (order: StoreOrder, message?: string) => void;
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
  const { toast } = useToast();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");

  const buildMessage = () => {
    let msg = `🛒 *Novo Pedido #${order.order_number}*\n\n`;
    msg += `👤 *Cliente:* ${order.customer_name}\n`;
    if (order.customer_phone) msg += `📞 *Telefone:* ${order.customer_phone}\n`;
    if (order.customer_address) msg += `📍 *Endereço:* ${order.customer_address}\n\n`;

    msg += `📦 *Itens:*\n`;
    (order.items as any[]).forEach((item) => {
      msg += `• ${item.qty}x *${item.name}* — R$ ${(item.price * item.qty).toFixed(2)}\n`;
      if (item.description) msg += `   📝 _${item.description.trim()}_\n`;
      if (item.addons && item.addons.length > 0) {
        item.addons.forEach((addon: any) => {
          msg += `   ﹂+ ${addon.name}${addon.qty > 1 ? ` x${addon.qty}` : ""}${addon.price > 0 ? ` R$ ${(addon.price * addon.qty).toFixed(2)}` : " (Grátis)"}\n`;
        });
      }
    });

    msg += `\n💰 *Total: R$ ${order.total.toFixed(2)}*`;
    if (order.payment_method) msg += `\n💳 *Pagamento:* ${order.payment_method}`;
    if (order.notes) msg += `\n📝 *Obs:* ${order.notes}`;

    return msg;
  };

  const handlePreviewWhatsApp = () => {
    setWhatsappMessage(buildMessage());
    setIsPreviewOpen(true);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(whatsappMessage);
    toast({ title: "Copiado!", description: "Mensagem copiada para a área de transferência." });
  };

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
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviewWhatsApp}>
              <MessageSquare className="mr-1 h-3.5 w-3.5" />
              WhatsApp
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPrintOrder(order)}>
              <Printer className="mr-1 h-3.5 w-3.5" />
              Imprimir
            </Button>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-5 max-h-[calc(100vh-320px)] overflow-y-auto">
        {/* Motoboy */}
        <fieldset className="sticky top-0 z-10 rounded-lg border px-4 py-3 space-y-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/70 shadow-sm">
          <legend className="text-xs font-medium text-muted-foreground px-1">Motoboy</legend>
          <div className="flex flex-nowrap items-center gap-2 w-full">
            <Select
              value={order.motoboy_id || "none"}
              onValueChange={(v) => onAssignMotoboy(order.id, v === "none" ? null : v)}>

              <SelectTrigger className="flex-1 min-w-0">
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
          <legend className="text-xs font-medium text-muted-foreground px-1">Detalhes do Pedido</legend>
          <div className="divide-y">
            {(order.items as any[]).map((item: any, idx: number) =>
            <div key={idx} className="py-2.5 flex gap-3">
                <ProductEmoji emoji={item.emoji} className="text-2xl shrink-0" imgClassName="h-7 w-7 shrink-0 object-contain" />
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <span className="font-medium text-sm">{item.name}</span>
                      {item.category &&
                    <span className="ml-1.5 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">{item.category}</span>
                    }
                    </div>
                    <span className="text-sm font-medium">R$ {(item.price * item.qty).toFixed(2)}</span>
                  </div>
                  {item.description && (
                    <p className="text-xs text-muted-foreground italic bg-muted/30 p-1 rounded">
                      {item.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    {onUpdateItemQty && isEditable ?
                  <div className="flex items-center gap-1.5">
                        





                        
                        





                      </div> :

                  <span className="text-xs text-muted-foreground">{item.qty}x</span>
                  }
                  </div>
                  {item.description && (
                    <p className="text-xs text-muted-foreground italic bg-muted/30 p-1 rounded mt-1">
                      {item.description}
                    </p>
                  )}
                  {item.addons && item.addons.length > 0 &&
                    <div className="space-y-0.5 mt-1">
                      {item.addons.map((addon: any, aIdx: number) =>
                        <div key={aIdx} className="flex justify-between text-xs text-muted-foreground">
                          <span>+ {addon.name} {addon.qty > 1 ? `x${addon.qty}` : ""}</span>
                          {addon.price > 0 && <span>R$ {(addon.price * addon.qty).toFixed(2)}</span>}
                        </div>
                      )}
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

      </div>
      {/* WhatsApp Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-green-500" />
              Prévia da Mensagem
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Textarea
              value={whatsappMessage}
              onChange={(e) => setWhatsappMessage(e.target.value)}
              className="min-h-[300px] text-sm font-mono bg-muted/30"
            />
            <p className="text-[10px] text-muted-foreground italic">
              * Você pode editar o texto acima antes de enviar ou copiar.
            </p>
          </div>
          <DialogFooter className="flex gap-2 sm:justify-between">
            <Button variant="ghost" onClick={copyToClipboard} className="gap-2">
              <Copy className="h-4 w-4" /> Copiar
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>
                Fechar
              </Button>
              <Button 
                className="bg-green-600 hover:bg-green-700 text-white gap-2"
                onClick={() => {
                  onSendWhatsApp(order, whatsappMessage);
                  setIsPreviewOpen(false);
                }}
              >
                <MessageSquare className="h-4 w-4" /> Enviar
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>);

}