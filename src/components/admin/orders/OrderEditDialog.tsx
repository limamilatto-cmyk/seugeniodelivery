import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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

interface OrderEditDialogProps {
  order: StoreOrder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (orderId: string, data: Partial<StoreOrder>) => void;
}

export function OrderEditDialog({ order, open, onOpenChange, onSave }: OrderEditDialogProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("");
  const [discount, setDiscount] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (order) {
      setCustomerName(order.customer_name);
      setCustomerPhone(order.customer_phone || "");
      setCustomerAddress(order.customer_address || "");
      setPaymentMethod(order.payment_method || "");
      setDeliveryFee(String(order.delivery_fee));
      setDiscount(String(order.discount));
      setNotes(order.notes || "");
    }
  }, [order]);

  if (!order) return null;

  const subtotal = order.subtotal;
  const fee = parseFloat(deliveryFee) || 0;
  const disc = parseFloat(discount) || 0;
  const newTotal = subtotal + fee - disc;

  const handleConfirmSave = () => {
    setSaving(true);
    onSave(order.id, {
      customer_name: customerName,
      customer_phone: customerPhone || null,
      customer_address: customerAddress || null,
      payment_method: paymentMethod || null,
      delivery_fee: fee,
      discount: disc,
      total: newTotal,
      notes: notes || null,
    });
    setSaving(false);
    setShowConfirm(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Pedido #{order.order_number}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Nome do Cliente</Label>
            <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Telefone</Label>
            <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Endereço</Label>
            <Input value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Forma de Pagamento</Label>
            <Input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Taxa de Entrega (R$)</Label>
              <Input type="number" step="0.01" min="0" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Desconto (R$)</Label>
              <Input type="number" step="0.01" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
          </div>

          <div className="rounded-lg bg-muted p-3 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>R$ {subtotal.toFixed(2)}</span>
            </div>
            {fee > 0 && (
              <div className="flex justify-between">
                <span>Taxa de entrega</span>
                <span>R$ {fee.toFixed(2)}</span>
              </div>
            )}
            {disc > 0 && (
              <div className="flex justify-between text-success">
                <span>Desconto</span>
                <span>-R$ {disc.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold border-t mt-1 pt-1">
              <span>Total</span>
              <span>R$ {newTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => setShowConfirm(true)} disabled={saving || !customerName.trim()}>
            Salvar Alterações
          </Button>
        </DialogFooter>
      </DialogContent>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar alterações</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja salvar as alterações no pedido #{order.order_number}? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmSave}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
