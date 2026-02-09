import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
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
import { Plus, Pencil, Trash2, Bike } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface StoreMotoboy {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  license_plate: string | null;
  is_active: boolean;
}

const EMPTY_FORM = { name: "", phone: "", vehicle: "Moto", licensePlate: "" };

export default function MotoboysPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const [motoboys, setMotoboys] = useState<StoreMotoboy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchMotoboys = useCallback(async () => {
    if (!store) return;
    const { data, error } = await supabase
      .from("store_motoboys")
      .select("*")
      .eq("store_id", store.id)
      .order("name");

    if (error) {
      console.error("Error fetching motoboys:", error);
    } else {
      setMotoboys((data || []) as StoreMotoboy[]);
    }
    setLoading(false);
  }, [store]);

  useEffect(() => {
    fetchMotoboys();
  }, [fetchMotoboys]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowDialog(true);
  };

  const openEdit = (mb: StoreMotoboy) => {
    setEditingId(mb.id);
    setForm({
      name: mb.name,
      phone: mb.phone,
      vehicle: mb.vehicle,
      licensePlate: mb.license_plate ?? "",
    });
    setShowDialog(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast({ title: "Nome e telefone obrigatórios", variant: "destructive" });
      return;
    }
    if (!store) return;

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      vehicle: form.vehicle,
      license_plate: form.licensePlate.trim() || null,
      store_id: store.id,
    };

    if (editingId) {
      const { error } = await supabase
        .from("store_motoboys")
        .update(payload)
        .eq("id", editingId);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "Motoboy atualizado!" });
    } else {
      const { error } = await supabase
        .from("store_motoboys")
        .insert(payload);
      if (error) {
        toast({ title: "Erro ao cadastrar", description: error.message, variant: "destructive" });
        return;
      }
      toast({ title: "Motoboy cadastrado!" });
    }
    setShowDialog(false);
    fetchMotoboys();
  };

  const handleRemove = async (id: string) => {
    const { error } = await supabase.from("store_motoboys").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao remover", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Motoboy removido" });
    fetchMotoboys();
  };

  const handleToggleActive = async (mb: StoreMotoboy) => {
    const { error } = await supabase
      .from("store_motoboys")
      .update({ is_active: !mb.is_active })
      .eq("id", mb.id);
    if (error) {
      toast({ title: "Erro ao alterar status", variant: "destructive" });
      return;
    }
    fetchMotoboys();
  };

  const activeMotoboys = motoboys.filter((m) => m.is_active);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Motoboys</h1>
          <p className="text-muted-foreground">Gestão de entregadores</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Novo Motoboy
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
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
            <CardTitle className="text-sm font-medium text-muted-foreground">Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-success">{activeMotoboys.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Inativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display text-muted-foreground">{motoboys.length - activeMotoboys.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Motoboy</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Veículo</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Carregando...
                  </TableCell>
                </TableRow>
              ) : motoboys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhum motoboy cadastrado
                  </TableCell>
                </TableRow>
              ) : (
                motoboys.map((mb) => (
                  <TableRow key={mb.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                          <Bike className="h-4 w-4" />
                        </div>
                        <span className="font-medium">{mb.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{mb.phone}</TableCell>
                    <TableCell className="text-sm">
                      {mb.vehicle}
                      {mb.license_plate && (
                        <span className="text-muted-foreground ml-1">({mb.license_plate})</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={mb.is_active ? "default" : "secondary"}>
                        {mb.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleToggleActive(mb)}
                        >
                          {mb.is_active ? "Desativar" : "Ativar"}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(mb)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(mb.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingId ? "Editar Motoboy" : "Novo Motoboy"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Nome *</label>
              <Input
                placeholder="Nome completo"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Telefone *</label>
              <Input
                placeholder="(00) 00000-0000"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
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
                <Input
                  placeholder="ABC-1234"
                  value={form.licensePlate}
                  onChange={(e) => setForm({ ...form, licensePlate: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave}>
              {editingId ? "Salvar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
