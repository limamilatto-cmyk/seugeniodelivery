import { useState, useMemo, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ShoppingBag, Plus, Minus, Search, Trash2, User, Phone, Check, PackageOpen, Maximize, Minimize, Pizza } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface PDVProduct {
  id: string;
  name: string;
  price: number;
  emoji: string;
  image_url: string | null;
  category_name: string;
}

interface PDVCartItem {
  product: PDVProduct;
  qty: number;
  sizeName?: string;
  itemKey: string; // unique key for cart (productId or productId__sizeId)
}

interface PizzaSize {
  id: string;
  name: string;
  sort_order: number;
}

interface PizzaProduct {
  id: string;
  name: string;
  emoji: string | null;
  image_url: string | null;
  category_name: string;
  category_id: string | null;
}

interface ProductPrice {
  product_id: string;
  size_id: string;
  price: number;
}

type PaymentMethod = "dinheiro" | "pix" | "credito" | "debito";
type OrderOrigin = "pdv" | "telefone" | "whatsapp";

const PAYMENT_OPTIONS = [
  { id: "dinheiro" as const, name: "Dinheiro", icon: "💵" },
  { id: "pix" as const, name: "PIX", icon: "📱" },
  { id: "credito" as const, name: "Crédito", icon: "💳" },
  { id: "debito" as const, name: "Débito", icon: "💳" },
];

export default function PDVPage() {
  const { store } = useOutletContext<{ store: CurrentStore | null }>();
  const { toast } = useToast();

  const [products, setProducts] = useState<PDVProduct[]>([]);
  const [pizzaProducts, setPizzaProducts] = useState<PizzaProduct[]>([]);
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);
  const [pizzaPrices, setPizzaPrices] = useState<ProductPrice[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [cart, setCart] = useState<PDVCartItem[]>([]);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("dinheiro");
  const [origin, setOrigin] = useState<OrderOrigin>("pdv");
  const [notes, setNotes] = useState("");
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPizzas, setShowPizzas] = useState(false);
  const [selectedPizzaSize, setSelectedPizzaSize] = useState<string | null>(null);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, []);

  useEffect(() => {
    if (!store) {
      setLoadingProducts(false);
      return;
    }

    const fetchAll = async () => {
      setLoadingProducts(true);

      // Fetch categories to know which are pizza (allow_half)
      const { data: categoriesData } = await supabase
        .from("store_categories")
        .select("id, name, allow_half")
        .eq("store_id", store.id)
        .eq("is_active", true);

      const pizzaCatIds = new Set(
        (categoriesData || []).filter((c: any) => c.allow_half).map((c: any) => c.id)
      );
      const catNameMap = new Map(
        (categoriesData || []).map((c: any) => [c.id, c.name])
      );

      // Fetch all active products
      const { data: allProducts } = await supabase
        .from("store_products")
        .select("id, name, price, emoji, image_url, category_id")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("sort_order");

      const regularProducts: PDVProduct[] = [];
      const pizzaProds: PizzaProduct[] = [];

      (allProducts || []).forEach((p: any) => {
        if (p.category_id && pizzaCatIds.has(p.category_id)) {
          pizzaProds.push({
            id: p.id,
            name: p.name,
            emoji: p.emoji || "🍕",
            image_url: p.image_url || null,
            category_name: catNameMap.get(p.category_id) || "Pizza",
            category_id: p.category_id,
          });
        } else {
          regularProducts.push({
            id: p.id,
            name: p.name,
            price: Number(p.price),
            emoji: p.emoji || "🍽️",
            image_url: p.image_url || null,
            category_name: catNameMap.get(p.category_id) || "Sem categoria",
          });
        }
      });

      setProducts(regularProducts);
      setPizzaProducts(pizzaProds);

      // Fetch pizza sizes and prices
      if (pizzaProds.length > 0) {
        const [{ data: sizesData }, { data: pricesData }] = await Promise.all([
          supabase
            .from("store_pizza_sizes")
            .select("id, name, sort_order")
            .eq("store_id", store.id)
            .eq("is_active", true)
            .order("sort_order"),
          supabase
            .from("store_product_prices")
            .select("product_id, size_id, price")
            .eq("store_id", store.id),
        ]);

        const sizes = (sizesData || []) as PizzaSize[];
        setPizzaSizes(sizes);
        setPizzaPrices((pricesData || []) as ProductPrice[]);
        if (sizes.length > 0) setSelectedPizzaSize(sizes[0].id);
      }

      setLoadingProducts(false);
    };

    fetchAll();
  }, [store]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.category_name)));
    return ["Todos", ...cats];
  }, [products]);

  const filtered = useMemo(() => {
    if (showPizzas) {
      if (!selectedPizzaSize) return [];
      const priceMap = new Map<string, number>();
      pizzaPrices.forEach((p) => priceMap.set(`${p.product_id}__${p.size_id}`, p.price));
      
      return pizzaProducts
        .filter((p) => {
          const price = priceMap.get(`${p.id}__${selectedPizzaSize}`) || 0;
          if (price <= 0) return false;
          if (search) return p.name.toLowerCase().includes(search.toLowerCase());
          return true;
        })
        .map((p) => ({
          ...p,
          price: priceMap.get(`${p.id}__${selectedPizzaSize}`) || 0,
        }));
    }
    return products.filter((p) => {
      const matchCategory = selectedCategory === "Todos" || p.category_name === selectedCategory;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [products, pizzaProducts, pizzaPrices, search, selectedCategory, showPizzas, selectedPizzaSize]);

  const addToCart = (product: { id: string; name: string; price: number; emoji: string | null; image_url: string | null }, sizeName?: string) => {
    const key = sizeName ? `${product.id}__${sizeName}` : product.id;
    const pdvProduct: PDVProduct = {
      id: product.id,
      name: sizeName ? `${product.name} (${sizeName})` : product.name,
      price: product.price,
      emoji: product.emoji || "🍽️",
      image_url: product.image_url,
      category_name: "",
    };

    setCart((prev) => {
      const exists = prev.find((i) => i.itemKey === key);
      if (exists) return prev.map((i) => (i.itemKey === key ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { product: pdvProduct, qty: 1, sizeName, itemKey: key }];
    });
  };

  const updateQty = (itemKey: string, delta: number) => {
    setCart((prev) =>
      prev.map((i) => (i.itemKey === itemKey ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (itemKey: string) => {
    setCart((prev) => prev.filter((i) => i.itemKey !== itemKey));
  };

  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const total = subtotal;

  const selectedSizeName = pizzaSizes.find((s) => s.id === selectedPizzaSize)?.name;

  const finalizeSale = async () => {
    if (!store) return;
    if (cart.length === 0) {
      toast({ title: "Carrinho vazio", description: "Adicione produtos para finalizar a venda", variant: "destructive" });
      return;
    }
    if (!customer.trim()) {
      toast({ title: "Cliente obrigatório", description: "Informe o nome do cliente", variant: "destructive" });
      return;
    }

    setSubmitting(true);

    const items = cart.map((i) => ({
      product_id: i.product.id,
      name: i.product.name,
      price: i.product.price,
      qty: i.qty,
      emoji: i.product.emoji,
    }));

    const { error } = await supabase.from("store_orders").insert({
      store_id: store.id,
      customer_name: customer.trim(),
      customer_phone: phone.trim() || null,
      items,
      origin,
      payment_method: paymentMethod,
      subtotal,
      delivery_fee: 0,
      discount: 0,
      total,
      notes: notes.trim() || null,
      status: "novo",
    });

    if (error) {
      toast({ title: "Erro ao registrar venda", description: error.message, variant: "destructive" });
      setSubmitting(false);
      return;
    }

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
      setSubmitting(false);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">PDV</h1>
          <p className="text-muted-foreground">Ponto de venda rápido</p>
        </div>
        <Button variant="outline" size="sm" onClick={toggleFullscreen} className="gap-2">
          {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          {isFullscreen ? "Sair" : "Tela Cheia"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Products - 3 cols */}
        <div className="lg:col-span-3 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar produto..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {/* Toggle between regular products and pizzas */}
          {pizzaProducts.length > 0 && (
            <div className="flex gap-2">
              <Button
                variant={!showPizzas ? "default" : "outline"}
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => setShowPizzas(false)}
              >
                🍽️ Produtos
              </Button>
              <Button
                variant={showPizzas ? "default" : "outline"}
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => setShowPizzas(true)}
              >
                <Pizza className="h-4 w-4" /> Pizzas
              </Button>
            </div>
          )}

          {/* Category / Size filters */}
          {showPizzas ? (
            pizzaSizes.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {pizzaSizes.map((size) => (
                  <Button
                    key={size.id}
                    variant={selectedPizzaSize === size.id ? "default" : "outline"}
                    size="sm"
                    className="shrink-0 rounded-full"
                    onClick={() => setSelectedPizzaSize(size.id)}
                  >
                    {size.name}
                  </Button>
                ))}
              </div>
            )
          ) : (
            categories.length > 1 && (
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
            )
          )}

          {loadingProducts ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <PackageOpen className="h-12 w-12 text-muted-foreground/30" />
              <p className="mt-4 text-lg font-medium text-muted-foreground">
                {showPizzas ? "Nenhum sabor disponível neste tamanho" : products.length === 0 ? "Nenhum produto cadastrado" : "Nenhum produto encontrado"}
              </p>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p: any) => (
                <Card
                  key={showPizzas ? `${p.id}__${selectedPizzaSize}` : p.id}
                  className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30 active:scale-[0.98]"
                  onClick={() => addToCart(p, showPizzas ? selectedSizeName : undefined)}
                >
                  <CardContent className="p-3 flex items-center gap-3">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-12 w-12 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <span className="text-2xl shrink-0">{p.emoji || "🍕"}</span>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{p.name}</div>
                      <div className="font-display text-sm font-bold text-primary">R$ {p.price.toFixed(2)}</div>
                    </div>
                    <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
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
                    <div key={item.itemKey} className="flex items-center gap-2 rounded-lg border p-2">
                      <span className="text-lg">{item.product.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{item.product.name}</div>
                        <div className="text-xs text-muted-foreground">
                          R$ {item.product.price.toFixed(2)} × {item.qty} = R$ {(item.product.price * item.qty).toFixed(2)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.itemKey, -1)}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.itemKey, 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(item.itemKey)}>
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
                      {PAYMENT_OPTIONS.map((pm) => (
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
                disabled={orderCompleted || submitting}
              >
                {orderCompleted ? (
                  <><Check className="mr-2 h-5 w-5" /> Venda Registrada!</>
                ) : submitting ? (
                  "Registrando..."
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
