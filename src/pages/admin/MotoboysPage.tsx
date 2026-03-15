import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Plus, Pencil, Trash2, Bike, ChevronDown, ChevronUp, Package, Eye, EyeOff, CalendarIcon, History } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";

type DateFilter = "hoje" | "ontem" | "custom" | "historico";

interface StoreMotoboy {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  license_plate: string | null;
  is_active: boolean;
}

interface MotoboyOrder {
  id: string;
  order_number: number;
  customer_name: string;
  status: string;
  payment_method: string | null;
  total: number;
  delivery_fee: number;
  created_at: string;
}

const PAYMENT_LABELS: Record<string, string> = {
  dinheiro: "💵 Dinheiro",
  pix: "📱 PIX",
  credito: "💳 Crédito",
  debito: "💳 Débito",
};

const STATUS_LABELS: Record<string, string> = {
  novo: "Novo",
  preparando: "Preparando",
  saiu_entrega: "Saiu p/ Entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

const STATUS_COLORS: Record<string, string> = {
  novo: "bg-info text-info-foreground",
  preparando: "bg-warning text-warning-foreground",
  saiu_entrega: "bg-primary text-primary-foreground",
  entregue: "bg-success text-success-foreground",
  cancelado: "bg-destructive text-destructive-foreground",
};

const EMPTY_FORM = { name: "", phone: "", vehicle: "Moto", licensePlate: "" };

export default function MotoboysPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const [motoboys, setMotoboys] = useState<StoreMotoboy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Date filter
  const [dateFilter, setDateFilter] = useState<DateFilter>("hoje");
  const [customDate, setCustomDate] = useState<Date>(new Date());

  // Orders per motoboy
  const [motoboyOrders, setMotoboyOrders] = useState<Record<string, MotoboyOrder[]>>({});
  const [expandedMotoboy, setExpandedMotoboy] = useState<string | null>(null);
  const [showDeliveryFees, setShowDeliveryFees] = useState(false);

  const getDateRange = useCallback((): { from: string; to: string } | null => {
    if (dateFilter === "historico") return null;
    const target = dateFilter === "ontem"
      ? new Date(new Date().setDate(new Date().getDate() - 1))
      : dateFilter === "custom"
        ? customDate
        : new Date();
    const start = new Date(target);
    start.setHours(0, 0, 0, 0);
    const end = new Date(target);
    end.setHours(23, 59, 59, 999);
    return { from: start.toISOString(), to: end.toISOString() };
  }, [dateFilter, customDate]);

  const fetchMotoboys = useCallback(async () => {
    if (!store) return;
    const { data, error } = await supabase
      .from("store_motoboys")
      .select("*")
      .eq("store_id", store.id)
      .order("name");

    if (error) {
      console.error("Error fetching motoboys:", error);
    } else {
      setMotoboys((data || []) as StoreMotoboy[]);
    }
    setLoading(false);
  }, [store]);

  const fetchMotoboyOrders = useCallback(async () => {
    if (!store) return;
    const dateRange = getDateRange();
    let query = supabase
      .from("store_orders")
      .select("id, order_number, customer_name, status, payment_method, total, delivery_fee, created_at, motoboy_id")
      .eq("store_id", store.id)
      .not("motoboy_id", "is", null);

    if (dateRange) {
      query = query.gte("created_at", dateRange.from).lte("created_at", dateRange.to);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching motoboy orders:", error);
      return;
    }

    const grouped: Record<string, MotoboyOrder[]> = {};
    for (const order of data || []) {
      const mbId = (order as any).motoboy_id as string;
      if (!grouped[mbId]) grouped[mbId] = [];
      grouped[mbId].push({
        id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name,
        status: order.status,
        payment_method: order.payment_method,
        total: order.total,
        delivery_fee: order.delivery_fee,
        created_at: order.created_at,
      });
    }
    setMotoboyOrders(grouped);
  }, [store, getDateRange]);

  useEffect(() => {
    fetchMotoboys();
    fetchMotoboyOrders();
  }, [fetchMotoboys, fetchMotoboyOrders]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowDialog(true);
  };

  const openEdit = (mb: StoreMotoboy) => {
    setEditingId(mb.id);
    setForm({
      name: mb.name,
      phone: mb.phone,
      vehicle: mb.vehicle,
      licensePlate: mb.license_plate ?? "",
    });
    setShowDialog(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast({ title: "Nome e telefone obrigatórios", variant: "destructive" });
      return;
    }
    if (!store) return;

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      vehicle: form.vehicle,
      license_plate: form.licensePlate.trim() || null,
      store_id: store.id,
    };

    if (editingId) {
      const { error } = await supabase
        .from("store_motoboys")
        .update(payload)
        .eq("id", editingId);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "Motoboy atualizado!" });
    } else {
      const { error } = await supabase
        .from("store_motoboys")
        .insert(payload);
      if (error) {
        toast({ title: "Erro ao cadastrar", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "Motoboy cadastrado!" });
    }
    setShowDialog(false);
    fetchMotoboys();
  };

  const handleRemove = async (id: string) => {
    const { error } = await supabase.from("store_motoboys").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao remover", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Motoboy removido" });
    fetchMotoboys();
  };

  const handleToggleActive = async (mb: StoreMotoboy) => {
    const { error } = await supabase
      .from("store_motoboys")
      .update({ is_active: !mb.is_active })
      .eq("id", mb.id);
    if (error) {
      toast({ title: "Erro ao alterar status", variant: "destructive" });
      return;
    }
    fetchMotoboys();
  };

  const activeMotoboys = motoboys.filter((m) => m.is_active);

  // Helpers for order summary
  const getPaymentSummary = (orders: MotoboyOrder[]) => {
    const summary: Record<string, { count: number; total: number }> = {};
    for (const o of orders) {
      const pm = o.payment_method || "indefinido";
      if (!summary[pm]) summary[pm] = { count: 0, total: 0 };
      summary[pm].count++;
      summary[pm].total += o.total;
    }
    return summary;
  };

  const getTotalDeliveryFees = (orders: MotoboyOrder[]) =>
    orders.reduce((sum, o) => sum + o.delivery_fee, 0);

  const getGrandTotal = (orders: MotoboyOrder[]) =>
    orders.reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Motoboys</h1>
          <p className="text-muted-foreground">Gestão de entregadores e seus pedidos</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Novo Motoboy
        </Button>
      </div>

      {/* Date filter */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={dateFilter === "hoje" ? "default" : "outline"}
          size="sm"
          onClick={() => setDateFilter("hoje")}
        >
          Hoje
        </Button>
        <Button
          variant={dateFilter === "ontem" ? "default" : "outline"}
          size="sm"
          onClick={() => setDateFilter("ontem")}
        >
          Ontem
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant={dateFilter === "custom" ? "default" : "outline"}
              size="sm"
              className="gap-1.5"
            >
              <CalendarIcon className="h-4 w-4" />
              {dateFilter === "custom"
                ? format(customDate, "dd/MM/yyyy", { locale: ptBR })
                : "Escolher data"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={customDate}
              onSelect={(d) => {
                if (d) {
                  setCustomDate(d);
                  setDateFilter("custom");
                }
              }}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>
        <Button
          variant={dateFilter === "historico" ? "default" : "outline"}
          size="sm"
          className="gap-1.5"
          onClick={() => setDateFilter("historico")}
        >
          <History className="h-4 w-4" />
          Histórico
        </Button>
        <span className="text-xs text-muted-foreground ml-2">
          {dateFilter === "hoje" && "Mostrando pedidos de hoje"}
          {dateFilter === "ontem" && "Mostrando pedidos de ontem"}
          {dateFilter === "custom" && `Mostrando pedidos de ${format(customDate, "dd/MM/yyyy", { locale: ptBR })}`}
          {dateFilter === "historico" && "Mostrando todos os pedidos"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Motoboys</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{motoboys.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-success">{activeMotoboys.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Inativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-muted-foreground">
              {motoboys.length - activeMotoboys.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Motoboys list with collapsible orders */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Carregando...
            </CardContent>
          </Card>
        ) : motoboys.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Nenhum motoboy cadastrado
            </CardContent>
          </Card>
        ) : (
          motoboys.map((mb) => {
            const orders = motoboyOrders[mb.id] || [];
            const isExpanded = expandedMotoboy === mb.id;
            const paymentSummary = getPaymentSummary(orders);
            const grandTotal = getGrandTotal(orders);
            const totalFees = getTotalDeliveryFees(orders);

            return (
              <Collapsible
                key={mb.id}
                open={isExpanded}
                onOpenChange={(open) => setExpandedMotoboy(open ? mb.id : null)}
              >
                <Card>
                  <CardContent className="p-0">
                    {/* Motoboy row */}
                    <div className="flex items-center gap-3 px-4 py-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted shrink-0">
                        <Bike className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-base">{mb.name}</span>
                          <Badge variant={mb.is_active ? "default" : "secondary"} className="text-xs">
                            {mb.is_active ? "Ativo" : "Inativo"}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {mb.phone} · {mb.vehicle}
                          {mb.license_plate && ` (${mb.license_plate})`}
                        </div>
                      </div>

                      {/* Orders count badge */}
                      {orders.length > 0 && (
                        <CollapsibleTrigger asChild>
                          <Button variant="outline" size="sm" className="gap-1.5">
                            <Package className="h-4 w-4" />
                            <span className="font-bold">{orders.length}</span>
                            <span className="hidden sm:inline">pedido{orders.length > 1 ? "s" : ""}</span>
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </Button>
                        </CollapsibleTrigger>
                      )}

                      {/* Actions */}
                      <div className="flex gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleToggleActive(mb)}
                        >
                          {mb.is_active ? "Desativar" : "Ativar"}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(mb)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(mb.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Collapsible orders panel */}
                    <CollapsibleContent>
                      <div className="border-t bg-muted/30 px-4 py-3 space-y-3">
                        {/* Payment summary cards */}
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(paymentSummary).map(([method, data]) => (
                            <div
                              key={method}
                              className="rounded-lg border bg-card px-3 py-2 text-center min-w-[120px]"
                            >
                              <div className="text-xs text-muted-foreground">
                                {PAYMENT_LABELS[method] || method}
                              </div>
                              <div className="font-display font-bold text-sm">
                                R$ {data.total.toFixed(2)}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {data.count} pedido{data.count > 1 ? "s" : ""}
                              </div>
                            </div>
                          ))}

                          {/* Grand total */}
                          <div className="rounded-lg border-2 border-primary bg-primary/5 px-3 py-2 text-center min-w-[120px]">
                            <div className="text-xs font-medium text-primary">Total</div>
                            <div className="font-display font-bold text-sm text-primary">
                              R$ {grandTotal.toFixed(2)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {orders.length} pedido{orders.length > 1 ? "s" : ""}
                            </div>
                          </div>
                        </div>

                        {/* Toggle delivery fees */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs gap-1.5"
                          onClick={() => setShowDeliveryFees(!showDeliveryFees)}
                        >
                          {showDeliveryFees ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {showDeliveryFees ? "Ocultar taxas de entrega" : "Mostrar taxas de entrega"}
                          {showDeliveryFees && (
                            <Badge variant="outline" className="ml-1 text-xs">
                              Total: R$ {totalFees.toFixed(2)}
                            </Badge>
                          )}
                        </Button>

                        {/* Orders table */}
                        <div className="rounded-lg border bg-card overflow-hidden">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="text-xs">Pedido</TableHead>
                                <TableHead className="text-xs">Cliente</TableHead>
                                <TableHead className="text-xs">Pagamento</TableHead>
                                {showDeliveryFees && <TableHead className="text-xs text-right">Taxa Entrega</TableHead>}
                                <TableHead className="text-xs text-right">Total</TableHead>
                                <TableHead className="text-xs text-center">Status</TableHead>
                                <TableHead className="text-xs text-right">Data</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {orders.map((order) => (
                                <TableRow key={order.id}>
                                  <TableCell className="font-display font-bold text-sm">
                                    #{order.order_number}
                                  </TableCell>
                                  <TableCell className="text-sm">{order.customer_name}</TableCell>
                                  <TableCell className="text-sm">
                                    {PAYMENT_LABELS[order.payment_method || ""] || order.payment_method || "—"}
                                  </TableCell>
                                  {showDeliveryFees && (
                                    <TableCell className="text-sm text-right">
                                      R$ {order.delivery_fee.toFixed(2)}
                                    </TableCell>
                                  )}
                                  <TableCell className="text-sm text-right font-display font-bold">
                                    R$ {order.total.toFixed(2)}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <Badge className={`text-xs ${STATUS_COLORS[order.status] || "bg-muted"}`}>
                                      {STATUS_LABELS[order.status] || order.status}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-xs text-right text-muted-foreground">
                                    {new Date(order.created_at).toLocaleString("pt-BR", {
                                      day: "2-digit",
                                      month: "2-digit",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </CardContent>
                </Card>
              </Collapsible>
            );
          })
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingId ? "Editar Motoboy" : "Novo Motoboy"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nome *</label>
              <Input
                placeholder="Nome completo"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Telefone *</label>
              <Input
                placeholder="(00) 00000-0000"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Veículo</label>
                <Select value={form.vehicle} onValueChange={(v) => setForm({ ...form, vehicle: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Moto">🏍️ Moto</SelectItem>
                    <SelectItem value="Bicicleta">🚲 Bicicleta</SelectItem>
                    <SelectItem value="Carro">🚗 Carro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Placa</label>
                <Input
                  placeholder="ABC-1234"
                  value={form.licensePlate}
                  onChange={(e) => setForm({ ...form, licensePlate: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave}>
              {editingId ? "Salvar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
