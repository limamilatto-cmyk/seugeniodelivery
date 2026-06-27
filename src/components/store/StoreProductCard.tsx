import { Plus } from "lucide-react";
import placeholderAsset from "@/assets/produto-placeholder.jpeg.asset.json";
const genioMascote = placeholderAsset.url;

// Emojis "vazios"/padrão que devem cair no placeholder do mascote
const isPlaceholderEmoji = (e?: string | null) => !e || e.trim() === "" || e === "🍽️" || e === "🍽";

interface ProductData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
  minSizePrice?: number;
}

type MenuLayout = "grid" | "list" | "compact";

const COLOR_MAP: Record<string, string> = {
  default: "",
  warm: "hsl(20,90%,48%)",
  cool: "hsl(210,80%,50%)",
  dark: "hsl(0,0%,15%)",
  nature: "hsl(142,60%,35%)",
  purple: "hsl(270,70%,50%)",
  custom: "", // handled separately
};

const FONT_MAP: Record<string, string> = {
  default: "Inter, sans-serif",
  modern: "Plus Jakarta Sans, sans-serif",
  elegant: "Georgia, serif",
  rounded: "Nunito, sans-serif",
};

const BORDER_MAP: Record<string, string> = {
  none: "rounded-none",
  small: "rounded-md",
  medium: "rounded-xl",
  large: "rounded-3xl",
};

interface StoreProductCardProps {
  product: ProductData;
  onAdd: () => void;
  disabled?: boolean;
  layout?: MenuLayout;
  menuColor?: string;
  menuFont?: string;
  menuBorderRadius?: string;
  menuButtonStyle?: string;
  menuCustomColor?: string;
}

export function StoreProductCard({ product, onAdd, disabled, layout = "grid", menuColor = "default", menuFont = "default", menuBorderRadius = "medium", menuButtonStyle = "filled", menuCustomColor }: StoreProductCardProps) {
  const priceColor = menuColor === "custom" && menuCustomColor ? menuCustomColor : (COLOR_MAP[menuColor] || undefined);
  const fontFamily = FONT_MAP[menuFont] || undefined;
  const borderClass = BORDER_MAP[menuBorderRadius] || "rounded-xl";

  const addBtnClasses = (() => {
    if (menuButtonStyle === "outline") return "border-2 bg-transparent";
    if (menuButtonStyle === "soft") return "";
    return "text-white"; // filled
  })();

  const addBtnStyle = (() => {
    const c = priceColor || "hsl(var(--primary))";
    if (menuButtonStyle === "filled") return { backgroundColor: c, color: "white" };
    if (menuButtonStyle === "outline") return { borderColor: c, color: c, backgroundColor: "transparent" };
    return { backgroundColor: `${c}20`, color: c }; // soft
  })();

  if (layout === "compact") {
    return (
      <button
        onClick={onAdd}
        disabled={disabled}
        style={fontFamily ? { fontFamily } : undefined}
        className={`group flex w-full items-center gap-2 ${borderClass} border bg-white px-3 py-2 text-left transition-all ${disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-sm"}`}
      >
        {isPlaceholderEmoji(product.emoji) ? (
          <img src={genioMascote} alt="" className="h-6 w-6 shrink-0 object-contain" />
        ) : (
          <span className="text-lg shrink-0">{product.emoji}</span>
        )}
        <span className="flex-1 text-xs font-medium truncate">{product.name}</span>
        <span className="text-xs font-bold shrink-0" style={priceColor ? { color: priceColor } : undefined}>
          {product.minSizePrice ? `A partir de R$ ${product.minSizePrice.toFixed(2)}` : `R$ ${product.price.toFixed(2)}`}
        </span>
        <div className={`flex h-5 w-5 items-center justify-center rounded-full ${addBtnClasses}`} style={addBtnStyle}>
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
        style={fontFamily ? { fontFamily } : undefined}
        className={`group flex w-full items-center gap-4 ${borderClass} border bg-white p-4 text-left transition-all ${disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-md"}`}
      >
        <div className={`relative flex h-16 w-16 shrink-0 items-center justify-center ${borderClass} bg-gradient-to-b from-white to-slate-50 border border-slate-100`}>
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className={`h-full w-full ${borderClass} object-cover`} />
          ) : (
            isPlaceholderEmoji(product.emoji) ? (
              <img src={genioMascote} alt="" className="h-12 w-12 object-contain" />
            ) : (
              <span className="text-2xl">{product.emoji}</span>
            )
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold">{product.name}</h3>
          {product.description && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{product.description}</p>}
          <span className="mt-1 text-sm font-bold" style={priceColor ? { color: priceColor } : undefined}>
            {product.minSizePrice ? `A partir de R$ ${product.minSizePrice.toFixed(2)}` : `R$ ${product.price.toFixed(2)}`}
          </span>
        </div>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-md transition-transform group-hover:scale-110 ${addBtnClasses}`} style={addBtnStyle}>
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
      style={fontFamily ? { fontFamily } : undefined}
      className={`group flex w-full items-center gap-3 ${borderClass} border bg-white p-3 text-left transition-all sm:p-4 ${disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-md"}`}
    >
      <div className={`relative flex h-20 w-20 shrink-0 items-center justify-center ${borderClass} bg-gradient-to-b from-white to-slate-50 border border-slate-100 sm:h-24 sm:w-24`}>
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} className={`h-full w-full ${borderClass} object-cover`} />
        ) : (
            isPlaceholderEmoji(product.emoji) ? (
              <img src={genioMascote} alt="" className="h-16 w-16 object-contain" />
            ) : (
              <span className="text-3xl">{product.emoji}</span>
            )
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground sm:text-base truncate">{product.name}</h3>
          <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full shadow-md transition-transform group-hover:scale-110 ${addBtnClasses}`} style={addBtnStyle}>
            <Plus className="h-4 w-4" />
          </div>
        </div>
        {product.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{product.description}</p>
        )}
        <span className="mt-1 text-sm font-bold" style={priceColor ? { color: priceColor } : undefined}>
          {product.minSizePrice ? `A partir de R$ ${product.minSizePrice.toFixed(2)}` : `R$ ${product.price.toFixed(2)}`}
        </span>
      </div>
    </button>
  );
}
