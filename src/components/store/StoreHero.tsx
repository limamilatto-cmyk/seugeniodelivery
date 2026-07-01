import { useEffect, useState } from "react";
import { MapPin, Clock, Truck, Package, CreditCard, Info, Phone, X, Wallet, QrCode, Banknote, Bike } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import defaultBanner from "@/assets/store-banner-default.jpg";
import { parsePrepTimes } from "@/utils/prepTimes";

interface StoreHeroProps {
  name: string;
  description: string | null;
  address: string | null;
  estimatedPrepTime: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  openingHours?: string | null;
  deliveryActive?: boolean;
  pickupActive?: boolean;
  isStoreActive?: boolean;
  phone?: string | null;
  storeId?: string | null;
}

function parseSchedule(openingHours: string | null | undefined) {
  const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
  if (!openingHours) return null;
  try {
    const schedule = JSON.parse(openingHours);
    return DAYS.map((day) => ({
      day,
      ...schedule[day],
    }));
  } catch {
    // Simple string format
    return DAYS.map((day) => ({ day, open: openingHours, close: "", closed: false }));
  }
}

export function StoreHero({
  name,
  description,
  address,
  estimatedPrepTime,
  logoUrl,
  bannerUrl,
  openingHours,
  deliveryActive = true,
  pickupActive = true,
  isStoreActive = true,
  phone,
  storeId,
}: StoreHeroProps) {
  const [showPanel, setShowPanel] = useState<"hours" | "info" | "payments" | "fees" | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<Array<{ id: string; name: string; method: string; icon: string; fee: number }>>([]);
  const [deliveryZones, setDeliveryZones] = useState<Array<{ id: string; name: string; fee: number; estimated_time: string | null }>>([]);
  const schedule = parseSchedule(openingHours);
  const times = parsePrepTimes(estimatedPrepTime);

  useEffect(() => {
    if (!storeId) return;
    const fetchPayments = () =>
      supabase
        .from("store_payment_methods")
        .select("id, name, method, icon, fee")
        .eq("store_id", storeId)
        .eq("enabled", true)
        .order("sort_order", { ascending: true })
        .then(({ data }) => setPaymentMethods(data || []));
    const fetchZones = () =>
      supabase
        .from("store_delivery_zones")
        .select("id, name, fee, estimated_time")
        .eq("store_id", storeId)
        .eq("is_active", true)
        .order("fee", { ascending: true })
        .then(({ data }) => setDeliveryZones((data || []) as any));
    fetchPayments();
    fetchZones();
    const channel = supabase
      .channel(`store_hero_${storeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_delivery_zones", filter: `store_id=eq.${storeId}` },
        () => fetchZones()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_payment_methods", filter: `store_id=eq.${storeId}` },
        () => fetchPayments()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [storeId]);

  const methodIcon = (m: string) => {
    const k = m.toLowerCase();
    if (k.includes("pix")) return <QrCode className="h-4 w-4 text-primary" />;
    if (k.includes("dinheiro") || k.includes("cash")) return <Banknote className="h-4 w-4 text-emerald-600" />;
    if (k.includes("cart") || k.includes("card")) return <CreditCard className="h-4 w-4 text-blue-600" />;
    return <Wallet className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <div className="relative w-full">
      {/* Banner image */}
      <div className="h-40 w-full overflow-hidden sm:h-52">
        <img
          src={bannerUrl || defaultBanner}
          alt={`Banner de ${name}`}
          className="h-full w-full object-cover"
        />
      </div>

      {/* Centered logo overlapping banner */}
      <div className="relative mx-auto max-w-5xl px-4">
        <div className="flex flex-col items-center -mt-14 sm:-mt-16">
          {/* Logo */}
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-white shadow-xl sm:h-28 sm:w-28">
            {logoUrl ? (
              <img src={logoUrl} alt={name} className="h-full w-full rounded-xl object-cover" />
            ) : (
              <span className="text-4xl font-bold text-primary sm:text-5xl">
                {name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {/* Store name & description */}
          <h1 className="mt-3 font-display text-xl font-bold text-foreground text-center sm:text-2xl">
            {name}
          </h1>
          {(description || address) && (
            <p className="mt-1 text-sm text-primary text-center">
              {address || description}
            </p>
          )}

          {/* Delivery & pickup badges */}
          <div className="mt-3 flex items-center gap-4">
            {deliveryActive && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Truck className="h-4 w-4" />
                <span>Entrega</span>
                <span className="font-semibold text-foreground">{times.delivery || "30-45min"}</span>
              </div>
            )}
            {pickupActive && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Package className="h-4 w-4" />
                <span>Retirada</span>
                <span className="font-semibold text-foreground">{times.pickup || "15min"}</span>
              </div>
            )}
          </div>

          {/* Quick action buttons */}
          <div className="mt-4 flex items-center gap-6">
            <button
              onClick={() => setShowPanel(showPanel === "payments" ? null : "payments")}
              className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors group"
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-all border border-slate-200/50 shadow-sm ${showPanel === "payments" ? "bg-primary/10 text-primary border-primary/20" : "bg-gradient-to-b from-white to-slate-100 group-hover:to-white"}`}>
                <CreditCard className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Pagamentos</span>
            </button>
            {deliveryActive && (
              <button
                onClick={() => setShowPanel(showPanel === "fees" ? null : "fees")}
                className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors group"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-all border border-slate-200/50 shadow-sm ${showPanel === "fees" ? "bg-primary/10 text-primary border-primary/20" : "bg-gradient-to-b from-white to-slate-100 group-hover:to-white"}`}>
                  <Bike className="h-4 w-4" />
                </div>
                <span className="text-[11px]">Taxas</span>
              </button>
            )}
            <button
              onClick={() => setShowPanel(showPanel === "hours" ? null : "hours")}
              className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors group"
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-all border border-slate-200/50 shadow-sm ${showPanel === "hours" ? "bg-primary/10 text-primary border-primary/20" : "bg-gradient-to-b from-white to-slate-100 group-hover:to-white"}`}>
                <Clock className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Horários</span>
            </button>
            <button
              onClick={() => setShowPanel(showPanel === "info" ? null : "info")}
              className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors group"
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-all border border-slate-200/50 shadow-sm ${showPanel === "info" ? "bg-primary/10 text-primary border-primary/20" : "bg-gradient-to-b from-white to-slate-100 group-hover:to-white"}`}>
                <Info className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Informações</span>
            </button>
          </div>

          {/* Info panels */}
          {showPanel === "hours" && schedule && (
            <div className="mt-3 w-full max-w-sm rounded-xl border bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" /> Horários
                </h3>
                <button onClick={() => setShowPanel(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-1">
                {schedule.map((s: any) => (
                  <div key={s.day} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{s.day}</span>
                    {s.closed ? (
                      <span className="text-destructive text-xs font-medium">Fechado</span>
                    ) : s.close ? (
                      <span className="font-medium text-foreground">{s.open} - {s.close}</span>
                    ) : (
                      <span className="font-medium text-foreground">{s.open}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {showPanel === "fees" && (
            <div className="mt-3 w-full max-w-sm rounded-xl border bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Bike className="h-4 w-4 text-primary" /> Taxas de Entrega
                </h3>
                <button onClick={() => setShowPanel(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {deliveryZones.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum bairro cadastrado.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {deliveryZones.map((z) => (
                    <div key={z.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MapPin className="h-4 w-4 text-primary shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{z.name}</p>
                          {z.estimated_time && (
                            <p className="text-[11px] text-muted-foreground">{z.estimated_time}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-foreground shrink-0">
                        {Number(z.fee) === 0 ? "R$ 0,00" : `R$ ${Number(z.fee).toFixed(2)}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {showPanel === "payments" && (
            <div className="mt-3 w-full max-w-sm rounded-xl border bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-primary" /> Formas de Pagamento
                </h3>
                <button onClick={() => setShowPanel(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {paymentMethods.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma forma de pagamento configurada.</p>
              ) : (
                <div className="space-y-2">
                  {paymentMethods.map((pm) => (
                    <div key={pm.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2">
                      <div className="flex items-center gap-2.5">
                        {methodIcon(pm.method)}
                        <span className="text-sm font-medium text-foreground">{pm.name}</span>
                      </div>
                      {pm.fee > 0 && (
                        <span className="text-[11px] text-muted-foreground">+{pm.fee}%</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {showPanel === "info" && (
            <div className="mt-3 w-full max-w-sm rounded-xl border bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Info className="h-4 w-4 text-primary" /> Informações
                </h3>
                <button onClick={() => setShowPanel(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2.5">
                {address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <span className="text-sm text-foreground">{address}</span>
                  </div>
                )}
                {phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                    <a href={`tel:${phone}`} className="text-sm text-primary hover:underline">{phone}</a>
                  </div>
                )}
                {description && (
                  <div className="flex items-start gap-2">
                    <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <span className="text-sm text-foreground">{description}</span>
                  </div>
                )}
                {estimatedPrepTime && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-foreground">Preparo: {estimatedPrepTime}</span>
                  </div>
                )}
              </div>
            </div>
          )}

           {/* Store active status */}
           {!isStoreActive ? (
             <div className="mt-4 flex flex-col items-center gap-2">
               <div className="flex items-center gap-2 rounded-full bg-destructive px-5 py-2 shadow-lg shadow-destructive/20 border border-destructive/20 transition-all hover:scale-105">
                 <div className="h-2.5 w-2.5 rounded-full bg-white animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                 <span className="text-sm font-bold text-white uppercase tracking-wider">
                   Loja Fechada no Momento
                 </span>
               </div>
               <p className="text-[11px] font-medium text-destructive/80 bg-destructive/5 px-3 py-1 rounded-full border border-destructive/10 italic">
                 Você pode visualizar o cardápio, mas os pedidos estão desativados.
               </p>
             </div>
           ) : (
             <div className="mt-4 flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 border border-emerald-100/50 shadow-sm">
               <div className="relative flex h-2 w-2">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
               </div>
               <span className="text-xs font-bold text-emerald-600 uppercase tracking-wide">Aberto Agora</span>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}
