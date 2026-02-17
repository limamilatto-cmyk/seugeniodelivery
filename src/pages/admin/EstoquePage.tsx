import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { AlertTriangle, Package, Search, PackageOpen, Plus, Minus, Infinity, Edit2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface StockProduct {
  id: string;
  name: string;
  emoji: string;
  is_active: boolean;
  category_name: string;
  stock_quantity: number | null;
}

export default function EstoquePage() {
  const { store } = useOutletContext<{ store: CurrentStore | null }>();
  const { toast } = useToast();
  const [products, setProducts] = useState<StockProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"todos" | "ativos" | "inativos" | "baixo" | "zerado">("todos");

  // Dialog for adjusting stock
  const [adjustProduct, setAdjustProduct] = useState<StockProduct | null>(null);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustMode, setAdjustMode] = useState<"set" | "add" | "remove">("add");
  const [saving, setSaving] = useState(false);

  const fetchProducts = async () => {
    if (!store) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("store_products")
      .select("id, name, emoji, is_active, stock_quantity, store_categories(name)")
      .eq("store_id", store.id)
      .order("sort_order");

    if (error) {
      console.error("Error fetching products:", error);
      setLoading(false);
      return;
    }

    const mapped: StockProduct[] = (data || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      emoji: p.emoji || "🍽️",
      is_active: p.is_active,
      category_name: p.store_categories?.name || "Sem categoria",
      stock_quantity: p.stock_quantity,
    }));

    setProducts(mapped);
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, [store]);

  const filtered = useMemo(() => {
    return products
      .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
      .filter((p) => {
        if (filter === "ativos") return p.is_active;
        if (filter === "inativos") return !p.is_active;
        if (filter === "baixo") return p.stock_quantity !== null && p.stock_quantity > 0 && p.stock_quantity <= 5;
        if (filter === "zerado") return p.stock_quantity !== null && p.stock_quantity <= 0;
        return true;
      });
  }, [products, search, filter]);

  const activeCount = products.filter((p) => p.is_active).length;
  const lowStockCount = products.filter((p) => p.stock_quantity !== null && p.stock_quantity > 0 && p.stock_quantity <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock_quantity !== null && p.stock_quantity <= 0).length;

  const quickAdjust = async (productId: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const currentQty = product.stock_quantity ?? 0;
    const newQty = Math.max(0, currentQty + delta);

    const { error } = await supabase
      .from("store_products")
      .update({ stock_quantity: newQty })
      .eq("id", productId);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock_quantity: newQty } : p))
    );
  };

  const handleAdjustSave = async () => {
    if (!adjustProduct) return;
    const qty = parseInt(adjustQty);
    if (isNaN(qty) && adjustMode !== "set") return;

    setSaving(true);

    let newQty: number | null;
    if (adjustMode === "set") {
      newQty = adjustQty === "" ? null : Math.max(0, qty);
    } else if (adjustMode === "add") {
      newQty = Math.max(0, (adjustProduct.stock_quantity ?? 0) + qty);
    } else {
      newQty = Math.max(0, (adjustProduct.stock_quantity ?? 0) - qty);
    }

    const { error } = await supabase
      .from("store_products")
      .update({ stock_quantity: newQty })
      .eq("id", adjustProduct.id);

    setSaving(false);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === adjustProduct.id ? { ...p, stock_quantity: newQty } : p))
    );
    toast({ title: "✅ Estoque atualizado", description: `${adjustProduct.name}: ${newQty === null ? "Sem controle" : newQty + " un."}` });
    setAdjustProduct(null);
    setAdjustQty("");
  };

  const getStockBadge = (qty: number | null) => {
    if (qty === null) return <Badge variant="outline" className="gap-1"><Infinity className="h-3 w-3" /> Sem controle</Badge>;
    if (qty <= 0) return <Badge variant="destructive">Esgotado</Badge>;
    if (qty <= 5) return <Badge className="bg-warning text-warning-foreground">{qty} un. — Baixo</Badge>;
    return <Badge className="bg-success text-success-foreground">{qty} un.</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Estoque</h1>
        <p className="text-muted-foreground">Controle de estoque dos produtos</p>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">
              {loading ? <div className="h-8 w-12 animate-pulse rounded bg-muted" /> : products.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-primary">
              {loading ? <div className="h-8 w-12 animate-pulse rounded bg-muted" /> : activeCount}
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
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              ❌ Esgotados
            </CardTitle>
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
          <Input placeholder="Buscar produto..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="ativos">✅ Ativos</SelectItem>
            <SelectItem value="inativos">⚠️ Inativos</SelectItem>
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
                {products.length === 0 ? "Nenhum produto cadastrado" : "Nenhum produto encontrado"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Categoria</TableHead>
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
                        <div>
                          <span className="font-medium">{item.name}</span>
                          {!item.is_active && <Badge variant="secondary" className="ml-2 text-[10px]">Inativo</Badge>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">{item.category_name}</span>
                    </TableCell>
                    <TableCell className="text-center">
                      {getStockBadge(item.stock_quantity)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {item.stock_quantity !== null && (
                          <>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => quickAdjust(item.id, -1)}
                              disabled={item.stock_quantity <= 0}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center text-sm font-bold">{item.stock_quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => quickAdjust(item.id, 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 ml-1"
                          onClick={() => {
                            setAdjustProduct(item);
                            setAdjustQty("");
                            setAdjustMode("add");
                          }}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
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

      {/* Adjust Stock Dialog */}
      <Dialog open={!!adjustProduct} onOpenChange={(open) => !open && setAdjustProduct(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Ajustar Estoque — {adjustProduct?.emoji} {adjustProduct?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Estoque atual: <strong>{adjustProduct?.stock_quantity === null ? "Sem controle" : `${adjustProduct?.stock_quantity} un.`}</strong>
            </div>

            <div className="flex gap-2">
              <Button
                variant={adjustMode === "add" ? "default" : "outline"}
                size="sm"
                className="flex-1"
                onClick={() => setAdjustMode("add")}
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar
              </Button>
              <Button
                variant={adjustMode === "remove" ? "default" : "outline"}
                size="sm"
                className="flex-1"
                onClick={() => setAdjustMode("remove")}
              >
                <Minus className="h-3.5 w-3.5 mr-1" /> Remover
              </Button>
              <Button
                variant={adjustMode === "set" ? "default" : "outline"}
                size="sm"
                className="flex-1"
                onClick={() => setAdjustMode("set")}
              >
                <Edit2 className="h-3.5 w-3.5 mr-1" /> Definir
              </Button>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">
                {adjustMode === "set" ? "Nova quantidade (vazio = sem controle)" : "Quantidade"}
              </label>
              <Input
                type="number"
                min="0"
                placeholder={adjustMode === "set" ? "Deixe vazio para desativar controle" : "0"}
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                autoFocus
              />
            </div>

            {adjustMode === "set" && adjustQty === "" && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Infinity className="h-3 w-3" /> O produto ficará sem controle de estoque (ilimitado)
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustProduct(null)}>Cancelar</Button>
            <Button onClick={handleAdjustSave} disabled={saving || (adjustMode !== "set" && !adjustQty)}>
              {saving ? "Salvando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
