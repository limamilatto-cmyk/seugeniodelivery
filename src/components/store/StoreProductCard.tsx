import { Plus } from "lucide-react";

interface ProductData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
}

type MenuLayout = "grid" | "list" | "compact";

const COLOR_MAP: Record<string, string> = {
  default: "",
  warm: "hsl(20,90%,48%)",
  cool: "hsl(210,80%,50%)",
  dark: "hsl(0,0%,15%)",
  nature: "hsl(142,60%,35%)",
  purple: "hsl(270,70%,50%)",
};

interface StoreProductCardProps {
  product: ProductData;
  onAdd: () => void;
  disabled?: boolean;
  layout?: MenuLayout;
  menuColor?: string;
}

export function StoreProductCard({ product, onAdd, disabled, layout = "grid", menuColor = "default" }: StoreProductCardProps) {
  const priceColor = COLOR_MAP[menuColor] || undefined;

  if (layout === "compact") {
    return (
      <button
        onClick={onAdd}
        disabled={disabled}
        className={`group flex w-full items-center gap-2 rounded-lg border bg-card px-3 py-2 text-left transition-all ${disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-sm"}`}
      >
        <span className="text-lg shrink-0">{product.emoji || "🍽️"}</span>
        <span className="flex-1 text-xs font-medium truncate">{product.name}</span>
        <span className="text-xs font-bold shrink-0" style={priceColor ? { color: priceColor } : undefined}>
          R$ {product.price.toFixed(2)}
        </span>
        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
          <Plus className="h-3 w-3" />
        </div>
      </button>
    );
  }

  if (layout === "list") {
    return (
      <button
        onClick={onAdd}
        disabled={disabled}
        className={`group flex w-full items-center gap-4 rounded-xl border bg-card p-4 text-left transition-all ${disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-md"}`}
      >
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-muted">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="h-full w-full rounded-xl object-cover" />
          ) : (
            <span className="text-2xl">{product.emoji || "🍽️"}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold">{product.name}</h3>
          {product.description && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{product.description}</p>}
          <span className="mt-1 text-sm font-bold" style={priceColor ? { color: priceColor } : undefined}>
            R$ {product.price.toFixed(2)}
          </span>
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform group-hover:scale-110">
          <Plus className="h-4 w-4" />
        </div>
      </button>
    );
  }

  // Default grid layout
  return (
    <button
      onClick={onAdd}
      disabled={disabled}
      className={`group flex w-full items-start gap-3 rounded-2xl border bg-card p-3 text-left transition-all sm:p-4 ${disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-md"}`}
    >
      <div className="flex flex-1 flex-col gap-1 min-w-0">
        <h3 className="text-sm font-semibold text-foreground sm:text-base">{product.name}</h3>
        {product.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{product.description}</p>
        )}
        <span className="mt-1 text-sm font-bold" style={priceColor ? { color: priceColor } : undefined}>
          R$ {product.price.toFixed(2)}
        </span>
      </div>
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted sm:h-24 sm:w-24">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} className="h-full w-full rounded-xl object-cover" />
        ) : (
          <span className="text-3xl">{product.emoji || "🍽️"}</span>
        )}
        <div className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform group-hover:scale-110">
          <Plus className="h-4 w-4" />
        </div>
      </div>
    </button>
  );
}
