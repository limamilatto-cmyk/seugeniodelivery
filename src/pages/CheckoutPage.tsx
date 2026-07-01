import { useState, useEffect, useMemo } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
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
  ClipboardList,
  User,
  MessageCircle,
  Copy,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { usePhase4 } from "@/contexts/Phase4Context";
import type { Coupon } from "@/types/delivery";
import { getNextStoreOrderNumber } from "@/utils/orderCounter";

type CheckoutStep = "summary" | "customer" | "delivery" | "payment";

interface CheckoutCartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji: string;
  addons?: { id: string; name: string; price: number; qty: number }[];
  addonsTotal?: number;
  secondFlavor?: { id: string; name: string; price: number; emoji: string | null };
  category?: string;
  description?: string;
  print_role?: string;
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
  const [storeId, setStoreId] = useState<string | undefined>(location.state?.storeId as string | undefined);

  // Fallback: resolve storeId pelo slug da URL caso não venha no state (ex.: refresh da página)
  useEffect(() => {
    if (storeId || !slug) return;
    supabase
      .from("stores")
      .select("id")
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.id) setStoreId(data.id);
      });
  }, [storeId, slug]);
  const storeName = location.state?.storeName as string | undefined;
  const storePhone = location.state?.storePhone as string | null;
  const pixKey = location.state?.pixKey as string | null;
  const pixQrcodeUrl = location.state?.pixQrcodeUrl as string | null;
  const tableNumber = location.state?.tableNumber as string | null;
  const tableId = location.state?.tableId as string | null;

  const isTableOrder = !!tableId && !!tableNumber;

  const [step, setStep] = useState<CheckoutStep>("summary");
  const [submitting, setSubmitting] = useState(false);

  // Observations
  const [notes, setNotes] = useState("");

  // Customer data
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  // Delivery
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">(isTableOrder ? "pickup" : "delivery");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [zoneId, setZoneId] = useState<string>("");
  const [zones, setZones] = useState<Array<{ id: string; name: string; fee: number; estimated_time: string | null; min_order_for_free: number | null }>>([]);
  const [zonesLoading, setZonesLoading] = useState(true);

  useEffect(() => {
    if (!storeId) return;
    const fetchZones = async () => {
      setZonesLoading(true);
      const { data } = await supabase
        .from("store_delivery_zones")
        .select("id,name,fee,estimated_time,min_order_for_free")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .order("fee", { ascending: true });
      setZones(data || []);
      setZonesLoading(false);
    };
    fetchZones();
    const channel = supabase
      .channel(`delivery_zones_${storeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_delivery_zones", filter: `store_id=eq.${storeId}` },
        () => fetchZones()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [storeId]);

  const selectedZone = useMemo(() => zones.find((z) => z.id === zoneId) || null, [zones, zoneId]);

  const [zoneError, setZoneError] = useState<string>("");

  // Se a zona selecionada deixar de existir (desativada/excluída), limpa seleção e alerta
  useEffect(() => {
    if (zonesLoading) return;
    if (!zoneId) return;
    if (zones.some((z) => z.id === zoneId)) return;
    setZoneId("");
    setNeighborhood("");
    const msg = "O bairro selecionado não está mais disponível. Escolha outro.";
    setZoneError(msg);
    toast({ title: "Bairro indisponível", description: msg, variant: "destructive" });
  }, [zones, zoneId, zonesLoading, toast]);

  // Payment
  const [selectedPayment, setSelectedPayment] = useState("pix");
  const [changeFor, setChangeFor] = useState("");

  // Coupon
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const subtotal = useMemo(
    () => cartFromState.reduce((s, i) => s + (i.price + (i.addonsTotal || 0)) * i.qty, 0),
    [cartFromState]
  );

  const deliveryFee = useMemo(() => {
    if (isTableOrder || deliveryType === "pickup") return 0;
    if (!selectedZone) return 0;
    const fee = Number(selectedZone.fee);
    if (!Number.isFinite(fee) || fee < 0) return 0;
    const minFree = Number(selectedZone.min_order_for_free);
    if (Number.isFinite(minFree) && minFree > 0 && subtotal >= minFree) return 0;
    return Math.round(fee * 100) / 100;
  }, [isTableOrder, deliveryType, selectedZone, subtotal]);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.type === "percentual") return Math.round(subtotal * (appliedCoupon.value / 100) * 100) / 100;
    if (appliedCoupon.type === "valor_fixo") return Math.min(appliedCoupon.value, subtotal);
    if (appliedCoupon.type === "frete_gratis") return deliveryFee;
    return 0;
  }, [appliedCoupon, subtotal, deliveryFee]);

  const total = useMemo(
    () => Math.max(0, subtotal + deliveryFee - couponDiscount),
    [subtotal, deliveryFee, couponDiscount]
  );

  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    setCouponError("");
    try {
      // 1) Tenta buscar no banco (cupons cadastrados pelo lojista)
      let dbFound: Coupon | null = null;
      if (storeId) {
        const { data } = await (supabase as any)
          .from("store_coupons")
          .select("*")
          .eq("store_id", storeId)
          .ilike("code", code)
          .maybeSingle();
        if (data) {
          dbFound = {
            id: data.id,
            code: data.code,
            type: data.type,
            value: Number(data.value),
            minOrder: data.min_order ?? undefined,
            maxUses: data.max_uses,
            usedCount: data.used_count,
            validFrom: new Date(data.valid_from),
            validUntil: new Date(data.valid_until),
            active: data.active,
            description: data.description ?? undefined,
          };
        }
      }
      const found = dbFound ?? coupons.find((c) => c.code.toUpperCase() === code) ?? null;
      if (!found) { setCouponError("Cupom não encontrado"); return; }
      if (!found.active) { setCouponError("Este cupom está inativo"); return; }
      if (new Date(found.validUntil) < new Date()) { setCouponError("Cupom expirado"); return; }
      if (new Date(found.validFrom) > new Date()) { setCouponError("Cupom ainda não está válido"); return; }
      if (found.usedCount >= found.maxUses) { setCouponError("Cupom esgotado"); return; }
      if (found.minOrder && subtotal < found.minOrder) { setCouponError(`Pedido mínimo de R$ ${found.minOrder.toFixed(2)}`); return; }
      setAppliedCoupon(found);
      setCouponError("");
      toast({ title: "🎉 Cupom aplicado!", description: found.type === "percentual" ? `${found.value}% de desconto` : found.type === "valor_fixo" ? `R$ ${found.value.toFixed(2)} de desconto` : "Frete grátis" });
    } finally {
      setValidatingCoupon(false);
    }
  };

  const removeCouponApplied = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
  };

  const canProceedCustomer = name.trim() && phone.trim();
  const canProceedDelivery = isTableOrder || deliveryType === "pickup" || (street.trim() && number.trim() && (zones.length === 0 ? neighborhood.trim() : !!zoneId));

  const buildWhatsAppMessage = (orderNumber?: number) => {
    let msg = `🛒 *Novo Pedido${orderNumber ? ` #${orderNumber}` : ""}*\n`;
    msg += `📋 *${storeName || "Loja"}*\n\n`;

    msg += `👤 *Cliente:* ${name}\n`;
    msg += `📞 *Telefone:* ${phone}\n\n`;

    msg += `📦 *Itens:*\n`;
    cartFromState.forEach((item) => {
      const itemName = item.secondFlavor ? `½ ${item.name} + ½ ${item.secondFlavor.name}` : item.name;
      msg += `• ${item.emoji || "🍽️"} ${item.qty}x *${itemName}* — R$ ${(item.price * item.qty).toFixed(2)}\n`;
      
      // Include details/description (like "arroz, feijao, farofa")
      if (item.description) {
        msg += `   📝 _${item.description.trim()}_\n`;
      }

      // List all addons/extras
      if (item.addons && item.addons.length > 0) {
        item.addons.forEach((addon) => {
          msg += `   ﹂+ ${addon.name}${addon.qty > 1 ? ` x${addon.qty}` : ""}${addon.price > 0 ? ` R$ ${(addon.price * addon.qty).toFixed(2)}` : " (Grátis)"}\n`;
        });
      }
    });

    msg += `\n`;

    if (isTableOrder) {
      msg += `🍽️ *Mesa:* ${tableNumber}\n`;
    } else if (deliveryType === "pickup") {
      msg += `🏪 *Retirada no local*\n`;
    } else {
      msg += `🛵 *Entrega:* ${street}, ${number}${complement ? ` - ${complement}` : ""} - ${neighborhood}\n`;
    }

    msg += `💳 *Pagamento:* ${PAYMENT_OPTIONS.find((p) => p.id === selectedPayment)?.name}\n`;
    if (selectedPayment === "dinheiro" && changeFor) {
      msg += `💵 *Troco para:* R$ ${changeFor}\n`;
    }

    if (notes.trim()) {
      msg += `📝 *Obs:* ${notes}\n`;
    }

    if (couponDiscount > 0) {
      msg += `🏷️ *Cupom:* ${appliedCoupon?.code} (-R$ ${couponDiscount.toFixed(2)})\n`;
    }

    msg += `\n`;
    msg += `💰 *Subtotal:* R$ ${subtotal.toFixed(2)}\n`;
    if (deliveryFee > 0) msg += `🛵 *Taxa:* R$ ${deliveryFee.toFixed(2)}\n`;
    if (couponDiscount > 0) msg += `🏷️ *Desconto:* -R$ ${couponDiscount.toFixed(2)}\n`;
    msg += `✅ *Total: R$ ${total.toFixed(2)}*`;

    return msg;
  };

  const sendWhatsApp = (orderNumber?: number) => {
    if (!storePhone) return;
    const cleanPhone = storePhone.replace(/\D/g, "");
    const phoneWithCountry = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
    const message = buildWhatsAppMessage(orderNumber);
    const url = `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const handleFinalize = async () => {
    if (!storeId) {
      toast({ title: "Erro", description: "Loja não identificada.", variant: "destructive" });
      return;
    }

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
      name: ci.secondFlavor ? `½ ${ci.name} + ½ ${ci.secondFlavor.name}` : ci.name,
      price: ci.price,
      qty: ci.qty,
      emoji: ci.emoji,
      addons: ci.addons || [],
      secondFlavor: ci.secondFlavor || null,
      category: ci.category || null,
      description: ci.description || null,
      print_role: ci.print_role || 'kitchen',
    }));

    const orderId = crypto.randomUUID();

    let orderNotes = "";
    if (isTableOrder) {
      orderNotes = `Mesa ${tableNumber}`;
      if (name.trim()) orderNotes += ` | Cliente: ${name.trim()}`;
    }
    if (notes.trim()) {
      orderNotes += orderNotes ? ` | ${notes.trim()}` : notes.trim();
    }
    if (changeFor && selectedPayment === "dinheiro") {
      const changeNote = `Troco para R$ ${changeFor}`;
      orderNotes += orderNotes ? ` | ${changeNote}` : changeNote;
    }

    const fullAddress = isTableOrder
      ? `Mesa ${tableNumber}`
      : deliveryType === "pickup"
        ? "Retirada no local"
        : `${street}, ${number}${complement ? ` - ${complement}` : ""} - ${neighborhood}`;

    const orderPayload: any = {
      id: orderId,
      store_id: storeId,
      customer_name: isTableOrder ? (name.trim() || `Mesa ${tableNumber}`) : name,
      customer_phone: phone || null,
      customer_address: fullAddress,
      items: items as any,
      status: "novo",
      origin: isTableOrder ? "mesa" : "loja",
      payment_method: selectedPayment,
      subtotal,
      delivery_fee: deliveryFee,
      discount: couponDiscount,
      total,
      notes: orderNotes
        ? (appliedCoupon ? `${orderNotes} | Cupom: ${appliedCoupon.code}` : orderNotes)
        : (appliedCoupon ? `Cupom: ${appliedCoupon.code}` : null),
    };

    if (tableId) {
      orderPayload.table_id = tableId;
    }

    const { orderNumber, error: counterError } = await getNextStoreOrderNumber(storeId);
    if (counterError || !orderNumber) {
      setSubmitting(false);
      toast({ title: "Erro ao numerar pedido", description: counterError || "Não foi possível calcular o número do pedido.", variant: "destructive" });
      return;
    }

    orderPayload.order_number = orderNumber;

    const { data: insertedOrder, error } = await supabase
      .from("store_orders")
      .insert(orderPayload)
      .select("order_number")
      .single();

    setSubmitting(false);

    if (error) {
      toast({ title: "Erro ao criar pedido", description: error.message, variant: "destructive" });
      return;
    }

    if (appliedCoupon) {
      updateCoupon(appliedCoupon.id, { usedCount: appliedCoupon.usedCount + 1 });
    }

    // Send WhatsApp message to store
    if (storePhone) {
      sendWhatsApp(insertedOrder?.order_number);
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

  const allSteps: { key: CheckoutStep; label: string; icon: React.ReactNode }[] = isTableOrder
    ? [
        { key: "summary", label: "Resumo", icon: <ClipboardList className="h-4 w-4" /> },
        { key: "customer", label: "Dados", icon: <User className="h-4 w-4" /> },
        { key: "payment", label: "Pagamento", icon: <CreditCard className="h-4 w-4" /> },
      ]
    : [
        { key: "summary", label: "Resumo", icon: <ClipboardList className="h-4 w-4" /> },
        { key: "customer", label: "Dados", icon: <User className="h-4 w-4" /> },
        { key: "delivery", label: "Entrega", icon: <MapPin className="h-4 w-4" /> },
        { key: "payment", label: "Pagamento", icon: <CreditCard className="h-4 w-4" /> },
      ];

  const stepIndex = allSteps.findIndex((s) => s.key === step);

  const handleBack = () => {
    if (stepIndex === 0) {
      navigate(`/${slug}${isTableOrder ? `?mesa=${tableNumber}&table_id=${tableId}` : ""}`);
    } else {
      setStep(allSteps[stepIndex - 1].key);
    }
  };

  const goNext = () => {
    if (stepIndex < allSteps.length - 1) {
      setStep(allSteps[stepIndex + 1].key);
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
        {/* Step 1: Summary + Observations */}
        {step === "summary" && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <ClipboardList className="h-4 w-4" /> Resumo do Pedido
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {cartFromState.map((item, idx) => (
                  <div key={idx} className="text-sm space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span>
                        {item.emoji} {item.qty}x{" "}
                        {item.secondFlavor ? `½ ${item.name} + ½ ${item.secondFlavor.name}` : item.name}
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
                <Separator className="my-2" />
                <div className="flex justify-between font-medium">
                  <span>Subtotal</span>
                  <span>R$ {subtotal.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Observações</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Alguma observação? Ex: sem cebola, ponto da carne... (opcional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={300}
                  rows={3}
                />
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

            <Button className="w-full h-12 rounded-xl text-base" onClick={goNext}>
              Continuar
            </Button>
          </div>
        )}

        {/* Step 2: Customer data */}
        {step === "customer" && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="h-4 w-4" /> Seus Dados
                </CardTitle>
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

            <Button className="w-full h-12 rounded-xl text-base" disabled={!canProceedCustomer} onClick={goNext}>
              {isTableOrder ? "Continuar para Pagamento" : "Continuar para Entrega"}
            </Button>
          </div>
        )}

        {/* Step 3: Delivery (skipped for table orders) */}
        {step === "delivery" && !isTableOrder && (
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
                    {zonesLoading ? (
                      <div className="space-y-2">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-3 w-40" />
                      </div>
                    ) : zones.length > 0 ? (
                      <Select
                        value={zoneId}
                        onValueChange={(v) => {
                          setZoneId(v);
                          const z = zones.find((zn) => zn.id === v);
                          if (z) setNeighborhood(z.name);
                          setZoneError("");
                        }}
                      >
                        <SelectTrigger id="neighborhood">
                          <SelectValue placeholder="Selecione seu bairro" />
                        </SelectTrigger>
                        <SelectContent>
                          {zones.map((z) => (
                            <SelectItem key={z.id} value={z.id}>
                              <div className="flex w-full items-center justify-between gap-4">
                                <span>{z.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  R$ {Number(z.fee).toFixed(2)}
                                  {z.estimated_time ? ` • ${z.estimated_time}` : ""}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input id="neighborhood" placeholder="Bairro" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} maxLength={100} />
                    )}
                    {selectedZone && (
                      <p className="text-xs text-muted-foreground">
                        Taxa: <strong>R$ {Number(selectedZone.fee).toFixed(2)}</strong>
                        {selectedZone.min_order_for_free && subtotal >= selectedZone.min_order_for_free ? " (grátis - pedido mínimo atingido)" : ""}
                      </p>
                    )}
                    {zoneError && !selectedZone && (
                      <p className="text-xs text-destructive">{zoneError}</p>
                    )}
                    {!selectedZone && !zoneError && zones.length > 0 && (
                      <p className="text-xs text-muted-foreground">Selecione um bairro para calcular a taxa.</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <Button className="w-full h-12 rounded-xl text-base" disabled={!canProceedDelivery} onClick={goNext}>
              Continuar para Pagamento
            </Button>
          </div>
        )}

        {/* Step 4: Payment + Confirm */}
        {step === "payment" && (
          <div className="space-y-4">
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
                {selectedPayment === "pix" && pixKey && (
                  <div className="mt-4 rounded-xl border-2 border-primary/30 bg-primary/5 p-4 space-y-3">
                    <p className="text-sm font-medium text-primary flex items-center gap-2">
                      📱 Dados PIX para pagamento
                    </p>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Chave PIX:</p>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(pixKey);
                          toast({ title: "Chave PIX copiada!" });
                        }}
                        className="w-full flex items-center justify-between font-mono text-sm font-bold bg-background rounded-lg px-3 py-2 border hover:bg-accent transition-colors text-left"
                      >
                        <span className="break-all">{pixKey}</span>
                        <Copy className="h-4 w-4 ml-2 shrink-0 text-muted-foreground" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">QR Code:</p>
                      <div className="flex justify-center">
                        <div className="h-48 w-48 rounded-lg border bg-white p-3 flex items-center justify-center">
                          <QRCodeSVG value={pixKey} size={168} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Review summary */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Resumo Final</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cliente</span>
                  <span>{name || (isTableOrder ? `Mesa ${tableNumber}` : "—")}</span>
                </div>
                {phone && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Telefone</span>
                    <span>{phone}</span>
                  </div>
                )}
                {isTableOrder ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Local</span>
                    <span className="flex items-center gap-1"><UtensilsCrossed className="h-3 w-3" /> Mesa {tableNumber}</span>
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Entrega</span>
                    <span className="text-right max-w-[200px]">
                      {deliveryType === "pickup" ? "Retirada no local" : `${street}, ${number} - ${neighborhood}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pagamento</span>
                  <span>{PAYMENT_OPTIONS.find((p) => p.id === selectedPayment)?.name}</span>
                </div>
                {notes.trim() && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Obs</span>
                    <span className="text-right max-w-[200px]">{notes}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>R$ {subtotal.toFixed(2)}</span>
                </div>
                {!isTableOrder && deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxa de entrega</span>
                    <span>R$ {deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-success">
                    <span className="flex items-center gap-1"><Tag className="h-3 w-3" /> Cupom ({appliedCoupon?.code})</span>
                    <span>-R$ {couponDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">R$ {total.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>

            <Button className="w-full h-14 rounded-xl text-base font-bold" onClick={handleFinalize} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-5 w-5" />
                  Confirmar Pedido • R$ {total.toFixed(2)}
                </>
              )}
            </Button>

            {storePhone && (
              <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
                <MessageCircle className="h-3 w-3" />
                Ao confirmar, o pedido será enviado via WhatsApp para a loja
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
