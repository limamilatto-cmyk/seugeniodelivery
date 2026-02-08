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
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, History, Package, Search, Settings2 } from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import type { StockMovement } from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";

export default function EstoquePage() {
  const { stockItems, stockMovements, updateStock, updateMinQuantity } = useStore();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [showMovementDialog, setShowMovementDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [showMinDialog, setShowMinDialog] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [movementType, setMovementType] = useState<StockMovement["type"]>("entrada");
  const [movementQty, setMovementQty] = useState("");
  const [movementReason, setMovementReason] = useState("");
  const [newMinQty, setNewMinQty] = useState("");
  const [filter, setFilter] = useState<"todos" | "baixo" | "ok">("todos");

  const lowStockItems = stockItems.filter((s) => s.quantity <= s.minQuantity);

  const filtered = stockItems
    .filter((s) => s.productName.toLowerCase().includes(search.toLowerCase()))
    .filter((s) => {
      if (filter === "baixo") return s.quantity <= s.minQuantity;
      if (filter === "ok") return s.quantity > s.minQuantity;
      return true;
    });

  const openMovement = (productId: number, type: StockMovement["type"]) => {
    setSelectedProductId(productId);
    setMovementType(type);
    setMovementQty("");
    setMovementReason("");
    setShowMovementDialog(true);
  };

  const handleMovement = () => {
    const qty = parseInt(movementQty);
    if (!selectedProductId || isNaN(qty) || qty <= 0) {
      toast({ title: "Quantidade inválida", variant: "destructive" });
      return;
    }
    if (!movementReason.trim()) {
      toast({ title: "Motivo obrigatório", variant: "destructive" });
      return;
    }
    updateStock(selectedProductId, qty, movementType, movementReason.trim());
    setShowMovementDialog(false);
    toast({ title: "Estoque atualizado!" });
  };

  const openHistory = (productId: number) => {
    setSelectedProductId(productId);
    setShowHistoryDialog(true);
  };

  const openMinEdit = (productId: number) => {
    setSelectedProductId(productId);
    const item = stockItems.find((s) => s.productId === productId);
    setNewMinQty(String(item?.minQuantity ?? 10));
    setShowMinDialog(true);
  };

  const handleMinUpdate = () => {
    const qty = parseInt(newMinQty);
    if (!selectedProductId || isNaN(qty) || qty < 0) {
      toast({ title: "Valor inválido", variant: "destructive" });
      return;
    }
    updateMinQuantity(selectedProductId, qty);
    setShowMinDialog(false);
    toast({ title: "Estoque mínimo atualizado!" });
  };

  const productMovements = stockMovements.filter((m) => m.productId === selectedProductId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Estoque</h1>
        <p className="text-muted-foreground">Controle de estoque dos produtos</p>
      </div>

      {/* Alert */}
      {lowStockItems.length > 0 && (
        <Card className="border-warning/50 bg-warning/5">
          <CardContent className="py-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
            <div>
              <p className="font-medium text-sm">
                {lowStockItems.length} {lowStockItems.length === 1 ? "produto" : "produtos"} com estoque baixo
              </p>
              <p className="text-xs text-muted-foreground">
                {lowStockItems.map((s) => s.productName).join(", ")}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de Produtos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{stockItems.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <AlertTriangle className="h-4 w-4 text-warning" /> Estoque Baixo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-warning">{lowStockItems.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Movimentações Hoje</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">
              {stockMovements.filter((m) => {
                const t = new Date();
                return m.createdAt.toDateString() === t.toDateString();
              }).length}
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
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="baixo">⚠️ Estoque Baixo</SelectItem>
            <SelectItem value="ok">✅ Estoque OK</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="text-center">Qtd Atual</TableHead>
                <TableHead className="text-center">Mínimo</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => {
                const isLow = item.quantity <= item.minQuantity;
                return (
                  <TableRow key={item.productId} className={isLow ? "bg-warning/5" : ""}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{item.emoji}</span>
                        <span className="font-medium">{item.productName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-display font-bold text-lg ${isLow ? "text-warning" : ""}`}>
                        {item.quantity}
                      </span>
                      <span className="text-xs text-muted-foreground ml-1">{item.unit}</span>
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">
                      {item.minQuantity} {item.unit}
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
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-success" title="Entrada" onClick={() => openMovement(item.productId, "entrada")}>
                          <ArrowDownCircle className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Saída" onClick={() => openMovement(item.productId, "saida")}>
                          <ArrowUpCircle className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Histórico" onClick={() => openHistory(item.productId)}>
                          <History className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Config mínimo" onClick={() => openMinEdit(item.productId)}>
                          <Settings2 className="h-4 w-4" />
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

      {/* Movement Dialog */}
      <Dialog open={showMovementDialog} onOpenChange={setShowMovementDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">
              {movementType === "entrada" ? "📥 Entrada de Estoque" : movementType === "saida" ? "📤 Saída de Estoque" : "📝 Ajuste de Estoque"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Produto</label>
              <p className="text-sm text-muted-foreground">{stockItems.find((s) => s.productId === selectedProductId)?.productName}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Tipo</label>
              <Select value={movementType} onValueChange={(v) => setMovementType(v as StockMovement["type"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="entrada">📥 Entrada</SelectItem>
                  <SelectItem value="saida">📤 Saída</SelectItem>
                  <SelectItem value="ajuste">📝 Ajuste (definir quantidade)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">
                {movementType === "ajuste" ? "Nova Quantidade" : "Quantidade"}
              </label>
              <Input type="number" min="0" placeholder="0" value={movementQty} onChange={(e) => setMovementQty(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium">Motivo *</label>
              <Input placeholder="Ex: Compra fornecedor, Vencido..." value={movementReason} onChange={(e) => setMovementReason(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMovementDialog(false)}>Cancelar</Button>
            <Button onClick={handleMovement}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              Histórico - {stockItems.find((s) => s.productId === selectedProductId)?.productName}
            </DialogTitle>
          </DialogHeader>
          {productMovements.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhuma movimentação registrada</p>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {productMovements.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={m.type === "entrada" ? "default" : m.type === "saida" ? "destructive" : "outline"}
                      className={m.type === "entrada" ? "bg-success text-success-foreground" : ""}>
                      {m.type === "entrada" ? "Entrada" : m.type === "saida" ? "Saída" : "Ajuste"}
                    </Badge>
                    <span>{m.reason}</span>
                  </div>
                  <div className="text-right">
                    <span className={`font-bold font-display ${m.type === "entrada" ? "text-success" : m.type === "saida" ? "text-destructive" : ""}`}>
                      {m.type === "entrada" ? "+" : m.type === "saida" ? "-" : ""}{m.quantity}
                    </span>
                    <p className="text-xs text-muted-foreground">{m.createdAt.toLocaleString("pt-BR")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Min Quantity Dialog */}
      <Dialog open={showMinDialog} onOpenChange={setShowMinDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">Estoque Mínimo</DialogTitle>
          </DialogHeader>
          <div>
            <label className="text-sm font-medium">Quantidade mínima para alerta</label>
            <Input type="number" min="0" value={newMinQty} onChange={(e) => setNewMinQty(e.target.value)} />
            <p className="text-xs text-muted-foreground mt-1">Quando o estoque ficar abaixo desse valor, um alerta será exibido.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMinDialog(false)}>Cancelar</Button>
            <Button onClick={handleMinUpdate}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
