import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Addon {
  id: string;
  name: string;
  price: number;
  is_active: boolean;
  is_charged: boolean;
  max_items: number;
}

interface Props {
  productId: string;
  storeId: string;
  productName: string;
}

export function ProductAddonsInline({ productId, storeId, productName }: Props) {
  const { toast } = useToast();
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");

  const fetchAddons = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("store_product_addons")
      .select("*")
      .eq("product_id", productId)
      .order("created_at");
    if (!error) setAddons((data || []) as Addon[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchAddons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleAdd = async () => {
    const name = newName.trim();
    if (!name) return;
    const price = parseFloat((newPrice || "0").replace(",", ".")) || 0;
    const { data, error } = await supabase
      .from("store_product_addons")
      .insert({
        product_id: productId,
        store_id: storeId,
        name,
        price,
        is_charged: price > 0,
        is_active: true,
        max_items: 1,
      })
      .select()
      .single();
    if (error) {
      toast({ title: "Erro ao adicionar", description: error.message, variant: "destructive" });
      return;
    }
    setAddons(prev => [...prev, data as Addon]);
    setNewName("");
    setNewPrice("");
  };

  const updateAddon = async (id: string, patch: Partial<Addon>) => {
    setAddons(prev => prev.map(a => a.id === id ? { ...a, ...patch } : a));
    const { error } = await supabase.from("store_product_addons").update(patch).eq("id", id);
    if (error) toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
  };

  const removeAddon = async (id: string) => {
    setAddons(prev => prev.filter(a => a.id !== id));
    await supabase.from("store_product_addons").delete().eq("id", id);
  };

  return (
    <div className="bg-slate-50/60 border-t border-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 bg-amber-50/60 border-b border-amber-100">
        <div>
          <p className="text-sm font-semibold text-slate-800">Complementos {productName}</p>
          <p className="text-[11px] text-slate-500">
            Múltiplo · {addons.length} complemento{addons.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome do complemento"
            className="h-8 w-44 bg-white text-sm"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Input
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="R$ 0,00"
            className="h-8 w-20 bg-white text-sm"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button size="sm" onClick={handleAdd} className="h-8">
            <Plus className="h-3.5 w-3.5 mr-1" /> Novo
          </Button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="px-6 py-4 text-xs text-slate-400">Carregando complementos...</div>
      ) : addons.length === 0 ? (
        <div className="px-6 py-6 text-center text-xs text-slate-400">
          Nenhum complemento cadastrado. Adicione acima.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {addons.map((a) => (
            <div
              key={a.id}
              className={`flex items-center gap-3 px-6 py-2.5 hover:bg-white transition-colors ${!a.is_active && "opacity-60"}`}
            >
              <GripVertical className="h-4 w-4 text-slate-300 shrink-0" />
              <Input
                value={a.name}
                onChange={(e) => setAddons(prev => prev.map(x => x.id === a.id ? { ...x, name: e.target.value } : x))}
                onBlur={(e) => updateAddon(a.id, { name: e.target.value.trim() })}
                className="h-8 flex-1 bg-white text-sm"
              />
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-400">R$</span>
                <Input
                  value={a.price.toFixed(2).replace(".", ",")}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value.replace(",", ".")) || 0;
                    setAddons(prev => prev.map(x => x.id === a.id ? { ...x, price: v } : x));
                  }}
                  onBlur={(e) => {
                    const v = parseFloat(e.target.value.replace(",", ".")) || 0;
                    updateAddon(a.id, { price: v, is_charged: v > 0 });
                  }}
                  className="h-8 w-20 bg-white text-sm text-right"
                />
              </div>
              <Switch
                checked={a.is_active}
                onCheckedChange={(v) => updateAddon(a.id, { is_active: v })}
                className="scale-75"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeAddon(a.id)}
                className="h-8 w-8 p-0 text-slate-400 hover:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}