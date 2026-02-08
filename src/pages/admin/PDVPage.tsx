import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ShoppingBag, Plus, Minus, Search, Trash2, User, Phone, Check } from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import { MOCK_PRODUCTS, type CartItem, type PaymentMethod, type OrderOrigin } from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";

const categories = ["Todos", ...Array.from(new Set(MOCK_PRODUCTS.map((p) => p.category)))];

export default function PDVPage() {
  const { addOrder, paymentMethods, cashRegister } = useStore();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("dinheiro");
  const [origin, setOrigin] = useState<OrderOrigin>("pdv");
  const [notes, setNotes] = useState("");
  const [orderCompleted, setOrderCompleted] = useState(false);

  const filtered = useMemo(() => {
    return MOCK_PRODUCTS.filter((p) => {
      if (!p.active) return false;
      const matchCategory = selectedCategory === "Todos" || p.category === selectedCategory;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [search, selectedCategory]);

  const addToCart = (product: typeof MOCK_PRODUCTS[0]) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.product.id === product.id);
      if (exists) return prev.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const total = subtotal;

  const finalizeSale = () => {
    if (cart.length === 0) {
      toast({ title: "Carrinho vazio", description: "Adicione produtos para finalizar a venda", variant: "destructive" });
      return;
    }
    if (!customer.trim()) {
      toast({ title: "Cliente obrigatório", description: "Informe o nome do cliente", variant: "destructive" });
      return;
    }

    addOrder({
      items: cart,
      status: "novo",
      origin,
      customer: customer.trim(),
      phone: phone.trim() || undefined,
      paymentMethod,
      subtotal,
      deliveryFee: 0,
      discount: 0,
      total,
      notes: notes.trim() || undefined,
    });

    setOrderCompleted(true);
    toast({ title: "✅ Venda finalizada!", description: `Pedido de ${customer} - R$ ${total.toFixed(2)}` });

    setTimeout(() => {
      setCart([]);
      setCustomer("");
      setPhone("");
      setNotes("");
      setPaymentMethod("dinheiro");
      setOrigin("pdv");
      setOrderCompleted(false);
    }, 1500);
  };

  const enabledPayments = paymentMethods.filter((pm) => pm.enabled);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">PDV</h1>
          <p className="text-muted-foreground">Ponto de venda rápido</p>
        </div>
        {cashRegister?.isOpen ? (
          <Badge className="bg-success text-success-foreground">Caixa Aberto</Badge>
        ) : (
          <Badge variant="outline" className="text-muted-foreground">Caixa Fechado</Badge>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Products - 3 cols */}
        <div className="lg:col-span-3 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar produto..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? "default" : "outline"}
                size="sm"
                className="shrink-0 rounded-full"
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <Card
                key={p.id}
                className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 active:scale-[0.98]"
                onClick={() => addToCart(p)}
              >
                <CardContent className="p-3 flex items-center gap-3">
                  <span className="text-2xl">{p.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.name}</div>
                    <div className="font-display text-sm font-bold text-primary">R$ {p.price.toFixed(2)}</div>
                  </div>
                  <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Cart - 2 cols */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="font-display flex items-center gap-2 text-lg">
                <ShoppingBag className="h-5 w-5" /> Venda Atual
                {cart.length > 0 && (
                  <Badge variant="secondary" className="ml-auto">{cart.reduce((s, i) => s + i.qty, 0)} itens</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {cart.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Clique em um produto para adicionar</p>
              ) : (
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex items-center gap-2 rounded-lg border p-2">
                      <span className="text-lg">{item.product.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{item.product.name}</div>
                        <div className="text-xs text-muted-foreground">
                          R$ {item.product.price.toFixed(2)} × {item.qty} = R$ {(item.product.price * item.qty).toFixed(2)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.product.id, -1)}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.product.id, 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(item.product.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Cliente *</label>
                  <div className="relative">
                    <User className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Nome" className="pl-8 h-9 text-sm" value={customer} onChange={(e) => setCustomer(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Telefone</label>
                  <div className="relative">
                    <Phone className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="(00) 00000-0000" className="pl-8 h-9 text-sm" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Pagamento</label>
                  <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {enabledPayments.map((pm) => (
                        <SelectItem key={pm.id} value={pm.id}>{pm.icon} {pm.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Origem</label>
                  <Select value={origin} onValueChange={(v) => setOrigin(v as OrderOrigin)}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdv">Balcão</SelectItem>
                      <SelectItem value="telefone">Telefone</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Observações</label>
                <Textarea placeholder="Sem cebola, bem passado..." className="text-sm h-16 resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>

              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>R$ {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold font-display">
                  <span>Total</span>
                  <span className="text-primary">R$ {total.toFixed(2)}</span>
                </div>
              </div>

              <Button
                className="w-full h-12 text-base font-display font-bold"
                size="lg"
                onClick={finalizeSale}
                disabled={orderCompleted}
              >
                {orderCompleted ? (
                  <><Check className="mr-2 h-5 w-5" /> Venda Registrada!</>
                ) : (
                  <>Finalizar Venda • R$ {total.toFixed(2)}</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
