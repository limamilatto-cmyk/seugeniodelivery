import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Truck,
  PackageCheck,
  ArrowLeft,
  Phone,
  MapPin,
  Home,
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const STATUS_STEPS = [
  { key: "novo", label: "Pedido Recebido", icon: Clock, description: "Estamos verificando seu pedido" },
  { key: "preparando", label: "Preparando", icon: ChefHat, description: "Seu pedido está sendo preparado" },
  { key: "saiu_entrega", label: "Saiu para Entrega", icon: Truck, description: "O entregador está a caminho" },
  { key: "entregue", label: "Entregue", icon: PackageCheck, description: "Pedido entregue com sucesso!" },
] as const;

interface OrderData {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  items: any[];
  status: string;
  payment_method: string | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  notes: string | null;
  created_at: string;
}

export default function OrderTrackingPage() {
  const { slug, orderId } = useParams<{ slug: string; orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    if (!orderId) return;

    const fetchOrder = async () => {
      const { data, error } = await supabase
        .from("store_orders")
        .select("*")
        .eq("id", orderId)
        .single();

      if (!error && data) {
        setOrder(data as OrderData);
      }
      setLoading(false);
    };

    fetchOrder();

    // Realtime subscription
    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "store_orders", filter: `id=eq.${orderId}` },
        (payload) => {
          setOrder(payload.new as OrderData);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-12 space-y-4">
            <h2 className="font-display text-xl font-bold">Pedido não encontrado</h2>
            <p className="text-muted-foreground">Esse pedido não existe ou já foi removido.</p>
            <Button onClick={() => navigate(`/${slug}`)}>Voltar ao Início</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusIndex = STATUS_STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === "cancelado";
  const isDelivered = order.status === "entregue";
  const createdAt = new Date(order.created_at);
  const minutesAgo = Math.floor((now.getTime() - createdAt.getTime()) / 60000);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/${slug}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <span className="font-display text-lg font-bold">Pedido #{order.order_number}</span>
            <span className="ml-2 text-sm text-muted-foreground">
              {minutesAgo < 1 ? "agora" : `${minutesAgo} min atrás`}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        {/* Status banner */}
        <Card className={`overflow-hidden ${isCancelled ? "border-destructive" : isDelivered ? "border-success" : "border-primary"}`}>
          <div className={`p-6 text-center ${isCancelled ? "bg-destructive/10" : isDelivered ? "bg-success/10" : "bg-primary/10"}`}>
            {isCancelled ? (
              <>
                <h2 className="font-display text-xl font-bold text-destructive">Pedido Cancelado</h2>
                <p className="text-sm text-muted-foreground mt-1">Este pedido foi cancelado</p>
              </>
            ) : (
              <>
                <div className="mb-2">
                  {(() => {
                    const CurrentIcon = STATUS_STEPS[statusIndex]?.icon ?? Clock;
                    return <CurrentIcon className={`mx-auto h-10 w-10 ${isDelivered ? "text-success" : "text-primary"}`} />;
                  })()}
                </div>
                <h2 className={`font-display text-xl font-bold ${isDelivered ? "text-success" : "text-primary"}`}>
                  {STATUS_STEPS[statusIndex]?.label}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {STATUS_STEPS[statusIndex]?.description}
                </p>
              </>
            )}
          </div>
        </Card>

        {/* Timeline */}
        {!isCancelled && (
          <Card>
            <CardContent className="py-6">
              <div className="space-y-0">
                {STATUS_STEPS.map((s, idx) => {
                  const isCompleted = idx <= statusIndex;
                  const isCurrent = idx === statusIndex;
                  const StepIcon = s.icon;
                  return (
                    <div key={s.key} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                          isCompleted
                            ? isCurrent && !isDelivered
                              ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                              : "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {isCompleted && !isCurrent ? <CheckCircle2 className="h-5 w-5" /> : <StepIcon className="h-5 w-5" />}
                        </div>
                        {idx < STATUS_STEPS.length - 1 && (
                          <div className={`h-10 w-0.5 ${isCompleted && idx < statusIndex ? "bg-primary" : "bg-border"}`} />
                        )}
                      </div>
                      <div className="pb-6 pt-2">
                        <p className={`text-sm font-medium ${isCompleted ? "text-foreground" : "text-muted-foreground"}`}>{s.label}</p>
                        {isCurrent && <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Order details */}
        <Card>
          <CardContent className="py-4 space-y-3">
            <h3 className="font-display font-bold">Itens</h3>
            {(order.items as any[]).map((item: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span>
                  {item.emoji} {item.qty}x {item.name}
                </span>
                <span className="font-medium">R$ {(item.price * item.qty).toFixed(2)}</span>
              </div>
            ))}
            <Separator />
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>R$ {order.subtotal.toFixed(2)}</span>
              </div>
              {order.delivery_fee > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entrega</span>
                  <span>R$ {order.delivery_fee.toFixed(2)}</span>
                </div>
              )}
              {order.discount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Desconto</span>
                  <span>- R$ {order.discount.toFixed(2)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between font-bold text-base">
                <span>Total</span>
                <span className="text-primary">R$ {order.total.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Delivery info */}
        {order.customer_address && (
          <Card>
            <CardContent className="py-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{order.customer_address}</span>
              </div>
              {order.customer_phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{order.customer_phone}</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12 rounded-xl" onClick={() => navigate(`/${slug}`)}>
            <Home className="mr-2 h-4 w-4" /> Início
          </Button>
          <Button variant="outline" className="h-12 rounded-xl" onClick={() => navigate(`/${slug}/meus-pedidos`)}>
            Meus Pedidos
          </Button>
        </div>
      </div>
    </div>
  );
}
