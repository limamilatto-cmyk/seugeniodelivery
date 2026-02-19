import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import {
  Search,
  Plus,
  PackageOpen,
  Minus,
  Edit2,
  Trash2,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface Ingredient {
  id: string;
  name: string;
  emoji: string;
  unit: string;
  stock_quantity: number;
  min_stock: number;
  cost_per_unit: number;
  is_active: boolean;
}

const UNITS = ["un", "kg", "g", "L", "ml", "pacote", "caixa", "dúzia"];

export default function IngredientesPage() {
  const { store } = useOutletContext<{ store: CurrentStore | null }>();
  const { toast } = useToast();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"todos" | "baixo" | "zerado">("todos");

  // Form dialog
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    emoji: "🥫",
    unit: "un",
    stock_quantity: "0",
    min_stock: "5",
    cost_per_unit: "0",
  });

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null);

  // Quick adjust
  const [adjustItem, setAdjustItem] = useState<Ingredient | null>(null);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustMode, setAdjustMode] = useState<"add" | "remove" | "set">("add");

  const fetchIngredients = async () => {
    if (!store) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from("store_ingredients")
      .select("*")
      .eq("store_id", store.id)
      .order("sort_order");

    if (error) {
      console.error(error);
      setLoading(false);
      return;
    }

    setIngredients(
      (data || []).map((d: any) => ({
        id: d.id,
        name: d.name,
        emoji: d.emoji || "🥫",
        unit: d.unit,
        stock_quantity: Number(d.stock_quantity),
        min_stock: Number(d.min_stock),
        cost_per_unit: Number(d.cost_per_unit),
        is_active: d.is_active,
      }))
    );
    setLoading(false);
  };

  useEffect(() => { fetchIngredients(); }, [store]);

  const filtered = useMemo(() => {
    return ingredients
      .filter((i) => i.name.toLowerCase().includes(search.toLowerCase()))
      .filter((i) => {
        if (filter === "baixo") return i.stock_quantity > 0 && i.stock_quantity <= i.min_stock;
        if (filter === "zerado") return i.stock_quantity <= 0;
        return true;
      });
  }, [ingredients, search, filter]);

  const lowStockCount = ingredients.filter((i) => i.stock_quantity > 0 && i.stock_quantity <= i.min_stock).length;
  const outOfStockCount = ingredients.filter((i) => i.stock_quantity <= 0).length;
  const totalCost = ingredients.reduce((sum, i) => sum + i.stock_quantity * i.cost_per_unit, 0);

  // CRUD
  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", emoji: "🥫", unit: "un", stock_quantity: "0", min_stock: "5", cost_per_unit: "0" });
    setFormOpen(true);
  };

  const openEdit = (item: Ingredient) => {
    setEditing(item);
    setForm({
      name: item.name,
      emoji: item.emoji,
      unit: item.unit,
      stock_quantity: String(item.stock_quantity),
      min_stock: String(item.min_stock),
      cost_per_unit: String(item.cost_per_unit),
    });
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!store || !form.name.trim()) return;
    setSaving(true);

    const payload = {
      store_id: store.id,
      name: form.name.trim(),
      emoji: form.emoji || "🥫",
      unit: form.unit,
      stock_quantity: parseFloat(form.stock_quantity) || 0,
      min_stock: parseFloat(form.min_stock) || 0,
      cost_per_unit: parseFloat(form.cost_per_unit) || 0,
    };

    if (editing) {
      const { error } = await supabase
        .from("store_ingredients")
        .update(payload)
        .eq("id", editing.id);
      if (error) {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      toast({ title: "✅ Ingrediente atualizado" });
    } else {
      const { error } = await supabase
        .from("store_ingredients")
        .insert(payload);
      if (error) {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      toast({ title: "✅ Ingrediente cadastrado" });
    }

    setSaving(false);
    setFormOpen(false);
    fetchIngredients();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase
      .from("store_ingredients")
      .delete()
      .eq("id", deleteTarget.id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "🗑️ Ingrediente removido" });
    setDeleteTarget(null);
    fetchIngredients();
  };

  const quickAdjust = async (id: string, delta: number) => {
    const item = ingredients.find((i) => i.id === id);
    if (!item) return;
    const newQty = Math.max(0, item.stock_quantity + delta);
    const { error } = await supabase
      .from("store_ingredients")
      .update({ stock_quantity: newQty })
      .eq("id", id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    setIngredients((prev) => prev.map((i) => (i.id === id ? { ...i, stock_quantity: newQty } : i)));
  };

  const handleAdjustSave = async () => {
    if (!adjustItem) return;
    const qty = parseFloat(adjustQty);
    if (isNaN(qty)) return;

    let newQty: number;
    if (adjustMode === "set") newQty = Math.max(0, qty);
    else if (adjustMode === "add") newQty = Math.max(0, adjustItem.stock_quantity + qty);
    else newQty = Math.max(0, adjustItem.stock_quantity - qty);

    const { error } = await supabase
      .from("store_ingredients")
      .update({ stock_quantity: newQty })
      .eq("id", adjustItem.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    setIngredients((prev) => prev.map((i) => (i.id === adjustItem.id ? { ...i, stock_quantity: newQty } : i)));
    toast({ title: "✅ Estoque atualizado", description: `${adjustItem.name}: ${newQty} ${adjustItem.unit}` });
    setAdjustItem(null);
    setAdjustQty("");
  };

  const getStockBadge = (item: Ingredient) => {
    if (item.stock_quantity <= 0) return <Badge variant="destructive">Esgotado</Badge>;
    if (item.stock_quantity <= item.min_stock) return <Badge className="bg-warning text-warning-foreground">{item.stock_quantity} {item.unit} — Baixo</Badge>;
    return <Badge className="bg-success text-success-foreground">{item.stock_quantity} {item.unit}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Ingredientes</h1>
          <p className="text-muted-foreground">Cadastro e controle de ingredientes</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Novo Ingrediente
        </Button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">
              {loading ? <div className="h-8 w-12 animate-pulse rounded bg-muted" /> : ingredients.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <DollarSign className="h-4 w-4 text-primary" /> Custo em Estoque
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-primary">
              {loading ? <div className="h-8 w-12 animate-pulse rounded bg-muted" /> : `R$ ${totalCost.toFixed(2).replace(".", ",")}`}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <AlertTriangle className="h-4 w-4 text-warning" /> Estoque Baixo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-warning">
              {loading ? <div className="h-8 w-12 animate-pulse rounded bg-muted" /> : lowStockCount}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">❌ Esgotados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-destructive">
              {loading ? <div className="h-8 w-12 animate-pulse rounded bg-muted" /> : outOfStockCount}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar ingrediente..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="baixo">🟡 Estoque Baixo</SelectItem>
            <SelectItem value="zerado">❌ Esgotados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <PackageOpen className="h-12 w-12 text-muted-foreground/30" />
              <p className="mt-4 text-lg font-medium text-muted-foreground">
                {ingredients.length === 0 ? "Nenhum ingrediente cadastrado" : "Nenhum ingrediente encontrado"}
              </p>
              {ingredients.length === 0 && (
                <Button className="mt-4" variant="outline" onClick={openCreate}>
                  <Plus className="mr-2 h-4 w-4" /> Cadastrar Primeiro Ingrediente
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ingrediente</TableHead>
                  <TableHead className="text-center">Unidade</TableHead>
                  <TableHead className="text-center">Custo/Un.</TableHead>
                  <TableHead className="text-center">Estoque</TableHead>
                  <TableHead className="text-center">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{item.emoji}</span>
                        <span className="font-medium">{item.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">{item.unit}</TableCell>
                    <TableCell className="text-center text-sm">
                      R$ {item.cost_per_unit.toFixed(2).replace(".", ",")}
                    </TableCell>
                    <TableCell className="text-center">{getStockBadge(item)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => quickAdjust(item.id, -1)} disabled={item.stock_quantity <= 0}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center text-sm font-bold">{item.stock_quantity}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => quickAdjust(item.id, 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setAdjustItem(item); setAdjustQty(""); setAdjustMode("add"); }}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => openEdit(item)}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget(item)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Ingrediente" : "Novo Ingrediente"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="w-16">
                <Label className="text-xs">Emoji</Label>
                <Input value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} className="text-center text-lg" maxLength={4} />
              </div>
              <div className="flex-1">
                <Label className="text-xs">Nome</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Queijo Mussarela" autoFocus />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Unidade</Label>
                <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Quantidade</Label>
                <Input type="number" min="0" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
              </div>
              <div>
                <Label className="text-xs">Estoque Mín.</Label>
                <Input type="number" min="0" value={form.min_stock} onChange={(e) => setForm({ ...form, min_stock: e.target.value })} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Custo por unidade (R$)</Label>
              <Input type="number" min="0" step="0.01" value={form.cost_per_unit} onChange={(e) => setForm({ ...form, cost_per_unit: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !form.name.trim()}>
              {saving ? "Salvando..." : editing ? "Salvar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Adjust Stock Dialog */}
      <Dialog open={!!adjustItem} onOpenChange={(open) => !open && setAdjustItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              📦 Ajustar Estoque — {adjustItem?.emoji} {adjustItem?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Estoque atual: <strong>{adjustItem?.stock_quantity} {adjustItem?.unit}</strong>
            </p>
            <div className="flex gap-2">
              <Button variant={adjustMode === "add" ? "default" : "outline"} size="sm" className="flex-1" onClick={() => setAdjustMode("add")}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar
              </Button>
              <Button variant={adjustMode === "remove" ? "default" : "outline"} size="sm" className="flex-1" onClick={() => setAdjustMode("remove")}>
                <Minus className="h-3.5 w-3.5 mr-1" /> Remover
              </Button>
              <Button variant={adjustMode === "set" ? "default" : "outline"} size="sm" className="flex-1" onClick={() => setAdjustMode("set")}>
                <Edit2 className="h-3.5 w-3.5 mr-1" /> Definir
              </Button>
            </div>
            <div>
              <Label className="text-xs">Quantidade</Label>
              <Input type="number" min="0" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} autoFocus />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustItem(null)}>Cancelar</Button>
            <Button onClick={handleAdjustSave} disabled={!adjustQty}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir ingrediente?</AlertDialogTitle>
            <AlertDialogDescription>
              O ingrediente <strong>{deleteTarget?.emoji} {deleteTarget?.name}</strong> será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
