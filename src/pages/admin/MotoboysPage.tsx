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
import { Plus, Pencil, Trash2, Bike, Phone, MapPin, Package } from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import {
  type Motoboy,
  type MotoboyStatus,
  MOTOBOY_STATUS_LABELS,
  MOTOBOY_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";

const EMPTY_FORM = { name: "", phone: "", vehicle: "Moto", licensePlate: "", commissionRate: 5 };

export default function MotoboysPage() {
  const { motoboys, addMotoboy, updateMotoboy, removeMotoboy, setMotoboyStatus, orders, assignMotoboy } = useStore();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedMotoboyId, setSelectedMotoboyId] = useState<string>("");

  const availableMotoboys = motoboys.filter((m) => m.status === "disponivel");
  const deliveryOrders = orders.filter((o) => o.status === "saiu_entrega" || (o.status === "preparando" && o.address));
  const unassignedOrders = orders.filter((o) => (o.status === "preparando" || o.status === "saiu_entrega") && !o.motoboyId && o.address);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowDialog(true);
  };

  const openEdit = (mb: Motoboy) => {
    setEditingId(mb.id);
    setForm({ name: mb.name, phone: mb.phone, vehicle: mb.vehicle, licensePlate: mb.licensePlate ?? "", commissionRate: mb.commissionRate });
    setShowDialog(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast({ title: "Nome e telefone obrigatórios", variant: "destructive" });
      return;
    }
    if (editingId) {
      updateMotoboy(editingId, { ...form, licensePlate: form.licensePlate || undefined });
      toast({ title: "Motoboy atualizado!" });
    } else {
      addMotoboy({ ...form, licensePlate: form.licensePlate || undefined });
      toast({ title: "Motoboy cadastrado!" });
    }
    setShowDialog(false);
  };

  const handleRemove = (id: string) => {
    removeMotoboy(id);
    toast({ title: "Motoboy removido" });
  };

  const handleAssign = (orderId: string) => {
    if (!selectedMotoboyId) {
      toast({ title: "Selecione um motoboy", variant: "destructive" });
      return;
    }
    assignMotoboy(orderId, selectedMotoboyId);
    setShowAssignDialog(false);
    setSelectedMotoboyId("");
    toast({ title: "Pedido atribuído ao motoboy!" });
  };

  const totalEarnings = motoboys.reduce((s, m) => s + m.earnings, 0);
  const totalDeliveries = motoboys.reduce((s, m) => s + m.totalDeliveries, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Motoboys</h1>
          <p className="text-muted-foreground">Gestão de entregadores e entregas</p>
        </div>
        <div className="flex gap-2">
          {unassignedOrders.length > 0 && (
            <Button variant="outline" onClick={() => { setSelectedMotoboyId(""); setShowAssignDialog(true); }}>
              <Package className="mr-2 h-4 w-4" /> Atribuir Pedido ({unassignedOrders.length})
            </Button>
          )}
          <Button onClick={openNew}>
            <Plus className="mr-2 h-4 w-4" /> Novo Motoboy
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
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
            <CardTitle className="text-sm font-medium text-muted-foreground">Disponíveis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-success">{availableMotoboys.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Entregas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{totalDeliveries}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Comissões</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-primary">R$ {totalEarnings.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Motoboys table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Motoboy</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Veículo</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-center">Entregas</TableHead>
                <TableHead className="text-center">Comissão</TableHead>
                <TableHead>Ganhos</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {motoboys.map((mb) => {
                const activeOrder = orders.find((o) => o.id === mb.activeOrderId);
                return (
                  <TableRow key={mb.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                          <Bike className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="font-medium">{mb.name}</span>
                          {activeOrder && (
                            <p className="text-xs text-muted-foreground">
                              Pedido #{activeOrder.number} - {activeOrder.customer}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{mb.phone}</TableCell>
                    <TableCell className="text-sm">
                      {mb.vehicle}
                      {mb.licensePlate && <span className="text-muted-foreground ml-1">({mb.licensePlate})</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={MOTOBOY_STATUS_COLORS[mb.status]}>
                        {MOTOBOY_STATUS_LABELS[mb.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-display font-bold">{mb.totalDeliveries}</TableCell>
                    <TableCell className="text-center text-sm">{mb.commissionRate}%</TableCell>
                    <TableCell className="font-display font-bold text-primary">R$ {mb.earnings.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {mb.status === "offline" && (
                          <Button variant="ghost" size="sm" className="h-8 text-xs text-success" onClick={() => setMotoboyStatus(mb.id, "disponivel")}>
                            Ativar
                          </Button>
                        )}
                        {mb.status === "disponivel" && (
                          <Button variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground" onClick={() => setMotoboyStatus(mb.id, "offline")}>
                            Desativar
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(mb)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(mb.id)} disabled={mb.status === "em_entrega"}>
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">{editingId ? "Editar Motoboy" : "Novo Motoboy"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nome *</label>
              <Input placeholder="Nome completo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Telefone *</label>
              <Input placeholder="(00) 00000-0000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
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
                <Input placeholder="ABC-1234" value={form.licensePlate} onChange={(e) => setForm({ ...form, licensePlate: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Taxa de Comissão (%)</label>
              <Input type="number" min="0" max="100" step="0.5" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancelar</Button>
            <Button onClick={handleSave}>{editingId ? "Salvar" : "Cadastrar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Order Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">Atribuir Pedido a Motoboy</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Motoboy</label>
              <Select value={selectedMotoboyId} onValueChange={setSelectedMotoboyId}>
                <SelectTrigger><SelectValue placeholder="Selecione um motoboy" /></SelectTrigger>
                <SelectContent>
                  {availableMotoboys.map((mb) => (
                    <SelectItem key={mb.id} value={mb.id}>
                      {mb.name} ({mb.vehicle})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {availableMotoboys.length === 0 && (
                <p className="text-xs text-warning mt-1">Nenhum motoboy disponível no momento</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Pedidos sem motoboy</label>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {unassignedOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm">#{order.number}</span>
                        <span className="text-sm">{order.customer}</span>
                      </div>
                      {order.address && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3" /> {order.address}
                        </p>
                      )}
                      <p className="text-xs font-display font-bold text-primary mt-1">R$ {order.total.toFixed(2)}</p>
                    </div>
                    <Button
                      size="sm"
                      disabled={!selectedMotoboyId}
                      onClick={() => handleAssign(order.id)}
                    >
                      Atribuir
                    </Button>
                  </div>
                ))}
                {unassignedOrders.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhum pedido pendente de atribuição</p>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
