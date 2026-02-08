import { useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  Tag,
  CheckCircle2,
  Store,
  Truck,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import { usePhase4 } from "@/contexts/Phase4Context";
import type { PaymentMethod, CartItem } from "@/types/delivery";
import { MOCK_PRODUCTS } from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";

type CheckoutStep = "address" | "payment" | "review";

interface CheckoutCartItem {
  id: number;
  name: string;
  price: number;
  qty: number;
  emoji: string;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addOrder, deliveryZones, paymentMethods } = useStore();
  const { coupons } = usePhase4();
  const { toast } = useToast();

  const cartFromState = (location.state?.cart ?? []) as CheckoutCartItem[];
  const [step, setStep] = useState<CheckoutStep>("address");

  // Address
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">("delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [selectedZone, setSelectedZone] = useState(deliveryZones.find((z) => z.active)?.id ?? "");

  // Payment
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>("pix");
  const [changeFor, setChangeFor] = useState("");

  // Coupon
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");

  const subtotal = cartFromState.reduce((s, i) => s + i.price * i.qty, 0);
  const zone = deliveryZones.find((z) => z.id === selectedZone);
  const deliveryFee = deliveryType === "pickup" ? 0 : (zone?.fee ?? 5);
  const isFreeDelivery = zone?.minOrderForFree && subtotal >= zone.minOrderForFree;

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const c = coupons.find((cp) => cp.id === appliedCoupon);
    if (!c) return 0;
    if (c.type === "percentual") return subtotal * (c.value / 100);
    if (c.type === "valor_fixo") return c.value;
    if (c.type === "frete_gratis") return isFreeDelivery ? 0 : deliveryFee;
    return 0;
  }, [appliedCoupon, subtotal, deliveryFee, coupons, isFreeDelivery]);

  const actualDeliveryFee = (() => {
    if (deliveryType === "pickup") return 0;
    if (isFreeDelivery) return 0;
    const c = appliedCoupon ? coupons.find((cp) => cp.id === appliedCoupon) : null;
    if (c?.type === "frete_gratis") return 0;
    return deliveryFee;
  })();

  const discount = appliedCoupon
    ? coupons.find((c) => c.id === appliedCoupon)?.type === "frete_gratis"
      ? 0
      : couponDiscount
    : 0;

  const total = subtotal + actualDeliveryFee - discount;

  const applyCoupon = () => {
    setCouponError("");
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!found) {
      setCouponError("Cupom inválido ou expirado");
      return;
    }
    if (found.usedCount >= found.maxUses) {
      setCouponError("Cupom esgotado");
      return;
    }
    if (found.minOrder && subtotal < found.minOrder) {
      setCouponError(`Pedido mínimo de R$ ${found.minOrder.toFixed(2)}`);
      return;
    }
    setAppliedCoupon(found.id);
    toast({ title: "Cupom aplicado!", description: `${found.description || found.code}` });
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
  };

  const enabledPayments = paymentMethods.filter((p) => p.enabled);

  const canProceedAddress = name.trim() && phone.trim() && (deliveryType === "pickup" || (street.trim() && number.trim() && neighborhood.trim()));
  const canProceedPayment = !!selectedPayment;

  const handleFinalize = () => {
    const cartItems: CartItem[] = cartFromState.map((ci) => {
      const product = MOCK_PRODUCTS.find((p) => p.id === ci.id)!;
      return { product, qty: ci.qty };
    });

    const fullAddress =
      deliveryType === "pickup"
        ? "Retirada no local"
        : `${street}, ${number}${complement ? ` - ${complement}` : ""} - ${neighborhood}`;

    const order = addOrder({
      items: cartItems,
      status: "novo",
      origin: "loja",
      customer: name,
      phone,
      address: fullAddress,
      paymentMethod: selectedPayment,
      subtotal,
      deliveryFee: actualDeliveryFee,
      discount,
      total,
      notes: changeFor && selectedPayment === "dinheiro" ? `Troco para R$ ${changeFor}` : undefined,
    });

    navigate(`/acompanhar/${order.id}`, { replace: true });
  };

  if (cartFromState.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12 space-y-4">
            <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
            <h2 className="font-display text-xl font-bold">Carrinho vazio</h2>
            <p className="text-muted-foreground">Adicione itens ao carrinho antes de finalizar.</p>
            <Button onClick={() => navigate("/")}>Voltar ao Cardápio</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const steps: { key: CheckoutStep; label: string; icon: React.ReactNode }[] = [
    { key: "address", label: "Entrega", icon: <MapPin className="h-4 w-4" /> },
    { key: "payment", label: "Pagamento", icon: <CreditCard className="h-4 w-4" /> },
    { key: "review", label: "Confirmar", icon: <CheckCircle2 className="h-4 w-4" /> },
  ];

  const stepIndex = steps.findIndex((s) => s.key === step);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => step === "address" ? navigate("/") : setStep(steps[stepIndex - 1].key)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="font-display text-lg font-bold">Finalizar Pedido</span>
        </div>
      </header>

      {/* Steps indicator */}
      <div className="mx-auto max-w-2xl px-4 py-4">
        <div className="flex items-center justify-between">
          {steps.map((s, idx) => (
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
              {idx < steps.length - 1 && (
                <div className={`mx-2 h-px w-8 sm:w-16 ${idx < stepIndex ? "bg-primary" : "bg-border"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-32 space-y-4">
        {/* Step 1: Address */}
        {step === "address" && (
          <div className="space-y-4">
            {/* Delivery type */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Tipo de Entrega</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={deliveryType} onValueChange={(v) => setDeliveryType(v as "delivery" | "pickup")} className="grid grid-cols-2 gap-3">
                  <Label
                    htmlFor="delivery"
                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors ${
                      deliveryType === "delivery" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroupItem value="delivery" id="delivery" className="sr-only" />
                    <Truck className="h-6 w-6" />
                    <span className="text-sm font-medium">Delivery</span>
                  </Label>
                  <Label
                    htmlFor="pickup"
                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors ${
                      deliveryType === "pickup" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroupItem value="pickup" id="pickup" className="sr-only" />
                    <Store className="h-6 w-6" />
                    <span className="text-sm font-medium">Retirada</span>
                  </Label>
                </RadioGroup>
              </CardContent>
            </Card>

            {/* Customer info */}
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

            {/* Address */}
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
                    <Label htmlFor="neighborhood">Bairro / Região</Label>
                    <div className="grid grid-cols-1 gap-2">
                      {deliveryZones.filter((z) => z.active).map((z) => (
                        <Label
                          key={z.id}
                          htmlFor={`zone-${z.id}`}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border-2 p-3 transition-colors ${
                            selectedZone === z.id ? "border-primary bg-primary/5" : "border-border"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <RadioGroup value={selectedZone} onValueChange={setSelectedZone}>
                              <RadioGroupItem value={z.id} id={`zone-${z.id}`} />
                            </RadioGroup>
                            <div>
                              <span className="text-sm font-medium">{z.name}</span>
                              <span className="ml-2 text-xs text-muted-foreground">{z.estimatedTime}</span>
                            </div>
                          </div>
                          <span className="text-sm font-medium">
                            {z.minOrderForFree && subtotal >= z.minOrderForFree ? (
                              <span className="text-success">Grátis</span>
                            ) : (
                              `R$ ${z.fee.toFixed(2)}`
                            )}
                          </span>
                        </Label>
                      ))}
                    </div>
                  </div>
                  <Input placeholder="Bairro" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} maxLength={100} />
                </CardContent>
              </Card>
            )}

            <Button className="w-full h-12 rounded-xl text-base" disabled={!canProceedAddress} onClick={() => setStep("payment")}>
              Continuar para Pagamento
            </Button>
          </div>
        )}

        {/* Step 2: Payment */}
        {step === "payment" && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4" /> Forma de Pagamento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {enabledPayments.map((pm) => (
                  <Label
                    key={pm.id}
                    htmlFor={`pay-${pm.id}`}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 transition-colors ${
                      selectedPayment === pm.id ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroup value={selectedPayment} onValueChange={(v) => setSelectedPayment(v as PaymentMethod)}>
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
                  <div className="flex items-center justify-between rounded-lg bg-success/10 p-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-success" />
                      <span className="text-sm font-medium">{coupons.find((c) => c.id === appliedCoupon)?.code}</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={removeCoupon}>
                      Remover
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Código do cupom"
                      value={couponCode}
                      onChange={(e) => { setCouponCode(e.target.value); setCouponError(""); }}
                      maxLength={30}
                    />
                    <Button variant="outline" onClick={applyCoupon}>
                      Aplicar
                    </Button>
                  </div>
                )}
                {couponError && <p className="mt-2 text-sm text-destructive">{couponError}</p>}
              </CardContent>
            </Card>

            <Button className="w-full h-12 rounded-xl text-base" disabled={!canProceedPayment} onClick={() => setStep("review")}>
              Revisar Pedido
            </Button>
          </div>
        )}

        {/* Step 3: Review */}
        {step === "review" && (
          <div className="space-y-4">
            {/* Items */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Itens do Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {cartFromState.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <span>
                      {item.emoji} {item.qty}x {item.name}
                    </span>
                    <span className="font-medium">R$ {(item.price * item.qty).toFixed(2)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Delivery info */}
            <Card>
              <CardContent className="py-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entrega</span>
                  <span>{deliveryType === "pickup" ? "Retirada no local" : `${street}, ${number} - ${neighborhood}`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pagamento</span>
                  <span>{paymentMethods.find((p) => p.id === selectedPayment)?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Contato</span>
                  <span>{phone}</span>
                </div>
              </CardContent>
            </Card>

            {/* Totals */}
            <Card>
              <CardContent className="py-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>R$ {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taxa de entrega</span>
                  <span className={actualDeliveryFee === 0 && deliveryType === "delivery" ? "text-success font-medium" : ""}>
                    {actualDeliveryFee === 0 ? "Grátis" : `R$ ${actualDeliveryFee.toFixed(2)}`}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Desconto</span>
                    <span>- R$ {discount.toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">R$ {total.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>

            <Button className="w-full h-14 rounded-xl text-base font-bold" onClick={handleFinalize}>
              Confirmar Pedido • R$ {total.toFixed(2)}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
