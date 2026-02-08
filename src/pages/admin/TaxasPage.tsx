import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
import { Plus, Pencil, Trash2, Truck, MapPin } from "lucide-react";
import { useStore } from "@/contexts/StoreContext";
import type { DeliveryZone } from "@/types/delivery";
import { useToast } from "@/hooks/use-toast";

const EMPTY_ZONE = { name: "", fee: 0, estimatedTime: "", active: true, minOrderForFree: undefined as number | undefined };

export default function TaxasPage() {
  const { deliveryZones, addDeliveryZone, updateDeliveryZone, removeDeliveryZone } = useStore();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ZONE);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_ZONE);
    setShowDialog(true);
  };

  const openEdit = (zone: DeliveryZone) => {
    setEditingId(zone.id);
    setForm({
      name: zone.name,
      fee: zone.fee,
      estimatedTime: zone.estimatedTime,
      active: zone.active,
      minOrderForFree: zone.minOrderForFree,
    });
    setShowDialog(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      toast({ title: "Nome obrigatório", variant: "destructive" });
      return;
    }
    if (form.fee < 0) {
      toast({ title: "Taxa inválida", variant: "destructive" });
      return;
    }

    if (editingId) {
      updateDeliveryZone(editingId, form);
      toast({ title: "Região atualizada!" });
    } else {
      addDeliveryZone(form);
      toast({ title: "Região adicionada!" });
    }
    setShowDialog(false);
  };

  const handleRemove = (id: string) => {
    removeDeliveryZone(id);
    toast({ title: "Região removida" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Taxas de Entrega</h1>
          <p className="text-muted-foreground">Configure as taxas por região</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Nova Região
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Regiões Ativas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">
              {deliveryZones.filter((z) => z.active).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Taxa Média</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-primary">
              R$ {deliveryZones.length > 0
                ? (deliveryZones.reduce((s, z) => s + z.fee, 0) / deliveryZones.length).toFixed(2)
                : "0,00"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Com Frete Grátis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-success">
              {deliveryZones.filter((z) => z.minOrderForFree).length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Região</TableHead>
                <TableHead>Taxa</TableHead>
                <TableHead>Frete Grátis</TableHead>
                <TableHead>Tempo Est.</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveryZones.map((zone) => (
                <TableRow key={zone.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      {zone.name}
                    </div>
                  </TableCell>
                  <TableCell className="font-display font-bold text-primary">
                    R$ {zone.fee.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    {zone.minOrderForFree ? (
                      <span className="text-sm">Acima de R$ {zone.minOrderForFree.toFixed(2)}</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{zone.estimatedTime}</TableCell>
                  <TableCell>
                    <Switch
                      checked={zone.active}
                      onCheckedChange={(checked) => updateDeliveryZone(zone.id, { active: checked })}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(zone)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(zone.id)}>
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
              {editingId ? "Editar Região" : "Nova Região"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nome da Região *</label>
              <Input placeholder="Ex: Centro" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Taxa de Entrega (R$)</label>
                <Input type="number" min="0" step="0.5" value={form.fee} onChange={(e) => setForm({ ...form, fee: parseFloat(e.target.value) || 0 })} />
              </div>
              <div>
                <label className="text-sm font-medium">Tempo Estimado</label>
                <Input placeholder="Ex: 30-45 min" value={form.estimatedTime} onChange={(e) => setForm({ ...form, estimatedTime: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Pedido Mínimo p/ Frete Grátis (R$)</label>
              <Input
                type="number"
                min="0"
                step="5"
                placeholder="Deixe vazio para não ter"
                value={form.minOrderForFree ?? ""}
                onChange={(e) => setForm({ ...form, minOrderForFree: e.target.value ? parseFloat(e.target.value) : undefined })}
              />
              <p className="text-xs text-muted-foreground mt-1">Opcional. Pedidos acima desse valor terão frete grátis.</p>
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
