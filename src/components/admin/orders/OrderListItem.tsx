import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/delivery";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types/delivery";

const ORIGIN_LABELS: Record<string, string> = {
  loja: "Loja",
  pdv: "PDV",
  telefone: "Telefone",
  whatsapp: "WhatsApp",
};

const ORIGIN_COLORS: Record<string, string> = {
  loja: "bg-primary text-primary-foreground",
  pdv: "bg-info text-info-foreground",
  telefone: "bg-warning text-warning-foreground",
  whatsapp: "bg-success text-success-foreground",
};

interface OrderListItemProps {
  order: {
    id: string;
    order_number: number;
    customer_name: string;
    status: string;
    origin: string;
    total: number;
    created_at: string;
  };
  isSelected: boolean;
  onClick: () => void;
  onPrint: () => void;
}

export function OrderListItem({ order, isSelected, onClick, onPrint }: OrderListItemProps) {
  const formattedDate = new Date(order.created_at).toLocaleString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-lg border px-2.5 py-2 cursor-pointer transition-all hover:shadow-sm text-xs",
        isSelected
          ? "border-primary bg-primary/5 shadow-sm"
          : "border-border bg-card hover:border-primary/20"
      )}
    >
      {/* Origin badge */}
      <Badge className={cn("shrink-0 text-xs", ORIGIN_COLORS[order.origin] || "bg-muted text-muted-foreground")}>
        {ORIGIN_LABELS[order.origin] || order.origin}
      </Badge>

      {/* Order number */}
      <span className="font-display font-bold text-sm shrink-0">#{order.order_number}</span>

      {/* Status badge */}
      <Badge className={cn("shrink-0 text-xs", ORDER_STATUS_COLORS[order.status as OrderStatus] || "bg-muted")}>
        {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
      </Badge>

      {/* Customer name */}
      <span className="font-medium text-sm truncate flex-1">{order.customer_name}</span>

      {/* Price */}
      <span className="font-display font-bold text-sm shrink-0">
        R${order.total.toFixed(2)}
      </span>

      {/* Date */}
      <span className="text-xs text-muted-foreground shrink-0 hidden sm:inline">
        {formattedDate}
      </span>

      {/* Print button */}
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        onClick={(e) => {
          e.stopPropagation();
          onPrint();
        }}
      >
        <Printer className="h-4 w-4" />
      </Button>
    </div>
  );
}
