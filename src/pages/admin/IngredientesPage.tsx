import { useState } from "react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, Search, AlertTriangle, Link2 } from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import { MOCK_PRODUCTS, type Ingredient } from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";

const EMPTY_FORM = { name: "", unit: "un", quantity: 0, minQuantity: 5, cost: 0, supplier: "", productIds: [] as number[] };

export default function IngredientesPage() {
  const { ingredients, addIngredient, updateIngredient, removeIngredient } = useStore();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const lowStock = ingredients.filter((i) => i.quantity <= i.minQuantity);
  const filtered = ingredients.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowDialog(true);
  };

  const openEdit = (ing: Ingredient) => {
    setEditingId(ing.id);
    setForm({
      name: ing.name,
      unit: ing.unit,
      quantity: ing.quantity,
      minQuantity: ing.minQuantity,
      cost: ing.cost,
      supplier: ing.supplier ?? "",
      productIds: ing.productIds,
    });
    setShowDialog(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      toast({ title: "Nome obrigatório", variant: "destructive" });
      return;
    }
    if (editingId) {
      updateIngredient(editingId, { ...form, supplier: form.supplier || undefined });
      toast({ title: "Ingrediente atualizado!" });
    } else {
      addIngredient({ ...form, supplier: form.supplier || undefined });
      toast({ title: "Ingrediente adicionado!" });
    }
    setShowDialog(false);
  };

  const handleRemove = (id: string) => {
    removeIngredient(id);
    toast({ title: "Ingrediente removido" });
  };

  const toggleProduct = (productId: number) => {
    setForm((prev) => ({
      ...prev,
      productIds: prev.productIds.includes(productId)
        ? prev.productIds.filter((id) => id !== productId)
        : [...prev.productIds, productId],
    }));
  };

  const totalCost = ingredients.reduce((sum, i) => sum + i.cost * i.quantity, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Ingredientes</h1>
          <p className="text-muted-foreground">Cadastro e controle de ingredientes</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Novo Ingrediente
        </Button>
      </div>

      {lowStock.length > 0 && (
        <Card className="border-warning/50 bg-warning/5">
          <CardContent className="py-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
            <div>
              <p className="font-medium text-sm">{lowStock.length} ingrediente(s) com estoque baixo</p>
              <p className="text-xs text-muted-foreground">{lowStock.map((i) => i.name).join(", ")}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de Ingredientes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{ingredients.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Custo Total em Estoque</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-primary">R$ {totalCost.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <AlertTriangle className="h-4 w-4 text-warning" /> Estoque Baixo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-warning">{lowStock.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar ingrediente..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ingrediente</TableHead>
                <TableHead className="text-center">Qtd</TableHead>
                <TableHead className="text-center">Mínimo</TableHead>
                <TableHead>Custo Unit.</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead className="text-center">Produtos</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((ing) => {
                const isLow = ing.quantity <= ing.minQuantity;
                return (
                  <TableRow key={ing.id} className={isLow ? "bg-warning/5" : ""}>
                    <TableCell className="font-medium">{ing.name}</TableCell>
                    <TableCell className="text-center">
                      <span className={`font-display font-bold ${isLow ? "text-warning" : ""}`}>
                        {ing.quantity}
                      </span>
                      <span className="text-xs text-muted-foreground ml-1">{ing.unit}</span>
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">
                      {ing.minQuantity} {ing.unit}
                    </TableCell>
                    <TableCell className="text-sm">R$ {ing.cost.toFixed(2)}/{ing.unit}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{ing.supplier ?? "—"}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="text-xs">
                        <Link2 className="h-3 w-3 mr-1" /> {ing.productIds.length}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {isLow ? (
                        <Badge className="bg-warning text-warning-foreground">Baixo</Badge>
                      ) : (
                        <Badge className="bg-success text-success-foreground">OK</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(ing)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(ing.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingId ? "Editar Ingrediente" : "Novo Ingrediente"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Nome *</label>
                <Input placeholder="Ex: Queijo Mozzarella" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium">Unidade</label>
                <Input placeholder="Ex: kg, un, L" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium">Quantidade</label>
                <Input type="number" min="0" step="0.1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseFloat(e.target.value) || 0 })} />
              </div>
              <div>
                <label className="text-sm font-medium">Mínimo</label>
                <Input type="number" min="0" step="0.1" value={form.minQuantity} onChange={(e) => setForm({ ...form, minQuantity: parseFloat(e.target.value) || 0 })} />
              </div>
              <div>
                <label className="text-sm font-medium">Custo Unit. (R$)</label>
                <Input type="number" min="0" step="0.01" value={form.cost} onChange={(e) => setForm({ ...form, cost: parseFloat(e.target.value) || 0 })} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Fornecedor</label>
              <Input placeholder="Nome do fornecedor" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Produtos que usam este ingrediente</label>
              <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto border rounded-lg p-3">
                {MOCK_PRODUCTS.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox
                      checked={form.productIds.includes(p.id)}
                      onCheckedChange={() => toggleProduct(p.id)}
                    />
                    <span>{p.emoji} {p.name}</span>
                  </label>
                ))}
              </div>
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
