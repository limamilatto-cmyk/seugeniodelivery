import { ShoppingCart, Plus, Minus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji: string;
}

interface StoreCartOverlayProps {
  cart: CartItem[];
  cartTotal: number;
  onUpdateQty: (id: string, delta: number) => void;
  onClose: () => void;
  onCheckout: () => void;
}

export function StoreCartOverlay({ cart, cartTotal, onUpdateQty, onClose, onCheckout }: StoreCartOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/30 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-3xl bg-background p-6 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground">Seu Carrinho</h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-muted-foreground hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="py-12 text-center">
            <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">Seu carrinho está vazio</p>
          </div>
        ) : (
          <div className="space-y-2">
            {cart.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-xl bg-muted/50 p-3">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{item.emoji}</span>
                  <div>
                    <div className="text-sm font-medium text-foreground">{item.name}</div>
                    <div className="text-xs text-muted-foreground">R$ {item.price.toFixed(2)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="flex h-7 w-7 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                    onClick={() => onUpdateQty(item.id, -1)}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold">{item.qty}</span>
                  <button
                    className="flex h-7 w-7 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                    onClick={() => onUpdateQty(item.id, 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}

            <div className="border-t pt-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-lg font-bold text-foreground">R$ {cartTotal.toFixed(2)}</span>
              </div>
              <Button className="w-full h-12 rounded-2xl text-base font-semibold" onClick={onCheckout}>
                Finalizar Pedido
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
