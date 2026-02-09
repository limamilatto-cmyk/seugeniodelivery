import { cn } from "@/lib/utils";

interface StatusCard {
  key: string;
  label: string;
  count: number;
  borderColor: string;
  activeColor: string;
}

interface OriginCard {
  key: string;
  label: string;
  count: number;
}

interface OrderStatusFiltersProps {
  statusCards: StatusCard[];
  originCards: OriginCard[];
  activeStatus: string;
  activeOrigin: string;
  onStatusChange: (status: string) => void;
  onOriginChange: (origin: string) => void;
}

export function OrderStatusFilters({
  statusCards,
  originCards,
  activeStatus,
  activeOrigin,
  onStatusChange,
  onOriginChange,
}: OrderStatusFiltersProps) {
  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {/* Por Situação */}
      <div className="flex-1 space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Por Situação</span>
        <div className="flex gap-2 flex-wrap">
          {statusCards.map((card) => (
            <button
              key={card.key}
              onClick={() => onStatusChange(card.key === activeStatus ? "todos" : card.key)}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-lg border-2 px-4 py-2.5 min-w-[100px] transition-all text-center cursor-pointer",
                card.key === activeStatus
                  ? `${card.activeColor} shadow-sm`
                  : `border-border bg-card hover:border-muted-foreground/30`
              )}
            >
              <span className="text-xs text-muted-foreground leading-tight">{card.label}</span>
              <span className={cn(
                "text-2xl font-bold font-display",
                card.key === activeStatus ? "text-foreground" : "text-foreground"
              )}>
                {card.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Por Tipo/Origem */}
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Por Origem</span>
        <div className="flex gap-2 flex-wrap">
          {originCards.map((card) => (
            <button
              key={card.key}
              onClick={() => onOriginChange(card.key === activeOrigin ? "todos" : card.key)}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg border-2 px-4 py-2.5 min-w-[80px] transition-all cursor-pointer",
                card.key === activeOrigin
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border bg-card hover:border-muted-foreground/30"
              )}
            >
              <span className="text-xs text-muted-foreground leading-tight">{card.label}</span>
              <span className="text-2xl font-bold font-display">{card.count}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
