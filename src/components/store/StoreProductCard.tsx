import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProductData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
}

interface StoreProductCardProps {
  product: ProductData;
  onAdd: () => void;
  disabled?: boolean;
}

export function StoreProductCard({ product, onAdd, disabled }: StoreProductCardProps) {
  return (
    <button
      onClick={onAdd}
      disabled={disabled}
      className={`group flex w-full items-start gap-3 rounded-2xl border bg-card p-3 text-left transition-all sm:p-4 ${disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-md"}`}
    >
      {/* Info */}
      <div className="flex flex-1 flex-col gap-1 min-w-0">
        <h3 className="text-sm font-semibold text-foreground sm:text-base">{product.name}</h3>
        {product.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{product.description}</p>
        )}
        <span className="mt-1 text-sm font-bold text-foreground">
          R$ {product.price.toFixed(2)}
        </span>
      </div>

      {/* Image / Emoji */}
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted sm:h-24 sm:w-24">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full rounded-xl object-cover"
          />
        ) : (
          <span className="text-3xl">{product.emoji || "🍽️"}</span>
        )}
        {/* Add button */}
        <div className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform group-hover:scale-110">
          <Plus className="h-4 w-4" />
        </div>
      </div>
    </button>
  );
}
