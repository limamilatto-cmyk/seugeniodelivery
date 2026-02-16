import { useState } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  CheckCircle2,
  Store,
  Truck,
  ShoppingBag,
  UtensilsCrossed,
  Tag,
  X,
  Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { usePhase4 } from "@/contexts/Phase4Context";
import type { Coupon } from "@/types/delivery";

type CheckoutStep = "address" | "payment" | "review";

interface CheckoutCartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji: string;
  addons?: { id: string; name: string; price: number; qty: number }[];
  addonsTotal?: number;
  secondFlavor?: { id: string; name: string; price: number; emoji: string | null };
}

const PAYMENT_OPTIONS = [
  { id: "pix", name: "PIX", icon: "📱" },
  { id: "dinheiro", name: "Dinheiro", icon: "💵" },
  { id: "credito", name: "Cartão de Crédito", icon: "💳" },
  { id: "debito", name: "Cartão de Débito", icon: "💳" },
];

export default function CheckoutPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { coupons, updateCoupon } = usePhase4();

  const cartFromState = (location.state?.cart ?? []) as CheckoutCartItem[];
  const storeId = location.state?.storeId as string | undefined;
  const storeName = location.state?.storeName as string | undefined;
  const tableNumber = location.state?.tableNumber as string | null;
  const tableId = location.state?.tableId as string | null;

  const isTableOrder = !!tableId && !!tableNumber;

  // For table orders: skip address step, go straight to payment
  const [step, setStep] = useState<CheckoutStep>(isTableOrder ? "payment" : "address");
  const [submitting, setSubmitting] = useState(false);

  // Address (only for non-table orders)
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">("delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");

  // Table order: customer name goes to notes
  const [tableCustomerName, setTableCustomerName] = useState("");
  const [tableNotes, setTableNotes] = useState("");

  // Payment
  const [selectedPayment, setSelectedPayment] = useState("pix");
  const [changeFor, setChangeFor] = useState("");

  // Coupon
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const subtotal = cartFromState.reduce((s, i) => s + (i.price + (i.addonsTotal || 0)) * i.qty, 0);
  const deliveryFee = isTableOrder ? 0 : deliveryType === "pickup" ? 0 : 5;

  // Calculate coupon discount
  const couponDiscount = (() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.type === "percentual") return Math.round(subtotal * (appliedCoupon.value / 100) * 100) / 100;
    if (appliedCoupon.type === "valor_fixo") return Math.min(appliedCoupon.value, subtotal);
    if (appliedCoupon.type === "frete_gratis") return deliveryFee;
    return 0;
  })();

  const total = Math.max(0, subtotal + deliveryFee - couponDiscount);

  const applyCoupon = () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    setCouponError("");

    // Simulate a tiny delay for UX
    setTimeout(() => {
      const found = coupons.find((c) => c.code === code);
      if (!found) { setCouponError("Cupom não encontrado"); setValidatingCoupon(false); return; }
      if (!found.active) { setCouponError("Este cupom está inativo"); setValidatingCoupon(false); return; }
      if (new Date(found.validUntil) < new Date()) { setCouponError("Cupom expirado"); setValidatingCoupon(false); return; }
      if (new Date(found.validFrom) > new Date()) { setCouponError("Cupom ainda não está válido"); setValidatingCoupon(false); return; }
      if (found.usedCount >= found.maxUses) { setCouponError("Cupom esgotado"); setValidatingCoupon(false); return; }
      if (found.minOrder && subtotal < found.minOrder) { setCouponError(`Pedido mínimo de R$ ${found.minOrder.toFixed(2)}`); setValidatingCoupon(false); return; }

      setAppliedCoupon(found);
      setCouponError("");
      setValidatingCoupon(false);
      toast({ title: "🎉 Cupom aplicado!", description: found.type === "percentual" ? `${found.value}% de desconto` : found.type === "valor_fixo" ? `R$ ${found.value.toFixed(2)} de desconto` : "Frete grátis" });
    }, 400);
  };

  const removeCouponApplied = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
  };

  const canProceedAddress = name.trim() && phone.trim() && (deliveryType === "pickup" || (street.trim() && number.trim() && neighborhood.trim()));
  const canProceedPayment = !!selectedPayment;

  const handleFinalize = async () => {
    if (!storeId) {
      toast({ title: "Erro", description: "Loja não identificada.", variant: "destructive" });
      return;
    }

    // Verify store is still active
    const { data: storeCheck } = await supabase
      .from("stores")
      .select("is_active")
      .eq("id", storeId)
      .maybeSingle();

    if (!storeCheck?.is_active) {
      toast({ title: "Loja fechada", description: "Esta loja não está aceitando pedidos no momento.", variant: "destructive" });
      return;
    }

    setSubmitting(true);

    const items = cartFromState.map((ci) => ({
      id: ci.id,
      name: ci.secondFlavor
        ? `½ ${ci.name} + ½ ${ci.secondFlavor.name}`
        : ci.name,
      price: ci.price,
      qty: ci.qty,
      emoji: ci.emoji,
      addons: ci.addons || [],
      secondFlavor: ci.secondFlavor || null,
    }));

    const orderId = crypto.randomUUID();

    // Build notes
    let orderNotes = "";
    if (isTableOrder) {
      orderNotes = `Mesa ${tableNumber}`;
      if (tableCustomerName.trim()) {
        orderNotes += ` | Cliente: ${tableCustomerName.trim()}`;
      }
      if (tableNotes.trim()) {
        orderNotes += ` | ${tableNotes.trim()}`;
      }
    } else {
      if (changeFor && selectedPayment === "dinheiro") {
        orderNotes = `Troco para R$ ${changeFor}`;
      }
    }

    const fullAddress = isTableOrder
      ? `Mesa ${tableNumber}`
      : deliveryType === "pickup"
        ? "Retirada no local"
        : `${street}, ${number}${complement ? ` - ${complement}` : ""} - ${neighborhood}`;

    const orderPayload: any = {
      id: orderId,
      store_id: storeId,
      customer_name: isTableOrder
        ? (tableCustomerName.trim() || `Mesa ${tableNumber}`)
        : name,
      customer_phone: isTableOrder ? null : phone,
      customer_address: fullAddress,
      items: items as any,
      status: "novo",
      origin: isTableOrder ? "mesa" : "loja",
      payment_method: selectedPayment,
      subtotal,
      delivery_fee: deliveryFee,
      discount: couponDiscount,
      total,
      notes: orderNotes ? (appliedCoupon ? `${orderNotes} | Cupom: ${appliedCoupon.code}` : orderNotes) : (appliedCoupon ? `Cupom: ${appliedCoupon.code}` : null),
    };

    if (tableId) {
      orderPayload.table_id = tableId;
    }

    const { error } = await supabase
      .from("store_orders")
      .insert(orderPayload);

    setSubmitting(false);

    if (error) {
      toast({ title: "Erro ao criar pedido", description: error.message, variant: "destructive" });
      return;
    }

    // Increment coupon usage
    if (appliedCoupon) {
      updateCoupon(appliedCoupon.id, { usedCount: appliedCoupon.usedCount + 1 });
    }

    navigate(`/${slug}/acompanhar/${orderId}`, { replace: true });
  };

  if (cartFromState.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12 space-y-4">
            <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
            <h2 className="font-display text-xl font-bold">Carrinho vazio</h2>
            <p className="text-muted-foreground">Adicione itens ao carrinho antes de finalizar.</p>
            <Button onClick={() => navigate(`/${slug}`)}>Voltar ao Cardápio</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Steps differ for table orders vs regular
  const allSteps: { key: CheckoutStep; label: string; icon: React.ReactNode }[] = isTableOrder
    ? [
        { key: "payment", label: "Pagamento", icon: <CreditCard className="h-4 w-4" /> },
        { key: "review", label: "Confirmar", icon: <CheckCircle2 className="h-4 w-4" /> },
      ]
    : [
        { key: "address", label: "Entrega", icon: <MapPin className="h-4 w-4" /> },
        { key: "payment", label: "Pagamento", icon: <CreditCard className="h-4 w-4" /> },
        { key: "review", label: "Confirmar", icon: <CheckCircle2 className="h-4 w-4" /> },
      ];

  const stepIndex = allSteps.findIndex((s) => s.key === step);

  const handleBack = () => {
    if (stepIndex === 0) {
      navigate(`/${slug}${isTableOrder ? `?mesa=${tableNumber}&table_id=${tableId}` : ""}`);
    } else {
      setStep(allSteps[stepIndex - 1].key);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="font-display text-lg font-bold">Finalizar Pedido</span>
          <div className="ml-auto flex items-center gap-2">
            {isTableOrder && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                <UtensilsCrossed className="h-3 w-3" />
                Mesa {tableNumber}
              </span>
            )}
            {storeName && <span className="text-sm text-muted-foreground">{storeName}</span>}
          </div>
        </div>
      </header>

      {/* Steps indicator */}
      <div className="mx-auto max-w-2xl px-4 py-4">
        <div className="flex items-center justify-between">
          {allSteps.map((s, idx) => (
            <div key={s.key} className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                  idx <= stepIndex
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {idx + 1}
              </div>
              <span className={`hidden text-sm font-medium sm:inline ${idx <= stepIndex ? "text-foreground" : "text-muted-foreground"}`}>
                {s.label}
              </span>
              {idx < allSteps.length - 1 && (
                <div className={`mx-2 h-px w-8 sm:w-16 ${idx < stepIndex ? "bg-primary" : "bg-border"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-32 space-y-4">
        {/* Step: Address (only for non-table orders) */}
        {step === "address" && !isTableOrder && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Tipo de Entrega</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={deliveryType} onValueChange={(v) => setDeliveryType(v as "delivery" | "pickup")} className="grid grid-cols-2 gap-3">
                  <Label htmlFor="delivery" className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors ${deliveryType === "delivery" ? "border-primary bg-primary/5" : "border-border"}`}>
                    <RadioGroupItem value="delivery" id="delivery" className="sr-only" />
                    <Truck className="h-6 w-6" />
                    <span className="text-sm font-medium">Delivery</span>
                  </Label>
                  <Label htmlFor="pickup" className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors ${deliveryType === "pickup" ? "border-primary bg-primary/5" : "border-border"}`}>
                    <RadioGroupItem value="pickup" id="pickup" className="sr-only" />
                    <Store className="h-6 w-6" />
                    <span className="text-sm font-medium">Retirada</span>
                  </Label>
                </RadioGroup>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Seus Dados</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Nome</Label>
                  <Input id="name" placeholder="Seu nome completo" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" placeholder="(11) 99999-9999" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
                </div>
              </CardContent>
            </Card>

            {deliveryType === "delivery" && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="h-4 w-4" /> Endereço de Entrega
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 space-y-1.5">
                      <Label htmlFor="street">Rua</Label>
                      <Input id="street" placeholder="Nome da rua" value={street} onChange={(e) => setStreet(e.target.value)} maxLength={200} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="num">Nº</Label>
                      <Input id="num" placeholder="Nº" value={number} onChange={(e) => setNumber(e.target.value)} maxLength={10} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="complement">Complemento</Label>
                    <Input id="complement" placeholder="Apto, bloco..." value={complement} onChange={(e) => setComplement(e.target.value)} maxLength={100} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="neighborhood">Bairro</Label>
                    <Input id="neighborhood" placeholder="Bairro" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} maxLength={100} />
                  </div>
                </CardContent>
              </Card>
            )}

            <Button className="w-full h-12 rounded-xl text-base" disabled={!canProceedAddress} onClick={() => setStep("payment")}>
              Continuar para Pagamento
            </Button>
          </div>
        )}

        {/* Step: Payment */}
        {step === "payment" && (
          <div className="space-y-4">
            {/* Table info banner */}
            {isTableOrder && (
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="flex items-center gap-3 py-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <UtensilsCrossed className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-bold text-lg">Mesa {tableNumber}</p>
                    <p className="text-xs text-muted-foreground">Pedido presencial — sem taxa de entrega</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Customer name for table orders (optional, goes to notes) */}
            {isTableOrder && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Identificação (opcional)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="table-name">Seu nome</Label>
                    <Input
                      id="table-name"
                      placeholder="Ex: João"
                      value={tableCustomerName}
                      onChange={(e) => setTableCustomerName(e.target.value)}
                      maxLength={100}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Para identificar seu pedido na cozinha
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="table-notes">Observações</Label>
                    <Textarea
                      id="table-notes"
                      placeholder="Alguma observação? (opcional)"
                      value={tableNotes}
                      onChange={(e) => setTableNotes(e.target.value)}
                      maxLength={300}
                      rows={2}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4" /> Forma de Pagamento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {PAYMENT_OPTIONS.map((pm) => (
                  <Label
                    key={pm.id}
                    htmlFor={`pay-${pm.id}`}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 transition-colors ${
                      selectedPayment === pm.id ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment}>
                      <RadioGroupItem value={pm.id} id={`pay-${pm.id}`} />
                    </RadioGroup>
                    <span className="text-lg">{pm.icon}</span>
                    <span className="text-sm font-medium">{pm.name}</span>
                  </Label>
                ))}
                {selectedPayment === "dinheiro" && (
                  <div className="mt-3 space-y-1.5">
                    <Label htmlFor="change">Troco para</Label>
                    <Input id="change" placeholder="R$ 50,00 (opcional)" value={changeFor} onChange={(e) => setChangeFor(e.target.value)} maxLength={10} />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Coupon */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Tag className="h-4 w-4" /> Cupom de Desconto
                </CardTitle>
              </CardHeader>
              <CardContent>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-lg border-2 border-primary bg-primary/5 p-3">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-primary" />
                      <div>
                        <span className="font-mono font-bold text-sm text-primary">{appliedCoupon.code}</span>
                        <p className="text-xs text-muted-foreground">
                          {appliedCoupon.type === "percentual" && `${appliedCoupon.value}% de desconto`}
                          {appliedCoupon.type === "valor_fixo" && `R$ ${appliedCoupon.value.toFixed(2)} de desconto`}
                          {appliedCoupon.type === "frete_gratis" && "Frete grátis"}
                          {couponDiscount > 0 && ` (-R$ ${couponDiscount.toFixed(2)})`}
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={removeCouponApplied}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Digite o código"
                        value={couponCode}
                        onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponError(""); }}
                        className="font-mono uppercase"
                        maxLength={30}
                        onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                      />
                      <Button variant="outline" onClick={applyCoupon} disabled={!couponCode.trim() || validatingCoupon}>
                        {validatingCoupon ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
                      </Button>
                    </div>
                    {couponError && <p className="text-xs text-destructive">{couponError}</p>}
                  </div>
                )}
              </CardContent>
            </Card>

            <Button className="w-full h-12 rounded-xl text-base" disabled={!canProceedPayment} onClick={() => setStep("review")}>
              Revisar Pedido
            </Button>
          </div>
        )}

        {/* Step: Review */}
        {step === "review" && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Itens do Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {cartFromState.map((item, idx) => (
                  <div key={idx} className="text-sm space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span>
                        {item.emoji} {item.qty}x{" "}
                        {item.secondFlavor
                          ? `½ ${item.name} + ½ ${item.secondFlavor.name}`
                          : item.name}
                      </span>
                      <span className="font-medium">R$ {(item.price * item.qty).toFixed(2)}</span>
                    </div>
                    {item.addons && item.addons.length > 0 && (
                      <div className="ml-6 space-y-0.5">
                        {item.addons.map((addon) => (
                          <div key={addon.id} className="flex justify-between text-xs text-muted-foreground">
                            <span>+ {addon.name} {addon.qty > 1 ? `x${addon.qty}` : ""}</span>
                            {addon.price > 0 && <span>R$ {(addon.price * addon.qty).toFixed(2)}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="py-4 space-y-2 text-sm">
                {isTableOrder ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Local</span>
                      <span className="font-medium flex items-center gap-1">
                        <UtensilsCrossed className="h-3 w-3" />
                        Mesa {tableNumber}
                      </span>
                    </div>
                    {tableCustomerName.trim() && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Cliente</span>
                        <span>{tableCustomerName}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Entrega</span>
                      <span>{deliveryType === "pickup" ? "Retirada no local" : `${street}, ${number} - ${neighborhood}`}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Contato</span>
                      <span>{phone}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pagamento</span>
                  <span>{PAYMENT_OPTIONS.find((p) => p.id === selectedPayment)?.name}</span>
                </div>
                {tableNotes.trim() && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Observação</span>
                    <span className="text-right max-w-[200px]">{tableNotes}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="py-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>R$ {subtotal.toFixed(2)}</span>
                </div>
                {!isTableOrder && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxa de entrega</span>
                    <span>{deliveryFee === 0 ? "Grátis" : `R$ ${deliveryFee.toFixed(2)}`}</span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-success">
                    <span className="flex items-center gap-1">
                      <Tag className="h-3 w-3" />
                      Cupom ({appliedCoupon?.code})
                    </span>
                    <span>-R$ {couponDiscount.toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">R$ {total.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>

            <Button className="w-full h-14 rounded-xl text-base font-bold" onClick={handleFinalize} disabled={submitting}>
              {submitting ? "Enviando..." : `Confirmar Pedido • R$ ${total.toFixed(2)}`}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
