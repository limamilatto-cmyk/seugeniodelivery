import { useState, useMemo } from "react";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay, setHours, setMinutes, subDays, subHours, startOfYesterday, endOfYesterday } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, Search, ChevronLeft, X, Phone, ArrowLeft, Printer, Edit, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/types/delivery";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useThermalPrinter, type OrderToPrint } from "@/hooks/useThermalPrinter";
import { OrderEditDialog } from "@/components/admin/orders/OrderEditDialog";

interface OrderRow {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  items: any[];
  status: string;
  origin: string;
  payment_method: string | null;
  total: number;
  delivery_fee: number;
  notes: string | null;
  created_at: string;
  motoboy_id?: string | null;
}

interface Motoboy {
  id: string;
  name: string;
}

interface AllOrdersDialogProps {
  open: boolean;
  onClose: () => void;
  orders: OrderRow[];
  motoboys: Motoboy[];
  onSelectOrder?: (orderId: string) => void;
  storeName?: string;
}

const ORIGIN_LABELS: Record<string, string> = {
  loja: "Loja",
  mesa: "Mesa",
  pdv: "PDV",
  telefone: "Telefone",
  whatsapp: "WhatsApp",
  delivery: "Pedir delivery",
};

const PAYMENT_LABELS: Record<string, string> = {
  dinheiro: "Dinheiro",
  pix: "PIX",
  credito: "Cartão",
  debito: "Cartão",
  cartao: "Cartão",
};

function normalizePhone(phone: string | null): string {
  return (phone || "").replace(/\D/g, "");
}

function extractAddressNeighborhood(address: string | null): string {
  if (!address) return "—";
  // Try to extract neighborhood after comma
  const parts = address.split(",").map((p) => p.trim());
  return parts.length > 1 ? parts[1] : parts[0];
}

export function AllOrdersDialog({ open, onClose, orders, motoboys = [], onSelectOrder, storeName }: AllOrdersDialogProps) {
  const { toast } = useToast();
  const printer = useThermalPrinter();
  const [showOnlyDeleted, setShowOnlyDeleted] = useState(false);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [timeFrom, setTimeFrom] = useState("00:00");
  const [timeTo, setTimeTo] = useState("23:59");
  const [periodOpen, setPeriodOpen] = useState(false);
  // Draft (inside popover) — only commit on Apply
  const [draftFrom, setDraftFrom] = useState<Date | undefined>(undefined);
  const [draftTo, setDraftTo] = useState<Date | undefined>(undefined);
  const [draftHFrom, setDraftHFrom] = useState("0");
  const [draftMFrom, setDraftMFrom] = useState("00");
  const [draftHTo, setDraftHTo] = useState("23");
  const [draftMTo, setDraftMTo] = useState("59");
  const [search, setSearch] = useState("");
  const [customerFilter, setCustomerFilter] = useState<{ phone: string; name: string } | null>(null);
  const [detailOrder, setDetailOrder] = useState<OrderRow | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const motoboyMap = useMemo(() => Object.fromEntries(motoboys.map((m) => [m.id, m.name])), [motoboys]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (showOnlyDeleted) {
        if (o.status !== "cancelado") return false;
      }
      if (customerFilter) {
        return normalizePhone(o.customer_phone) === customerFilter.phone;
      }
      // date range
      if (dateFrom || dateTo) {
        const created = parseISO(o.created_at);
        
        let start: Date;
        if (dateFrom) {
          const baseStart = startOfDay(dateFrom);
          const [h, m] = (timeFrom || "00:00").split(":").map(Number);
          start = setMinutes(setHours(baseStart, h || 0), m || 0);
        } else {
          start = new Date(0);
        }

        let end: Date;
        if (dateTo) {
          const baseEnd = startOfDay(dateTo); // Use startOfDay then set hours/mins for precision
          const [h, m] = (timeTo || "23:59").split(":").map(Number);
          end = setMinutes(setHours(baseEnd, h || 23), m || 59);
        } else {
          end = new Date(8640000000000000);
        }

        if (!isWithinInterval(created, { start, end })) return false;
      }
      // text search
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          o.customer_name,
          o.customer_phone,
          o.customer_address,
          String(o.order_number),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [orders, showOnlyDeleted, dateFrom, dateTo, search, customerFilter]);

  const totalRevenue = useMemo(
    () => filtered.filter((o) => o.status !== "cancelado").reduce((sum, o) => sum + Number(o.total || 0), 0),
    [filtered]
  );

  const periodLabel = useMemo(() => {
    if (dateFrom && dateTo) {
      return `${format(dateFrom, "dd/MM/yyyy")} → ${format(dateTo, "dd/MM/yyyy")}`;
    }
    if (dateFrom) return `desde ${format(dateFrom, "dd/MM/yyyy")}`;
    if (dateTo) return `até ${format(dateTo, "dd/MM/yyyy")}`;
    return "Todos os períodos";
  }, [dateFrom, dateTo]);

  const clearFilters = () => {
    setDateFrom(undefined);
    setDateTo(undefined);
    setTimeFrom("00:00");
    setTimeTo("23:59");
    setSearch("");
    setShowOnlyDeleted(false);
    setCustomerFilter(null);
  };

  const periodInputLabel = useMemo(() => {
    if (dateFrom && dateTo) return `${format(dateFrom, "dd/MM/yyyy")} -> ${format(dateTo, "dd/MM/yyyy")}`;
    if (dateFrom) return `desde ${format(dateFrom, "dd/MM/yyyy")}`;
    return "Selecionar período";
  }, [dateFrom, dateTo]);

  const openPeriodPicker = () => {
    setDraftFrom(dateFrom);
    setDraftTo(dateTo);
    const [hf, mf] = timeFrom.split(":");
    const [ht, mt] = timeTo.split(":");
    setDraftHFrom(String(parseInt(hf || "0", 10)));
    setDraftMFrom((mf || "00").padStart(2, "0"));
    setDraftHTo(String(parseInt(ht || "23", 10)));
    setDraftMTo((mt || "59").padStart(2, "0"));
    setPeriodOpen(true);
  };

  const applyPreset = (key: string) => {
    const now = new Date();
    let from: Date | undefined;
    let to: Date | undefined = now;
    let hf = 0, mf = 0, ht = 23, mt = 59;
    switch (key) {
      case "3h": from = subHours(now, 3); to = now; hf = from.getHours(); mf = from.getMinutes(); ht = now.getHours(); mt = now.getMinutes(); break;
      case "6h": from = subHours(now, 6); to = now; hf = from.getHours(); mf = from.getMinutes(); ht = now.getHours(); mt = now.getMinutes(); break;
      case "12h": from = subHours(now, 12); to = now; hf = from.getHours(); mf = from.getMinutes(); ht = now.getHours(); mt = now.getMinutes(); break;
      case "today": from = startOfDay(now); to = now; break;
      case "yesterday": from = startOfYesterday(); to = endOfYesterday(); break;
      case "yesterday-today": from = startOfYesterday(); to = now; break;
      case "7d": from = subDays(startOfDay(now), 6); to = now; break;
      case "30d": from = subDays(startOfDay(now), 29); to = now; break;
    }
    setDraftFrom(from);
    setDraftTo(to);
    setDraftHFrom(String(hf));
    setDraftMFrom(String(mf).padStart(2, "0"));
    setDraftHTo(String(ht));
    setDraftMTo(String(mt).padStart(2, "0"));
  };

  const applyPeriod = () => {
    setDateFrom(draftFrom);
    setDateTo(draftTo);
    setTimeFrom(`${draftHFrom.padStart(2, "0")}:${draftMFrom.padStart(2, "0")}`);
    setTimeTo(`${draftHTo.padStart(2, "0")}:${draftMTo.padStart(2, "0")}`);
    setPeriodOpen(false);
  };

  const draftRangeLabel = useMemo(() => {
    if (draftFrom && draftTo) return `${format(draftFrom, "dd/MM/yyyy")} -> ${format(draftTo, "dd/MM/yyyy")}`;
    if (draftFrom) return `desde ${format(draftFrom, "dd/MM/yyyy")}`;
    return "Nenhum período selecionado";
  }, [draftFrom, draftTo]);

  const handlePrint = async (order: OrderRow) => {
    if (!printer.connected) {
      await printer.connect();
      await new Promise((r) => setTimeout(r, 500));
    }

    if (!printer.connected) {
      toast({
        title: "Impressora não conectada",
        description: "Conecte uma impressora térmica primeiro.",
        variant: "destructive",
      });
      return;
    }

    const orderToPrint: OrderToPrint = {
      orderNumber: order.order_number,
      customerName: order.customer_name,
      customerPhone: order.customer_phone || undefined,
      items: (order.items as any[]).map((i: any) => {
        let itemName = i.name;
        const addons = (i.addons || []).map((a: any) => `  + ${a.name}${a.qty > 1 ? ` x${a.qty}` : ""}`);
        
        if (i.is_lunch && i.description) {
          addons.push(`  * Itens: ${i.description}`);
        }
        
        const addonsText = addons.join("\n");
        if (addonsText) itemName += "\n" + addonsText;
        return { name: itemName, qty: i.quantity || i.qty || 1, price: i.price };
      }),
      subtotal: Number(order.total - (order.delivery_fee || 0)),
      deliveryFee: Number(order.delivery_fee || 0),
      discount: 0,
      total: Number(order.total),
      paymentMethod: order.payment_method || undefined,
      notes: order.notes || undefined,
      origin: order.origin,
      storeName: storeName || "Loja",
    };

    const success = await printer.printOrder(orderToPrint);
    if (success) {
      toast({ title: "Impresso!", description: `Pedido #${order.order_number} enviado para a impressora.` });
    }
  };

  const handleUpdateStatus = async (order: OrderRow, status: string) => {
    setIsUpdating(true);
    const { error } = await supabase
      .from("store_orders")
      .update({ status })
      .eq("id", order.id);

    if (error) {
      toast({ title: "Erro ao atualizar pedido", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Pedido atualizado!" });
      setDetailOrder({ ...order, status });
    }
    setIsUpdating(false);
  };

  const handleSaveEdit = async (orderId: string, data: any) => {
    const { error } = await supabase
      .from("store_orders")
      .update(data)
      .eq("id", orderId);

    if (error) {
      toast({ title: "Erro ao editar pedido", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Pedido atualizado!" });
      if (detailOrder?.id === orderId) {
        setDetailOrder({ ...detailOrder, ...data });
      }
    }
    setIsEditing(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-[95vw] h-[92vh] p-0 gap-0 flex flex-col">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle className="font-display text-2xl flex items-center justify-between">
            <span>Lista de pedidos</span>
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 py-4 border-b bg-muted/20 space-y-4">
          {/* Filters Row */}
          <div className="flex items-end gap-4 flex-wrap">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Escolha um período:</Label>
              <Popover open={periodOpen} onOpenChange={(v) => v ? openPeriodPicker() : setPeriodOpen(false)}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 w-[280px] justify-start font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                    {periodInputLabel}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <div className="flex">
                    {/* Presets */}
                    <div className="flex flex-col w-44 border-r bg-muted/30 py-2">
                      {[
                        { k: "3h", l: "Últimas 3 horas" },
                        { k: "6h", l: "Últimas 6 horas" },
                        { k: "12h", l: "Últimas 12 horas" },
                        { k: "today", l: "Hoje" },
                        { k: "yesterday", l: "Ontem" },
                        { k: "yesterday-today", l: "De ontem para hoje" },
                        { k: "7d", l: "Últimos 7 dias" },
                        { k: "30d", l: "Últimos 30 dias" },
                      ].map((p) => (
                        <button
                          key={p.k}
                          onClick={() => applyPreset(p.k)}
                          className="text-left px-4 py-2 text-sm text-foreground/80 hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          {p.l}
                        </button>
                      ))}
                      <button className="mt-2 mx-3 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                        Customizar intervalo
                      </button>
                    </div>

                    {/* Calendars + times */}
                    <div className="p-3">
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <Calendar
                            mode="single"
                            selected={draftFrom}
                            onSelect={setDraftFrom}
                            locale={ptBR}
                            className="p-0"
                          />
                          <div className="flex items-center gap-1 mt-2">
                            <Select value={draftHFrom} onValueChange={setDraftHFrom}>
                              <SelectTrigger className="h-7 w-16 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent className="max-h-60">
                                {Array.from({ length: 24 }).map((_, i) => (
                                  <SelectItem key={i} value={String(i)}>{i}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <span className="text-muted-foreground">:</span>
                            <Select value={draftMFrom} onValueChange={setDraftMFrom}>
                              <SelectTrigger className="h-7 w-16 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent className="max-h-60">
                                {Array.from({ length: 60 }).map((_, i) => (
                                  <SelectItem key={i} value={String(i).padStart(2, "0")}>{String(i).padStart(2, "0")}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="flex flex-col items-center">
                          <Calendar
                            mode="single"
                            selected={draftTo}
                            onSelect={setDraftTo}
                            locale={ptBR}
                            className="p-0"
                          />
                          <div className="flex items-center gap-1 mt-2">
                            <Select value={draftHTo} onValueChange={setDraftHTo}>
                              <SelectTrigger className="h-7 w-16 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent className="max-h-60">
                                {Array.from({ length: 24 }).map((_, i) => (
                                  <SelectItem key={i} value={String(i)}>{i}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <span className="text-muted-foreground">:</span>
                            <Select value={draftMTo} onValueChange={setDraftMTo}>
                              <SelectTrigger className="h-7 w-16 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent className="max-h-60">
                                {Array.from({ length: 60 }).map((_, i) => (
                                  <SelectItem key={i} value={String(i).padStart(2, "0")}>{String(i).padStart(2, "0")}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 border-t pt-3 mt-3">
                        <span className="mr-auto text-xs text-muted-foreground">{draftRangeLabel}</span>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setPeriodOpen(false)}
                        >
                          Cancelar
                        </Button>
                        <Button size="sm" onClick={applyPeriod} className="bg-slate-900 hover:bg-slate-800 text-white">
                          Aplicar
                        </Button>
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-1.5 flex-1 min-w-[240px]">
              <Label className="text-xs text-muted-foreground">Buscar (cliente, telefone ou nº):</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Nome, telefone ou número do pedido..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 h-9"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pb-1">
              <Switch checked={showOnlyDeleted} onCheckedChange={setShowOnlyDeleted} />
              <Label className="text-sm cursor-pointer" onClick={() => setShowOnlyDeleted(!showOnlyDeleted)}>
                Mostrar somente pedidos cancelados
              </Label>
            </div>

            {(dateFrom || dateTo || search || showOnlyDeleted || customerFilter) && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-destructive">
                <X className="mr-1 h-3.5 w-3.5" /> Limpar filtros
              </Button>
            )}
          </div>

          {/* KPIs */}
          <div className="flex items-center gap-3 flex-wrap">
            {customerFilter && (
              <button
                onClick={() => setCustomerFilter(null)}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-white shadow-md flex items-center gap-2 hover:bg-blue-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <div className="text-left">
                  <p className="text-[10px] uppercase tracking-wider opacity-80">Histórico do cliente</p>
                  <p className="font-bold text-sm">{customerFilter.name}</p>
                </div>
              </button>
            )}
            <div className="rounded-lg bg-emerald-600 px-4 py-2.5 text-white shadow-md">
              <p className="text-[10px] uppercase tracking-wider opacity-80">Faturamento no período</p>
              <p className="font-bold text-lg">R$ {totalRevenue.toFixed(2).replace(".", ",")}</p>
            </div>
            <div className="rounded-lg bg-emerald-700 px-4 py-2.5 text-white shadow-md">
              <p className="text-[10px] uppercase tracking-wider opacity-80">Pedidos no período</p>
              <p className="font-bold text-lg">{filtered.length}</p>
            </div>
            <div className="rounded-lg bg-slate-700 px-4 py-2.5 text-white shadow-md">
              <p className="text-[10px] uppercase tracking-wider opacity-80">Período</p>
              <p className="font-bold text-sm">{periodLabel}</p>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur border-b">
              <tr className="text-left">
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Data</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Cliente / Mesa</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Bairro</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Pagamento</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Origem</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Telefone</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Motoboy</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Status</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground text-right">Total</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-muted-foreground">
                    Nenhum pedido encontrado para esses filtros.
                  </td>
                </tr>
              ) : (
                filtered.map((o, idx) => {
                  const phone = normalizePhone(o.customer_phone);
                  const sameCustomerCount = phone
                    ? orders.filter((x) => normalizePhone(x.customer_phone) === phone).length
                    : 0;
                  return (
                    <tr
                      key={o.id}
                      className={cn(
                        "border-b transition-colors cursor-pointer hover:bg-primary/5",
                        idx % 2 === 0 ? "bg-background" : "bg-muted/20"
                      )}
                      onClick={() => onSelectOrder?.(o.id)}
                    >
                      <td className="px-4 py-2.5 font-mono text-xs">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailOrder(o);
                            }}
                            className="rounded-full p-2 bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm transition-all hover:scale-110 active:scale-95"
                            title="Ver detalhes do pedido"
                          >
                            <Search className="h-4 w-4 stroke-[3px]" />
                          </button>
                          <span>{format(parseISO(o.created_at), "HH:mm dd/MM/yyyy")}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-medium">
                        {o.customer_name || "—"}
                        <span className="ml-1.5 text-xs text-muted-foreground">#{o.order_number}</span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {extractAddressNeighborhood(o.customer_address)}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {o.payment_method ? PAYMENT_LABELS[o.payment_method] || o.payment_method : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {ORIGIN_LABELS[o.origin] || o.origin}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        {o.customer_phone || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {o.motoboy_id ? motoboyMap[o.motoboy_id] || "—" : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={cn(
                          "inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                          o.status === "cancelado" ? "bg-destructive/10 text-destructive" :
                          o.status === "entregue" ? "bg-emerald-100 text-emerald-700" :
                          "bg-blue-100 text-blue-700"
                        )}>
                          {ORDER_STATUS_LABELS[o.status as keyof typeof ORDER_STATUS_LABELS] || o.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold">
                        R$ {Number(o.total).toFixed(2).replace(".", ",")}
                      </td>
                      <td className="px-2 py-2.5">
                        {phone && sameCustomerCount > 1 && !customerFilter && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setCustomerFilter({ phone, name: o.customer_name });
                            }}
                            className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary hover:bg-primary/20 transition-colors"
                            title="Ver todos os pedidos deste cliente"
                          >
                            <Phone className="h-3 w-3" />
                            {sameCustomerCount}× pedidos
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </DialogContent>
      {detailOrder && (
        <Dialog open={!!detailOrder} onOpenChange={(v) => !v && setDetailOrder(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto p-0 gap-0">
            <DialogHeader className="px-6 py-4 border-b bg-muted/30">
              <DialogTitle className="font-display text-2xl">
                Detalhes do pedido # {detailOrder.order_number}
              </DialogTitle>
            </DialogHeader>
            <div className="p-6 space-y-5">
              <div className="flex flex-wrap gap-2">
                <Button 
                  size="sm" 
                  className="bg-slate-800 hover:bg-slate-900 text-white"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit className="mr-1.5 h-3.5 w-3.5" /> Editar
                </Button>
                {detailOrder.status !== 'entregue' && detailOrder.status !== 'cancelado' && (
                  <Button 
                    size="sm" 
                    variant="secondary"
                    disabled={isUpdating}
                    onClick={() => handleUpdateStatus(detailOrder, 'entregue')}
                  >
                    {isUpdating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />}
                    Concluir Pedido
                  </Button>
                )}
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="ml-auto"
                  onClick={() => handlePrint(detailOrder)}
                >
                  <Printer className="mr-1.5 h-3.5 w-3.5" /> Imprimir
                </Button>
              </div>

              <section className="rounded-lg border bg-card">
                <div className="border-b bg-muted/40 px-4 py-2.5 font-semibold text-sm">Dados do Cliente</div>
                <div className="p-4 space-y-1.5 text-sm">
                  <p><span className="font-semibold">Nome:</span> {detailOrder.customer_name || "—"}</p>
                  <p><span className="font-semibold">Telefone:</span> {detailOrder.customer_phone || "—"}</p>
                  {detailOrder.customer_address && (
                    <p><span className="font-semibold">Endereço:</span> {detailOrder.customer_address}</p>
                  )}
                </div>
              </section>

              <section className="rounded-lg border bg-card">
                <div className="border-b bg-muted/40 px-4 py-2.5 font-semibold text-sm">Dados de Pagamento</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
                  <div className="rounded-md bg-slate-900 text-white px-4 py-3">
                    <p className="text-[10px] uppercase tracking-wider opacity-70">Pedido</p>
                    <p className="font-bold text-lg">R$ {Number(detailOrder.total - (detailOrder.delivery_fee || 0)).toFixed(2).replace(".", ",")}</p>
                  </div>
                  <div className="rounded-md bg-slate-900 text-white px-4 py-3">
                    <p className="text-[10px] uppercase tracking-wider opacity-70">Total</p>
                    <p className="font-bold text-lg">R$ {Number(detailOrder.total).toFixed(2).replace(".", ",")}</p>
                  </div>
                </div>
                <div className="px-4 pb-4 text-sm">
                  <span className="font-semibold">Forma de pagamento:</span>{" "}
                  {detailOrder.payment_method ? PAYMENT_LABELS[detailOrder.payment_method] || detailOrder.payment_method : "—"}
                </div>
              </section>

              <section className="rounded-lg border bg-card">
                <div className="border-b bg-muted/40 px-4 py-2.5 font-semibold text-sm">Detalhes do Pedido</div>
                <div className="divide-y">
                  {(detailOrder.items || []).map((it: any, i: number) => (
                    <div key={i} className="flex items-center gap-4 px-4 py-3 text-sm">
                      <span className="font-bold text-base w-12">{it.quantity || 1}x</span>
                      <div className="flex-1">
                        <div className="font-medium text-slate-800">
                          {it.name} {it.price ? `(R$ ${Number(it.price).toFixed(2).replace(".", ",")})` : ""}
                        </div>
                        {it.is_lunch && it.description && (
                          <div className="mt-1 text-xs text-emerald-600 bg-emerald-50 p-2 rounded-md border border-emerald-100 italic">
                            {it.description}
                          </div>
                        )}
                      </div>
                      <span className="font-semibold">R$ {Number((it.price || 0) * (it.quantity || 1)).toFixed(2).replace(".", ",")}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t px-4 py-3 flex justify-between text-sm">
                  <span>Subtotal:</span>
                  <span className="font-bold">R$ {Number(detailOrder.total - (detailOrder.delivery_fee || 0)).toFixed(2).replace(".", ",")}</span>
                </div>
                {detailOrder.delivery_fee > 0 && (
                  <div className="px-4 py-2 flex justify-between text-sm border-t">
                    <span>Taxa de entrega:</span>
                    <span className="font-bold">R$ {Number(detailOrder.delivery_fee).toFixed(2).replace(".", ",")}</span>
                  </div>
                )}
                <div className="px-4 py-3 flex justify-between border-t bg-muted/30">
                  <span className="font-semibold">Total:</span>
                  <span className="font-bold text-lg">R$ {Number(detailOrder.total).toFixed(2).replace(".", ",")}</span>
                </div>
              </section>

              {detailOrder.notes && (
                <section className="rounded-lg border bg-card">
                  <div className="border-b bg-muted/40 px-4 py-2.5 font-semibold text-sm">Observações</div>
                  <div className="p-4 text-sm">{detailOrder.notes}</div>
                </section>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
      {detailOrder && isEditing && (
        <OrderEditDialog
          open={isEditing}
          onOpenChange={setIsEditing}
          order={detailOrder as any}
          onSave={handleSaveEdit}
        />
      )}
    </Dialog>
  );
}