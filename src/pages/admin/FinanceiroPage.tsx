import { useState, useMemo } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ArrowUpCircle,
  ArrowDownCircle,
  Calendar,
  Check,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import { REVENUE_CATEGORIES, EXPENSE_CATEGORIES, type FinancialType } from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";

const CHART_COLORS = [
  "hsl(12, 80%, 50%)",
  "hsl(25, 95%, 55%)",
  "hsl(142, 70%, 45%)",
  "hsl(210, 80%, 55%)",
  "hsl(38, 92%, 50%)",
  "hsl(280, 70%, 50%)",
  "hsl(0, 84%, 60%)",
];

const EMPTY_FORM = {
  type: "receita" as FinancialType,
  category: "",
  description: "",
  amount: 0,
  date: new Date().toISOString().split("T")[0],
  paid: true,
  dueDate: "",
};

export default function FinanceiroPage() {
  const { financialEntries, addFinancialEntry, updateFinancialEntry, removeFinancialEntry } = useStore();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filterType, setFilterType] = useState<"todos" | FinancialType>("todos");
  const [filterPeriod, setFilterPeriod] = useState<"7d" | "30d" | "all">("30d");

  const filteredEntries = useMemo(() => {
    let entries = financialEntries;
    if (filterType !== "todos") {
      entries = entries.filter((e) => e.type === filterType);
    }
    if (filterPeriod !== "all") {
      const days = filterPeriod === "7d" ? 7 : 30;
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      entries = entries.filter((e) => e.date >= cutoff);
    }
    return entries.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [financialEntries, filterType, filterPeriod]);

  const totalReceitas = financialEntries.filter((e) => e.type === "receita").reduce((s, e) => s + e.amount, 0);
  const totalDespesas = financialEntries.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0);
  const saldo = totalReceitas - totalDespesas;
  const contasAPagar = financialEntries.filter((e) => e.type === "despesa" && !e.paid).reduce((s, e) => s + e.amount, 0);

  // Chart data - last 7 days
  const dailyData = useMemo(() => {
    const days: { date: string; receitas: number; despesas: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" });
      const dayEntries = financialEntries.filter((e) => e.date.toDateString() === d.toDateString());
      days.push({
        date: dateStr,
        receitas: dayEntries.filter((e) => e.type === "receita").reduce((s, e) => s + e.amount, 0),
        despesas: dayEntries.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0),
      });
    }
    return days;
  }, [financialEntries]);

  // Expense by category
  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    financialEntries.filter((e) => e.type === "despesa").forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + e.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [financialEntries]);

  const openNew = (type: FinancialType = "receita") => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, type, category: type === "receita" ? REVENUE_CATEGORIES[0] : EXPENSE_CATEGORIES[0] });
    setShowDialog(true);
  };

  const openEdit = (entry: typeof financialEntries[0]) => {
    setEditingId(entry.id);
    setForm({
      type: entry.type,
      category: entry.category,
      description: entry.description,
      amount: entry.amount,
      date: entry.date.toISOString().split("T")[0],
      paid: entry.paid,
      dueDate: entry.dueDate ? entry.dueDate.toISOString().split("T")[0] : "",
    });
    setShowDialog(true);
  };

  const handleSave = () => {
    if (!form.description.trim() || form.amount <= 0) {
      toast({ title: "Preencha todos os campos", variant: "destructive" });
      return;
    }
    const data = {
      type: form.type,
      category: form.category,
      description: form.description.trim(),
      amount: form.amount,
      date: new Date(form.date),
      paid: form.paid,
      dueDate: form.dueDate ? new Date(form.dueDate) : undefined,
    };
    if (editingId) {
      updateFinancialEntry(editingId, data);
      toast({ title: "Registro atualizado!" });
    } else {
      addFinancialEntry(data);
      toast({ title: "Registro adicionado!" });
    }
    setShowDialog(false);
  };

  const handleRemove = (id: string) => {
    removeFinancialEntry(id);
    toast({ title: "Registro removido" });
  };

  const categories = form.type === "receita" ? REVENUE_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Financeiro</h1>
          <p className="text-muted-foreground">Receitas, despesas e análises</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => openNew("despesa")}>
            <ArrowDownCircle className="mr-2 h-4 w-4 text-destructive" /> Despesa
          </Button>
          <Button onClick={() => openNew("receita")}>
            <ArrowUpCircle className="mr-2 h-4 w-4" /> Receita
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-4 w-4 text-success" /> Receitas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-success">R$ {totalReceitas.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <TrendingDown className="h-4 w-4 text-destructive" /> Despesas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-destructive">R$ {totalDespesas.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <DollarSign className="h-4 w-4" /> Saldo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-display ${saldo >= 0 ? "text-success" : "text-destructive"}`}>
              R$ {saldo.toFixed(2)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <Clock className="h-4 w-4 text-warning" /> A Pagar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-warning">R$ {contasAPagar.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="bar" className="space-y-4">
        <TabsList>
          <TabsTrigger value="bar">Faturamento Diário</TabsTrigger>
          <TabsTrigger value="line">Evolução</TabsTrigger>
          <TabsTrigger value="pie">Despesas por Categoria</TabsTrigger>
        </TabsList>

        <TabsContent value="bar">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Receitas vs Despesas — Últimos 7 dias</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `R$${v}`} />
                    <Tooltip
                      formatter={(value: number) => `R$ ${value.toFixed(2)}`}
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "var(--radius)" }}
                    />
                    <Legend />
                    <Bar dataKey="receitas" name="Receitas" fill="hsl(142, 70%, 45%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="despesas" name="Despesas" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="line">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Evolução do Faturamento</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `R$${v}`} />
                    <Tooltip
                      formatter={(value: number) => `R$ ${value.toFixed(2)}`}
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "var(--radius)" }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="receitas" name="Receitas" stroke="hsl(142, 70%, 45%)" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="despesas" name="Despesas" stroke="hsl(0, 84%, 60%)" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pie">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Despesas por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] flex items-center justify-center">
                {expenseByCategory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseByCategory}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        dataKey="value"
                      >
                        {expenseByCategory.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2)}`} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-muted-foreground">Sem despesas registradas</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Entries Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <CardTitle className="font-display">Registros Financeiros</CardTitle>
            <div className="flex gap-2">
              <Select value={filterType} onValueChange={(v) => setFilterType(v as typeof filterType)}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="receita">Receitas</SelectItem>
                  <SelectItem value="despesa">Despesas</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterPeriod} onValueChange={(v) => setFilterPeriod(v as typeof filterPeriod)}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">7 dias</SelectItem>
                  <SelectItem value="30d">30 dias</SelectItem>
                  <SelectItem value="all">Tudo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEntries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-sm">
                    {entry.date.toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>
                    <Badge className={entry.type === "receita" ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"}>
                      {entry.type === "receita" ? "Receita" : "Despesa"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{entry.category}</TableCell>
                  <TableCell className="text-sm">{entry.description}</TableCell>
                  <TableCell className="text-center">
                    {entry.paid ? (
                      <Badge variant="outline" className="text-success border-success/30">
                        <Check className="h-3 w-3 mr-1" /> Pago
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-warning border-warning/30">
                        <Clock className="h-3 w-3 mr-1" /> Pendente
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className={`text-right font-display font-bold ${entry.type === "receita" ? "text-success" : "text-destructive"}`}>
                    {entry.type === "receita" ? "+" : "-"}R$ {entry.amount.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {!entry.paid && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-success"
                          title="Marcar como pago"
                          onClick={() => {
                            updateFinancialEntry(entry.id, { paid: true });
                            toast({ title: "Marcado como pago!" });
                          }}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(entry)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(entry.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingId ? "Editar Registro" : form.type === "receita" ? "Nova Receita" : "Nova Despesa"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Tipo</label>
                <Select value={form.type} onValueChange={(v) => {
                  const t = v as FinancialType;
                  setForm({ ...form, type: t, category: t === "receita" ? REVENUE_CATEGORIES[0] : EXPENSE_CATEGORIES[0] });
                }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="receita">✅ Receita</SelectItem>
                    <SelectItem value="despesa">❌ Despesa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Categoria</label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Descrição *</label>
              <Input placeholder="Descreva o registro" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Valor (R$)</label>
                <Input type="number" min="0.01" step="0.01" value={form.amount || ""} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div>
                <label className="text-sm font-medium">Data</label>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
            </div>
            {form.type === "despesa" && (
              <div>
                <label className="text-sm font-medium">Data de Vencimento</label>
                <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="paid"
                checked={form.paid}
                onChange={(e) => setForm({ ...form, paid: e.target.checked })}
                className="h-4 w-4 rounded border-input"
              />
              <label htmlFor="paid" className="text-sm font-medium">Já está pago/recebido</label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancelar</Button>
            <Button onClick={handleSave}>{editingId ? "Salvar" : "Adicionar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
