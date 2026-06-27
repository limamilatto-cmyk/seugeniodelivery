import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
import { Loader2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import { useToast } from "@/hooks/use-toast";

const EMPTY_ZONE = { name: "", fee: 0, estimatedTime: "", active: true, minOrderForFree: undefined as number | undefined };

interface AdminDeliveryZone {
  id: string;
  name: string;
  fee: number;
  estimatedTime: string;
  active: boolean;
  minOrderForFree?: number;
}

interface DeliveryZoneRow {
  id: string;
  name: string;
  fee: number;
  estimated_time: string | null;
  is_active: boolean;
  min_order_for_free: number | null;
}

function mapDeliveryZone(row: DeliveryZoneRow): AdminDeliveryZone {
  return {
    id: row.id,
    name: row.name,
    fee: Number(row.fee) || 0,
    estimatedTime: row.estimated_time ?? "",
    active: row.is_active,
    minOrderForFree: row.min_order_for_free ?? undefined,
  };
}

export default function TaxasPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const [deliveryZones, setDeliveryZones] = useState<AdminDeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ZONE);

  const fetchDeliveryZones = useCallback(async (showLoading = true) => {
    if (!store?.id) return;
    if (showLoading) setLoading(true);

    const { data, error } = await supabase
      .from("store_delivery_zones")
      .select("id,name,fee,estimated_time,is_active,min_order_for_free")
      .eq("store_id", store.id)
      .order("name", { ascending: true });

    if (error) {
      toast({ title: "Erro ao carregar taxas", description: error.message, variant: "destructive" });
      setDeliveryZones([]);
    } else {
      setDeliveryZones(((data ?? []) as DeliveryZoneRow[]).map(mapDeliveryZone));
    }

    setLoading(false);
  }, [store?.id, toast]);

  useEffect(() => {
    fetchDeliveryZones();

    if (!store?.id) return;
    const channel = supabase
      .channel(`admin_delivery_zones_${store.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_delivery_zones", filter: `store_id=eq.${store.id}` },
        () => fetchDeliveryZones(false)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchDeliveryZones, store?.id]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_ZONE);
    setShowDialog(true);
  };

  const openEdit = (zone: AdminDeliveryZone) => {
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

  const handleSave = async () => {
    if (!store?.id) return;
    if (!form.name.trim()) {
      toast({ title: "Nome obrigatório", variant: "destructive" });
      return;
    }
    if (form.fee < 0) {
      toast({ title: "Taxa inválida", variant: "destructive" });
      return;
    }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      fee: form.fee,
      estimated_time: form.estimatedTime.trim() || null,
      is_active: form.active,
      min_order_for_free: form.minOrderForFree ?? null,
    };

    const { error } = editingId
      ? await supabase.from("store_delivery_zones").update(payload).eq("id", editingId).eq("store_id", store.id)
      : await supabase.from("store_delivery_zones").insert({ ...payload, store_id: store.id });

    setSaving(false);
    if (error) {
      toast({ title: "Erro ao salvar taxa", description: error.message, variant: "destructive" });
      return;
    }

    await fetchDeliveryZones(false);
    toast({ title: editingId ? "Região atualizada!" : "Região adicionada!" });
    setShowDialog(false);
  };

  const handleRemove = async (id: string) => {
    if (!store?.id) return;
    const { error } = await supabase.from("store_delivery_zones").delete().eq("id", id).eq("store_id", store.id);
    if (error) {
      toast({ title: "Erro ao remover região", description: error.message, variant: "destructive" });
      return;
    }
    setDeliveryZones((prev) => prev.filter((zone) => zone.id !== id));
    toast({ title: "Região removida" });
  };

  const handleActiveChange = async (id: string, active: boolean) => {
    if (!store?.id) return;
    setDeliveryZones((prev) => prev.map((zone) => (zone.id === id ? { ...zone, active } : zone)));
    const { error } = await supabase
      .from("store_delivery_zones")
      .update({ is_active: active })
      .eq("id", id)
      .eq("store_id", store.id);

    if (error) {
      setDeliveryZones((prev) => prev.map((zone) => (zone.id === id ? { ...zone, active: !active } : zone)));
      toast({ title: "Erro ao atualizar status", description: error.message, variant: "destructive" });
    }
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
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                    Carregando taxas cadastradas...
                  </TableCell>
                </TableRow>
              ) : deliveryZones.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    Nenhuma região cadastrada. Cadastre aqui para aparecer no cardápio.
                  </TableCell>
                </TableRow>
              ) : deliveryZones.map((zone) => (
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
                      onCheckedChange={(checked) => handleActiveChange(zone.id, checked)}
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
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingId ? "Salvar" : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
