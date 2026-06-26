import { useMemo, useState } from "react";
import { useStore } from "@/contexts/StoreContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, TrendingUp, ShoppingBag, Clock, Truck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PeriodPicker, type Period } from "@/components/admin/PeriodPicker";

const CHART_COLORS = ["hsl(12, 80%, 50%)", "hsl(25, 95%, 55%)", "hsl(38, 92%, 50%)", "hsl(142, 70%, 45%)", "hsl(210, 80%, 55%)", "hsl(0, 84%, 60%)"];

export default function RelatoriosPage() {
  const { orders, financialEntries, motoboys } = useStore();
  const { toast } = useToast();
  const [period, setPeriod] = useState<Period>(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const start = new Date();
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  });

  const toNum = (v: unknown) => {
    const n = typeof v === "number" ? v : parseFloat(String(v ?? 0));
    return Number.isFinite(n) ? n : 0;
  };

  const filteredOrders = useMemo(() => {
    const result = orders.filter((o) => {
      if (!o?.createdAt) return false;
      const d = new Date(o.createdAt);
      if (isNaN(d.getTime())) return false;
      return d >= period.start && d <= period.end;
    }).map((o) => ({
      ...o,
      subtotal: toNum(o.subtotal),
      deliveryFee: toNum(o.deliveryFee),
      discount: toNum(o.discount),
      total: toNum(o.total),
    }));
    if (import.meta.env.DEV) {
      console.log("[Relatórios] Pedidos:", {
        totalDisponivel: orders.length,
        noPeriodo: result.length,
        periodo: { de: period.start.toISOString(), ate: period.end.toISOString() },
        faturamento: result.reduce((s, o) => s + o.total, 0),
        invalidos: orders.length - result.length,
      });
    }
    return result;
  }, [orders, period]);

  const filteredFinancial = useMemo(() => {
    const result = financialEntries.filter((e) => {
      if (!e?.date) return false;
      const d = new Date(e.date);
      if (isNaN(d.getTime())) return false;
      return d >= period.start && d <= period.end;
    }).map((e) => ({ ...e, amount: toNum(e.amount) }));
    if (import.meta.env.DEV) {
      console.log("[Relatórios] Financeiro:", {
        totalDisponivel: financialEntries.length,
        noPeriodo: result.length,
      });
    }
    return result;
  }, [financialEntries, period]);

  const salesByDay = useMemo(() => {
    const map: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      const day = new Date(o.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      map[day] = (map[day] || 0) + o.total;
    });
    return Object.entries(map).map(([day, total]) => ({ day, total }));
  }, [filteredOrders]);

  const productRanking = useMemo(() => {
    const map: Record<string, { name: string; qty: number; revenue: number }> = {};
    filteredOrders.forEach((o) =>
      o.items.forEach((item) => {
        const key = item.product.name;
        if (!map[key]) map[key] = { name: key, qty: 0, revenue: 0 };
        map[key].qty += item.qty;
        map[key].revenue += item.product.price * item.qty;
      })
    );
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [filteredOrders]);

  const ordersByOrigin = useMemo(() => {
    const map: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      const label = o.origin === "loja" ? "Loja Online" : o.origin === "pdv" ? "PDV" : o.origin === "whatsapp" ? "WhatsApp" : "Telefone";
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredOrders]);

  const ordersByPayment = useMemo(() => {
    const map: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      const labels: Record<string, string> = { dinheiro: "Dinheiro", pix: "PIX", credito: "Crédito", debito: "Débito" };
      const label = labels[o.paymentMethod] || o.paymentMethod;
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredOrders]);

  const totalRevenue = filteredOrders.reduce((sum, o) => sum + o.total, 0);
  const avgTicket = filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0;
  const deliveryOrders = filteredOrders.filter((o) => o.address).length;
  const totalSubtotal = filteredOrders.reduce((s, o) => s + o.subtotal, 0);
  const totalDeliveryFees = filteredOrders.reduce((s, o) => s + o.deliveryFee, 0);
  const totalDiscounts = filteredOrders.reduce((s, o) => s + o.discount, 0);

  const deliveryStats = useMemo(() => {
    const delivs = filteredOrders.filter((o) => o.address);
    const byMotoboy: Record<string, { name: string; qty: number; fees: number }> = {};
    let totalFees = 0;
    delivs.forEach((o) => {
      totalFees += o.deliveryFee || 0;
      const name = motoboys.find((m) => m.id === o.motoboyId)?.name || "Não atribuído";
      if (!byMotoboy[name]) byMotoboy[name] = { name, qty: 0, fees: 0 };
      byMotoboy[name].qty += 1;
      byMotoboy[name].fees += o.deliveryFee || 0;
    });
    return {
      total: delivs.length,
      totalFees,
      avgFee: delivs.length ? totalFees / delivs.length : 0,
      byMotoboy: Object.values(byMotoboy).sort((a, b) => b.qty - a.qty),
    };
  }, [filteredOrders, motoboys]);

  const exportCSV = (data: Record<string, unknown>[], filename: string) => {
    if (!data.length) { toast({ title: "Sem dados para exportar", variant: "destructive" }); return; }
    const headers = Object.keys(data[0]);
    const csv = [headers.join(";"), ...data.map((row) => headers.map((h) => String(row[h] ?? "")).join(";"))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${filename}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast({ title: `${filename}.csv exportado!` });
  };

  const exportSalesCSV = () => {
    const data = filteredOrders.map((o) => ({
      Pedido: `#${o.number}`, Cliente: o.customer, Data: new Date(o.createdAt).toLocaleString("pt-BR"),
      Subtotal: o.subtotal.toFixed(2), Taxa_Entrega: o.deliveryFee.toFixed(2), Desconto: o.discount.toFixed(2),
      Total: o.total.toFixed(2), Pagamento: o.paymentMethod, Origem: o.origin, Status: o.status,
    }));
    exportCSV(data, "relatorio-vendas");
  };

  const exportProductsCSV = () => {
    exportCSV(productRanking.map((p) => ({ Produto: p.name, Qtd_Vendida: p.qty, Faturamento: p.revenue.toFixed(2) })), "relatorio-produtos");
  };

  const exportFinancialCSV = () => {
    const data = filteredFinancial.map((e) => ({
      Tipo: e.type, Categoria: e.category, Descricao: e.description,
      Valor: e.amount.toFixed(2), Data: new Date(e.date).toLocaleDateString("pt-BR"), Pago: e.paid ? "Sim" : "Não",
    }));
    exportCSV(data, "relatorio-financeiro");
  };

  const exportDeliveriesCSV = () => {
    exportCSV(
      deliveryStats.byMotoboy.map((m) => ({
        Motoboy: m.name,
        Entregas: m.qty,
        Total_Taxas: m.fees.toFixed(2),
      })),
      "relatorio-entregas"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">📊 Relatórios</h1>
          <p className="text-muted-foreground">Vendas, entregas e análises</p>
        </div>
        <div className="flex gap-2">
          <PeriodPicker value={period} onChange={setPeriod} className="min-w-[260px]" />
        </div>
      </div>

      <Card className="border-dashed bg-muted/30">
        <CardContent className="py-3 text-xs flex flex-wrap gap-x-6 gap-y-1 items-center">
          <span className="font-semibold">🔎 Diagnóstico:</span>
          <span><b>{filteredOrders.length}</b> pedidos no período ({orders.length} disponíveis)</span>
          <span>Subtotal: <b>R$ {totalSubtotal.toFixed(2)}</b></span>
          <span>+ Taxas: <b>R$ {totalDeliveryFees.toFixed(2)}</b></span>
          <span>− Descontos: <b>R$ {totalDiscounts.toFixed(2)}</b></span>
          <span>= Faturamento: <b>R$ {totalRevenue.toFixed(2)}</b></span>
          <span className="text-muted-foreground">
            {period.start.toLocaleDateString("pt-BR")} → {period.end.toLocaleDateString("pt-BR")}
          </span>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-1"><TrendingUp className="h-4 w-4" />Faturamento</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">R$ {totalRevenue.toFixed(2)}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-1"><ShoppingBag className="h-4 w-4" />Pedidos</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">{filteredOrders.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-1"><Clock className="h-4 w-4" />Ticket Médio</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">R$ {avgTicket.toFixed(2)}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground flex items-center gap-1"><Truck className="h-4 w-4" />Entregas</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">{deliveryOrders}</div></CardContent>
        </Card>
      </div>

      <Tabs defaultValue="vendas">
        <TabsList>
          <TabsTrigger value="vendas">Vendas</TabsTrigger>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="entregas">Entregas</TabsTrigger>
          <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
        </TabsList>

        <TabsContent value="vendas" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={exportSalesCSV}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="font-display text-base">Vendas por Dia</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={salesByDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip formatter={(value: number) => [`R$ ${value.toFixed(2)}`, "Total"]} />
                    <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <div className="grid gap-4">
              <Card>
                <CardHeader><CardTitle className="font-display text-base">Por Origem</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={110}>
                    <PieChart>
                      <Pie data={ordersByOrigin} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={45} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} fontSize={11}>
                        {ordersByOrigin.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="font-display text-base">Por Pagamento</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={110}>
                    <PieChart>
                      <Pie data={ordersByPayment} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={45} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} fontSize={11}>
                        {ordersByPayment.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="produtos" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={exportProductsCSV}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
          </div>
          <Card>
            <CardHeader><CardTitle className="font-display">Produtos Mais Vendidos</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-center">Qtd Vendida</TableHead>
                    <TableHead className="text-right">Faturamento</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productRanking.map((p, i) => (
                    <TableRow key={p.name}>
                      <TableCell className="font-bold text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-center">{p.qty}</TableCell>
                      <TableCell className="text-right font-medium">R$ {p.revenue.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {productRanking.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Sem dados no período</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="entregas" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={exportDeliveriesCSV}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total de Entregas</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold font-display">{deliveryStats.total}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Taxas</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold font-display">R$ {deliveryStats.totalFees.toFixed(2)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Taxa Média</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold font-display">R$ {deliveryStats.avgFee.toFixed(2)}</div></CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader><CardTitle className="font-display">Entregas por Motoboy</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Motoboy</TableHead>
                    <TableHead className="text-center">Entregas</TableHead>
                    <TableHead className="text-right">Total Taxas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deliveryStats.byMotoboy.map((m) => (
                    <TableRow key={m.name}>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell className="text-center">{m.qty}</TableCell>
                      <TableCell className="text-right font-medium">R$ {m.fees.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {deliveryStats.byMotoboy.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">Sem entregas no período</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financeiro" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={exportFinancialCSV}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="font-display text-base">Receitas vs Despesas</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={[
                    { label: "Receitas", value: filteredFinancial.filter((e) => e.type === "receita").reduce((s, e) => s + e.amount, 0) },
                    { label: "Despesas", value: filteredFinancial.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0) },
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip formatter={(value: number) => [`R$ ${value.toFixed(2)}`, "Valor"]} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      <Cell fill="hsl(142, 70%, 45%)" />
                      <Cell fill="hsl(0, 84%, 60%)" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="font-display text-base">Resumo Financeiro</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {(() => {
                  const receitas = filteredFinancial.filter((e) => e.type === "receita").reduce((s, e) => s + e.amount, 0);
                  const despesas = filteredFinancial.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0);
                  const pendentes = filteredFinancial.filter((e) => !e.paid).reduce((s, e) => s + e.amount, 0);
                  return (
                    <>
                      <div className="flex justify-between items-center p-3 rounded-lg bg-success/10">
                        <span className="text-sm font-medium">Total Receitas</span>
                        <span className="font-bold text-success">R$ {receitas.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 rounded-lg bg-destructive/10">
                        <span className="text-sm font-medium">Total Despesas</span>
                        <span className="font-bold text-destructive">R$ {despesas.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 rounded-lg bg-primary/10">
                        <span className="text-sm font-medium">Lucro Líquido</span>
                        <span className="font-bold text-primary">R$ {(receitas - despesas).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 rounded-lg bg-warning/10">
                        <span className="text-sm font-medium">A Pagar</span>
                        <span className="font-bold text-warning">R$ {pendentes.toFixed(2)}</span>
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
