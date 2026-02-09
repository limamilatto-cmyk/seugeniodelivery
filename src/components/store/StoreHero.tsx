import { MapPin, Clock, Truck, Package, CreditCard, Info } from "lucide-react";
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
}: StoreHeroProps) {
  // Simple open check based on current time vs opening_hours (e.g. "08:00 - 22:00")
  const isOpen = (() => {
    if (!openingHours) return null;
    const match = openingHours.match(/(\d{2}):(\d{2})\s*-\s*(\d{2}):(\d{2})/);
    if (!match) return null;
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const openMinutes = parseInt(match[1]) * 60 + parseInt(match[2]);
    const closeMinutes = parseInt(match[3]) * 60 + parseInt(match[4]);
    return currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
  })();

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
            <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Clock className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Horários</span>
            </button>
            <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Info className="h-4 w-4" />
              </div>
              <span className="text-[11px]">Informações</span>
            </button>
          </div>

          {/* Store active status */}
          {!isStoreActive ? (
            <div className="mt-3 flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
              <span className="text-sm font-semibold text-destructive">
                Loja fechada no momento
              </span>
            </div>
          ) : (
            <>
              {isOpen !== null && (
                <div className="mt-3 flex items-center gap-1.5">
                  <div className={`h-2 w-2 rounded-full ${isOpen ? "bg-green-500" : "bg-destructive"}`} />
                  <span className={`text-sm font-medium ${isOpen ? "text-green-600" : "text-destructive"}`}>
                    {isOpen ? "Aberto agora" : "Fechado"}
                  </span>
                </div>
              )}
              {isOpen === null && (
                <div className="mt-3 flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                  <span className="text-sm font-medium text-green-600">Aberto</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
