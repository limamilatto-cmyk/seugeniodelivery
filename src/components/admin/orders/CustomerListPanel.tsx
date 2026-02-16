import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Phone, MapPin, ShoppingBag, ChevronRight, ArrowLeft, MessageCircle, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/delivery";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types/delivery";

interface StoreOrder {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  status: string;
  origin: string;
  total: number;
  created_at: string;
}

interface CustomerGroup {
  phone: string;
  name: string;
  address: string | null;
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
  orders: StoreOrder[];
}

interface CustomerListPanelProps {
  orders: StoreOrder[];
}

export function CustomerListPanel({ orders }: CustomerListPanelProps) {
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerGroup | null>(null);

  const customers = useMemo(() => {
    const map = new Map<string, CustomerGroup>();

    for (const order of orders) {
      const phone = order.customer_phone?.replace(/\D/g, "") || "";
      if (!phone) continue;

      const existing = map.get(phone);
      if (existing) {
        existing.orderCount++;
        existing.totalSpent += order.total;
        if (order.created_at > existing.lastOrder) {
          existing.lastOrder = order.created_at;
          existing.name = order.customer_name;
          if (order.customer_address) existing.address = order.customer_address;
        }
        existing.orders.push(order);
      } else {
        map.set(phone, {
          phone,
          name: order.customer_name,
          address: order.customer_address,
          orderCount: 1,
          totalSpent: order.total,
          lastOrder: order.created_at,
          orders: [order],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.orderCount - a.orderCount);
  }, [orders]);

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q)
    );
  }, [customers, search]);

  const formatPhone = (phone: string) => {
    if (phone.length === 11) {
      return `(${phone.slice(0, 2)}) ${phone.slice(2, 7)}-${phone.slice(7)}`;
    }
    if (phone.length === 10) {
      return `(${phone.slice(0, 2)}) ${phone.slice(2, 6)}-${phone.slice(6)}`;
    }
    return phone;
  };

  // Detail view for a selected customer
  if (selectedCustomer) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedCustomer(null)}
          className="gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para clientes
        </Button>

        {/* Customer card */}
        <div className="rounded-xl border bg-card p-5 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-display text-lg font-bold">{selectedCustomer.name}</h3>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                <Phone className="h-3.5 w-3.5" />
                {formatPhone(selectedCustomer.phone)}
              </div>
              {selectedCustomer.address && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {selectedCustomer.address}
                </div>
              )}
              <a
                href={`https://wa.me/55${selectedCustomer.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-2 text-sm font-medium text-[#25D366] hover:underline"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar mensagem no WhatsApp
              </a>
            </div>
            <div className="text-right">
              <div className="text-2xl font-display font-bold text-primary">{selectedCustomer.orderCount}</div>
              <div className="text-xs text-muted-foreground">pedidos</div>
            </div>
          </div>

          {/* Loyalty points */}
          <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2">
            <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
            <div className="flex-1">
              <span className="font-display font-bold text-amber-600">{Math.floor(selectedCustomer.totalSpent)}</span>
              <span className="text-sm text-muted-foreground ml-1">pontos de fidelidade</span>
            </div>
            <span className="text-xs text-muted-foreground">(1 ponto por R$1)</span>
          </div>

          <div className="flex items-center gap-4 pt-2 border-t text-sm">
            <div>
              <span className="text-muted-foreground">Total gasto: </span>
              <span className="font-bold font-display">R$ {selectedCustomer.totalSpent.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Ticket médio: </span>
              <span className="font-bold font-display">
                R$ {(selectedCustomer.totalSpent / selectedCustomer.orderCount).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Customer orders */}
        <div className="space-y-1.5">
          <h4 className="text-sm font-medium text-muted-foreground">Pedidos do cliente</h4>
          {selectedCustomer.orders
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .map((order) => (
              <div
                key={order.id}
                className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm"
              >
                <span className="font-display font-bold">#{order.order_number}</span>
                <Badge className={cn("text-xs", ORDER_STATUS_COLORS[order.status as OrderStatus] || "bg-muted")}>
                  {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
                </Badge>
                <span className="flex-1 text-muted-foreground truncate">
                  {new Date(order.created_at).toLocaleDateString("pt-BR")}
                </span>
                <span className="font-display font-bold">R$ {order.total.toFixed(2)}</span>
              </div>
            ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar cliente por nome ou telefone..."
          className="pl-9 h-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Summary */}
      <div className="flex items-center gap-2 border-b pb-3">
        <span className="text-sm font-medium">Clientes</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {filtered.length}
        </span>
      </div>

      {/* Customer list */}
      <div className="space-y-2 max-h-[calc(100vh-340px)] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-40 rounded-lg border-2 border-dashed text-sm text-muted-foreground">
            Nenhum cliente encontrado.
          </div>
        ) : (
          filtered.map((customer) => (
            <div
              key={customer.phone}
              onClick={() => setSelectedCustomer(customer)}
              className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3 cursor-pointer transition-all hover:shadow-sm hover:border-primary/20"
            >
              {/* Avatar */}
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-primary font-bold text-sm">
                  {customer.name.charAt(0).toUpperCase()}
                </span>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{customer.name}</div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {formatPhone(customer.phone)}
                  </span>
                  {customer.address && (
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{customer.address}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  <div className="flex items-center gap-1 text-sm font-bold font-display text-primary">
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {customer.orderCount}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-amber-600">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                    {Math.floor(customer.totalSpent)} pts
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
