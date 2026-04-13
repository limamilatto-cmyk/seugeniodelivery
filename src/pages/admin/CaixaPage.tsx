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
import { Calculator, DoorOpen, DoorClosed, ArrowDownCircle, ArrowUpCircle, Plus } from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import type { PaymentMethod } from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";

export default function CaixaPage() {
  const { cashRegister, openCashRegister, closeCashRegister, addCashMovement, paymentMethods } = useStore();
  const { toast } = useToast();
  const [showOpenDialog, setShowOpenDialog] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [showMovementDialog, setShowMovementDialog] = useState(false);
  const [openingBalance, setOpeningBalance] = useState("");
  const [movementType, setMovementType] = useState<"entrada" | "saida">("entrada");
  const [movementAmount, setMovementAmount] = useState("");
  const [movementDescription, setMovementDescription] = useState("");
  const [movementPayment, setMovementPayment] = useState<PaymentMethod>("dinheiro");

  const handleOpen = () => {
    const balance = parseFloat(openingBalance);
    if (isNaN(balance) || balance < 0) {
      toast({ title: "Valor inválido", description: "Informe um valor válido para abertura", variant: "destructive" });
      return;
    }
    openCashRegister(balance);
    setShowOpenDialog(false);
    setOpeningBalance("");
    toast({ title: "✅ Caixa aberto!", description: `Saldo inicial: R$ ${balance.toFixed(2)}` });
  };

  const handleClose = () => {
    closeCashRegister();
    setShowCloseDialog(false);
    toast({ title: "Caixa fechado!", description: "Resumo do dia salvo com sucesso" });
  };

  const handleAddMovement = () => {
    const amount = parseFloat(movementAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ title: "Valor inválido", variant: "destructive" });
      return;
    }
    if (!movementDescription.trim()) {
      toast({ title: "Descrição obrigatória", variant: "destructive" });
      return;
    }
    addCashMovement({
      type: movementType,
      amount,
      description: movementDescription.trim(),
      paymentMethod: movementPayment,
    });
    setShowMovementDialog(false);
    setMovementAmount("");
    setMovementDescription("");
    toast({ title: `${movementType === "entrada" ? "Entrada" : "Saída"} registrada!`, description: `R$ ${amount.toFixed(2)}` });
  };

  const totalEntradas = cashRegister?.movements.filter((m) => m.type === "entrada").reduce((s, m) => s + m.amount, 0) ?? 0;
  const totalSaidas = cashRegister?.movements.filter((m) => m.type === "saida").reduce((s, m) => s + m.amount, 0) ?? 0;
  const saldoAtual = (cashRegister?.openingBalance ?? 0) + totalEntradas - totalSaidas;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Caixa</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Controle de caixa diário</p>
        </div>
        {cashRegister?.isOpen ? (
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-lg h-9 text-[13px]" onClick={() => setShowMovementDialog(true)}>
              <Plus className="mr-2 h-3.5 w-3.5" /> Movimento
            </Button>
            <Button variant="destructive" className="rounded-lg h-9 text-[13px]" onClick={() => setShowCloseDialog(true)}>
              <DoorClosed className="mr-2 h-3.5 w-3.5" /> Fechar Caixa
            </Button>
          </div>
        ) : (
          <Button className="rounded-lg h-9 text-[13px]" onClick={() => setShowOpenDialog(true)}>
            <DoorOpen className="mr-2 h-3.5 w-3.5" /> Abrir Caixa
          </Button>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-[10px] border border-border/60 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-[13px] font-medium text-muted-foreground">Status</CardTitle>
          </CardHeader>
          <CardContent>
            {cashRegister?.isOpen ? (
              <Badge className="bg-success text-success-foreground text-[13px] px-3 py-1 rounded-md">Aberto</Badge>
            ) : cashRegister?.closedAt ? (
              <Badge variant="outline" className="text-[13px] px-3 py-1 rounded-md">Fechado</Badge>
            ) : (
              <span className="text-muted-foreground text-sm">Não iniciado</span>
            )}
            {cashRegister?.openedAt && (
              <p className="text-[11px] text-muted-foreground mt-1">
                Aberto às {cashRegister.openedAt.toLocaleTimeString("pt-BR")}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[10px] border border-border/60 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-[13px] font-medium text-muted-foreground">Saldo Inicial</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display tracking-tight">
              R$ {(cashRegister?.openingBalance ?? 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[10px] border border-border/60 shadow-none bg-gradient-to-br from-emerald-500/5 to-transparent">
          <CardHeader className="pb-2">
            <CardTitle className="text-[13px] font-medium text-muted-foreground flex items-center gap-1.5">
              <ArrowDownCircle className="h-3.5 w-3.5 text-success" /> Entradas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-success tracking-tight">
              R$ {totalEntradas.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[10px] border border-border/60 shadow-none bg-gradient-to-br from-red-500/5 to-transparent">
          <CardHeader className="pb-2">
            <CardTitle className="text-[13px] font-medium text-muted-foreground flex items-center gap-1.5">
              <ArrowUpCircle className="h-3.5 w-3.5 text-destructive" /> Saídas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-destructive tracking-tight">
              R$ {totalSaidas.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Current balance */}
      {cashRegister && (
        <Card className="rounded-[10px] border border-primary/15 bg-gradient-to-br from-primary/5 via-primary/3 to-transparent shadow-none">
          <CardContent className="py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-gradient-to-br from-primary to-primary/80 shadow-sm">
                <Calculator className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <p className="text-[13px] text-muted-foreground">Saldo Atual</p>
                <p className="text-3xl font-bold font-display text-primary tracking-tight">R$ {saldoAtual.toFixed(2)}</p>
              </div>
            </div>
            <div className="text-right text-[13px] text-muted-foreground">
              <p>{cashRegister.movements.length} movimentações</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Movements table */}
      {cashRegister && cashRegister.movements.length > 0 && (
        <Card className="rounded-[10px] border border-border/60 shadow-none">
          <CardHeader>
            <CardTitle className="font-display text-[15px] font-semibold tracking-tight">Movimentações</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hora</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Pagamento</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cashRegister.movements.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="text-[13px]">
                      {m.createdAt.toLocaleTimeString("pt-BR")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={m.type === "entrada" ? "default" : "destructive"} className={`rounded-md ${m.type === "entrada" ? "bg-success text-success-foreground" : ""}`}>
                        {m.type === "entrada" ? "Entrada" : "Saída"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[13px]">{m.description}</TableCell>
                    <TableCell className="text-[13px] capitalize">{m.paymentMethod}</TableCell>
                    <TableCell className={`text-right font-display font-bold ${m.type === "entrada" ? "text-success" : "text-destructive"}`}>
                      {m.type === "entrada" ? "+" : "-"}R$ {m.amount.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {!cashRegister && (
        <Card className="rounded-[10px] border border-border/60 shadow-none">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <span className="text-5xl mb-4">🧾</span>
            <h2 className="font-display text-lg font-semibold mb-2 tracking-tight">Nenhum caixa aberto</h2>
            <p className="text-muted-foreground text-[13px] text-center max-w-md mb-4">
              Abra o caixa para começar a registrar as movimentações do dia.
            </p>
            <Button className="rounded-lg" onClick={() => setShowOpenDialog(true)}>
              <DoorOpen className="mr-2 h-4 w-4" /> Abrir Caixa
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Open dialog */}
      <Dialog open={showOpenDialog} onOpenChange={setShowOpenDialog}>
        <DialogContent className="rounded-[12px]">
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight">Abrir Caixa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-[13px] font-medium">Saldo Inicial (R$)</label>
              <Input
                type="number"
                placeholder="0,00"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                min="0"
                step="0.01"
                className="rounded-lg mt-1"
              />
              <p className="text-[11px] text-muted-foreground mt-1">Quanto dinheiro há no caixa agora?</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-lg" onClick={() => setShowOpenDialog(false)}>Cancelar</Button>
            <Button className="rounded-lg" onClick={handleOpen}>Abrir Caixa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close dialog */}
      <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
        <DialogContent className="rounded-[12px]">
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight">Fechar Caixa</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-[13px]">Resumo do caixa:</p>
            <div className="rounded-[10px] border p-4 space-y-2">
              <div className="flex justify-between text-[13px]">
                <span>Saldo Inicial</span>
                <span>R$ {(cashRegister?.openingBalance ?? 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[13px] text-success">
                <span>Total Entradas</span>
                <span>+R$ {totalEntradas.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[13px] text-destructive">
                <span>Total Saídas</span>
                <span>-R$ {totalSaidas.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-bold font-display">
                <span>Saldo Final</span>
                <span className="text-primary">R$ {saldoAtual.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-lg" onClick={() => setShowCloseDialog(false)}>Cancelar</Button>
            <Button variant="destructive" className="rounded-lg" onClick={handleClose}>Confirmar Fechamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add movement dialog */}
      <Dialog open={showMovementDialog} onOpenChange={setShowMovementDialog}>
        <DialogContent className="rounded-[12px]">
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight">Nova Movimentação</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-[13px] font-medium">Tipo</label>
              <Select value={movementType} onValueChange={(v) => setMovementType(v as "entrada" | "saida")}>
                <SelectTrigger className="rounded-lg mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entrada">✅ Entrada</SelectItem>
                  <SelectItem value="saida">❌ Saída</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[13px] font-medium">Valor (R$)</label>
              <Input type="number" placeholder="0,00" value={movementAmount} onChange={(e) => setMovementAmount(e.target.value)} min="0.01" step="0.01" className="rounded-lg mt-1" />
            </div>
            <div>
              <label className="text-[13px] font-medium">Descrição</label>
              <Input placeholder="Ex: Troco para cliente" value={movementDescription} onChange={(e) => setMovementDescription(e.target.value)} className="rounded-lg mt-1" />
            </div>
            <div>
              <label className="text-[13px] font-medium">Forma de Pagamento</label>
              <Select value={movementPayment} onValueChange={(v) => setMovementPayment(v as PaymentMethod)}>
                <SelectTrigger className="rounded-lg mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dinheiro">💵 Dinheiro</SelectItem>
                  <SelectItem value="pix">📱 PIX</SelectItem>
                  <SelectItem value="credito">💳 Crédito</SelectItem>
                  <SelectItem value="debito">💳 Débito</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-lg" onClick={() => setShowMovementDialog(false)}>Cancelar</Button>
            <Button className="rounded-lg" onClick={handleAddMovement}>Registrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
