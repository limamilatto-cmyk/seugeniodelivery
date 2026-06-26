import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Copy, Ticket } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Coupon, CouponType } from "@/types/delivery";
import { COUPON_TYPE_LABELS } from "@/types/delivery";

type DBCoupon = {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  min_order: number | null;
  max_uses: number;
  used_count: number;
  valid_from: string;
  valid_until: string;
  active: boolean;
  description: string | null;
};

const toCoupon = (r: DBCoupon): Coupon => ({
  id: r.id,
  code: r.code,
  type: r.type,
  value: Number(r.value),
  minOrder: r.min_order ?? undefined,
  maxUses: r.max_uses,
  usedCount: r.used_count,
  validFrom: new Date(r.valid_from),
  validUntil: new Date(r.valid_until),
  active: r.active,
  description: r.description ?? undefined,
});

export default function CuponsPage() {
  const { store } = useOutletContext<{ store: { id: string } }>();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    code: "",
    type: "percentual" as CouponType,
    value: 0,
    minOrder: 0,
    maxUses: 50,
    validFrom: new Date().toISOString().split("T")[0],
    validUntil: "",
    description: "",
  });

  const load = async () => {
    if (!store?.id) return;
    const { data, error } = await (supabase as any)
      .from("store_coupons")
      .select("*")
      .eq("store_id", store.id)
      .order("created_at", { ascending: false });
    if (error) return;
    setCoupons(((data || []) as DBCoupon[]).map(toCoupon));
  };

  useEffect(() => { load(); }, [store?.id]);

  const handleAdd = async () => {
    if (!form.code || !form.validUntil) {
      toast({ title: "Preencha o código e a data de validade", variant: "destructive" });
      return;
    }
    const { error } = await (supabase as any).from("store_coupons").insert({
      store_id: store.id,
      code: form.code.toUpperCase(),
      type: form.type,
      value: form.value,
      min_order: form.minOrder || null,
      max_uses: form.maxUses,
      valid_from: new Date(form.validFrom).toISOString(),
      valid_until: new Date(form.validUntil).toISOString(),
      active: true,
      description: form.description || null,
    });
    if (error) {
      toast({ title: "Erro ao criar cupom", description: error.message, variant: "destructive" });
      return;
    }
    setForm({ code: "", type: "percentual", value: 0, minOrder: 0, maxUses: 50, validFrom: new Date().toISOString().split("T")[0], validUntil: "", description: "" });
    setOpen(false);
    toast({ title: "Cupom criado com sucesso!" });
    load();
  };

  const removeCoupon = async (id: string) => {
    await (supabase as any).from("store_coupons").delete().eq("id", id);
    load();
  };

  const toggleCoupon = async (id: string) => {
    const c = coupons.find((x) => x.id === id);
    if (!c) return;
    await (supabase as any).from("store_coupons").update({ active: !c.active }).eq("id", id);
    load();
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Código copiado!" });
  };

  const activeCoupons = coupons.filter((c) => c.active).length;
  const totalUsed = coupons.reduce((sum, c) => sum + c.usedCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">🎟️ Cupons</h1>
          <p className="text-muted-foreground">Cupons de desconto e promoções</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />Novo Cupom</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Criar Cupom</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Código</Label>
                <Input placeholder="Ex: DESC20" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Tipo</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as CouponType })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentual">Percentual (%)</SelectItem>
                      <SelectItem value="valor_fixo">Valor Fixo (R$)</SelectItem>
                      <SelectItem value="frete_gratis">Frete Grátis</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>{form.type === "percentual" ? "Desconto (%)" : "Valor (R$)"}</Label>
                  <Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} disabled={form.type === "frete_gratis"} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Pedido Mínimo (R$)</Label>
                  <Input type="number" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} />
                </div>
                <div className="grid gap-2">
                  <Label>Limite de Usos</Label>
                  <Input type="number" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Válido de</Label>
                  <Input type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label>Válido até</Label>
                  <Input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Descrição</Label>
                <Input placeholder="Descrição opcional" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <Button onClick={handleAdd} className="w-full">Criar Cupom</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total de Cupons</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">{coupons.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Ativos</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display text-success">{activeCoupons}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Usos Totais</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">{totalUsed}</div></CardContent>
        </Card>
      </div>

      <div className="grid gap-4">
        {coupons.map((coupon) => {
          const isExpired = new Date(coupon.validUntil) < new Date();
          const isFull = coupon.usedCount >= coupon.maxUses;
          return (
            <Card key={coupon.id} className={!coupon.active ? "opacity-60" : ""}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Ticket className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-lg">{coupon.code}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyCode(coupon.code)}>
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Badge variant={coupon.active && !isExpired && !isFull ? "default" : "secondary"}>
                        {isExpired ? "Expirado" : isFull ? "Esgotado" : coupon.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {coupon.type === "percentual" ? `${coupon.value}% de desconto` : coupon.type === "valor_fixo" ? `R$ ${coupon.value.toFixed(2)} de desconto` : "Frete grátis"}
                      {coupon.minOrder ? ` • Mín: R$ ${coupon.minOrder.toFixed(2)}` : ""}
                      {coupon.description ? ` • ${coupon.description}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {coupon.usedCount}/{coupon.maxUses} usos • Até {new Date(coupon.validUntil).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch checked={coupon.active} onCheckedChange={() => toggleCoupon(coupon.id)} />
                  <Button variant="ghost" size="icon" onClick={() => removeCoupon(coupon.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
