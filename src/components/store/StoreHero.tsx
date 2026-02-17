import { useState } from "react";
import { MapPin, Clock, Truck, Package, CreditCard, Info, Phone, X } from "lucide-react";
import defaultBanner from "@/assets/store-banner-default.jpg";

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
}: StoreHeroProps) {
  const [showPanel, setShowPanel] = useState<"hours" | "info" | null>(null);
  const schedule = parseSchedule(openingHours);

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
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-background bg-card shadow-xl sm:h-28 sm:w-28">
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
                <span className="font-semibold text-foreground">{estimatedPrepTime || "30-45min"}</span>
              </div>
            )}
            {pickupActive && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Package className="h-4 w-4" />
                <span>Retirada</span>
                <span className="font-semibold text-foreground">15min</span>
              </div>
            )}
          </div>

          {/* Quick action buttons */}
          <div className="mt-4 flex items-center gap-6">
            <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <CreditCard className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Pagamentos</span>
            </button>
            <button
              onClick={() => setShowPanel(showPanel === "hours" ? null : "hours")}
              className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full ${showPanel === "hours" ? "bg-primary/10 text-primary" : "bg-muted"}`}>
                <Clock className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Horários</span>
            </button>
            <button
              onClick={() => setShowPanel(showPanel === "info" ? null : "info")}
              className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full ${showPanel === "info" ? "bg-primary/10 text-primary" : "bg-muted"}`}>
                <Info className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Informações</span>
            </button>
          </div>

          {/* Info panels */}
          {showPanel === "hours" && schedule && (
            <div className="mt-3 w-full max-w-sm rounded-xl border bg-card p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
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

          {showPanel === "info" && (
            <div className="mt-3 w-full max-w-sm rounded-xl border bg-card p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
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
            <div className="mt-3 flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
              <span className="text-sm font-semibold text-destructive">
                Loja fechada no momento
              </span>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-sm font-medium text-green-600">Aberto agora</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
