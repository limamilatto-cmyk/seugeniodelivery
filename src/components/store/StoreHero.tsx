import { MapPin, Clock } from "lucide-react";
import defaultBanner from "@/assets/store-banner-default.jpg";

interface StoreHeroProps {
  name: string;
  description: string | null;
  address: string | null;
  estimatedPrepTime: string | null;
  logoUrl?: string | null;
}

export function StoreHero({ name, description, address, estimatedPrepTime, logoUrl }: StoreHeroProps) {
  return (
    <div className="relative w-full">
      {/* Banner image */}
      <div className="h-44 w-full overflow-hidden sm:h-56">
        <img
          src={defaultBanner}
          alt={`Banner de ${name}`}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      {/* Store info overlay */}
      <div className="relative mx-auto max-w-5xl px-4">
        <div className="-mt-12 flex items-end gap-4">
          {/* Logo */}
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-background bg-card shadow-lg sm:h-24 sm:w-24">
            {logoUrl ? (
              <img src={logoUrl} alt={name} className="h-full w-full rounded-xl object-cover" />
            ) : (
              <span className="text-3xl font-bold text-primary sm:text-4xl">
                {name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {/* Text info */}
          <div className="pb-1">
            <h1 className="font-display text-xl font-bold text-foreground sm:text-2xl">{name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">
              {description || "O melhor delivery da região"}
            </p>
          </div>
        </div>

        {/* Meta info */}
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {estimatedPrepTime || "30-50 min"}
          </span>
          {address && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              {address}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
