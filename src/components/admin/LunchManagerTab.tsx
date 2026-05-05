import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, GripVertical, Utensils, Check, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Settings2 } from "lucide-react";

interface LunchOption {
  id: string;
  name: string;
  category: "acompanhamento" | "carne" | "salada";
  is_active: boolean;
}

interface LunchSetting {
  category: "acompanhamento" | "carne" | "salada";
  max_items: number;
}

interface LunchManagerTabProps {
  storeId: string;
}

export function LunchManagerTab({ storeId }: LunchManagerTabProps) {
  const { toast } = useToast();
  const [options, setOptions] = useState<LunchOption[]>([]);
  const [settings, setSettings] = useState<LunchSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<"acompanhamento" | "carne" | "salada">("acompanhamento");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const fetchOptions = async () => {
    setLoading(true);
    const [optRes, setRes] = await Promise.all([
      supabase
      .from("store_lunch_options")
      .select("*")
      .eq("store_id", storeId)
      .order("category")
      .order("sort_order"),
      supabase
      .from("store_lunch_settings")
      .select("*")
      .eq("store_id", storeId)
    ]);
    
    if (optRes.error) {
      toast({ title: "Erro ao carregar", description: optRes.error.message, variant: "destructive" });
    } else {
      setOptions(optRes.data as LunchOption[]);
    }

    if (!setRes.error) {
      setSettings(setRes.data as LunchSetting[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchOptions();
  }, [storeId]);

  const handleAddOption = async () => {
    if (!newName.trim()) return;
    const { data, error } = await supabase
      .from("store_lunch_options")
      .insert({
        store_id: storeId,
        name: newName.trim(),
        category: newCategory,
        sort_order: options.filter(o => o.category === newCategory).length
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Erro ao adicionar", description: error.message, variant: "destructive" });
    } else {
      setNewName("");
      setOptions(prev => [...prev, data as LunchOption]);
      toast({ title: "Adicionado com sucesso!" });
    }
  };

  const handleToggleActive = async (option: LunchOption) => {
    const { error } = await supabase
      .from("store_lunch_options")
      .update({ is_active: !option.is_active })
      .eq("id", option.id);
    
    if (!error) {
      setOptions(prev => prev.map(o => o.id === option.id ? { ...o, is_active: !o.is_active } : o));
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("store_lunch_options").delete().eq("id", id);
    if (!error) {
      setOptions(prev => prev.filter(o => o.id !== id));
      toast({ title: "Excluído com sucesso!" });
    }
  };

  const handleUpdateLimit = async (category: string, limit: number) => {
    const { error } = await supabase
      .from("store_lunch_settings")
      .upsert({ store_id: storeId, category, max_items: limit }, { onConflict: "store_id,category" });
    
    if (!error) {
      setSettings(prev => {
        const existing = prev.find(s => s.category === category);
        if (existing) return prev.map(s => s.category === category ? { ...s, max_items: limit } : s);
        return [...prev, { category: category as any, max_items: limit }];
      });
      toast({ title: "Limite atualizado!" });
    }
  };

  const renderCategory = (cat: "acompanhamento" | "carne" | "salada", title: string) => {
    const catOptions = options.filter(o => o.category === cat);
    const limit = settings.find(s => s.category === cat)?.max_items || (cat === 'carne' ? 1 : cat === 'acompanhamento' ? 3 : 2);

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500 flex items-center gap-2">
            {title}
            <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded-full">{catOptions.length}</span>
          </h3>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Limite:</span>
            <Input 
              type="number" 
              className="h-6 w-12 text-[11px] px-1 text-center" 
              value={limit}
              min={1}
              max={20}
              onChange={(e) => handleUpdateLimit(cat, parseInt(e.target.value) || 1)}
            />
          </div>
        </div>
        <div className="grid gap-2">
          {catOptions.length === 0 ? (
            <p className="text-xs text-slate-400 italic px-1">Nenhuma opção cadastrada.</p>
          ) : (
            catOptions.map(opt => (
              <div key={opt.id} className={`flex items-center justify-between p-3 rounded-lg border bg-white shadow-sm transition-opacity ${!opt.is_active && 'opacity-60'}`}>
                <div className="flex items-center gap-3 flex-1">
                  <GripVertical className="h-4 w-4 text-slate-300" />
                  {editingId === opt.id ? (
                    <Input
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={async () => {
                        if (editingName.trim() && editingName !== opt.name) {
                          await supabase.from("store_lunch_options").update({ name: editingName.trim() }).eq("id", opt.id);
                          setOptions(prev => prev.map(o => o.id === opt.id ? { ...o, name: editingName.trim() } : o));
                        }
                        setEditingId(null);
                      }}
                      onKeyDown={(e) => e.key === "Enter" && (e.target as any).blur()}
                      className="h-8 py-0"
                    />
                  ) : (
                    <span className="text-sm font-medium text-slate-700">{opt.name}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={opt.is_active} onCheckedChange={() => handleToggleActive(opt)} className="scale-75" />
                  <Button variant="ghost" size="sm" onClick={() => { setEditingId(opt.id); setEditingName(opt.name); }} className="h-8 w-8 p-0">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(opt.id)} className="h-8 w-8 p-0 text-slate-400 hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  if (loading) return <div className="py-12 text-center text-slate-400">Carregando opções...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex flex-col sm:flex-row items-end gap-3">
        <div className="flex-1 w-full space-y-1.5">
          <label className="text-xs font-bold text-emerald-700 uppercase">Novo item de Almoço</label>
          <div className="flex gap-2">
            <select 
              value={newCategory} 
              onChange={(e) => setNewCategory(e.target.value as any)}
              className="h-10 px-3 rounded-md border border-emerald-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="acompanhamento">Acompanhamento</option>
              <option value="carne">Carne</option>
              <option value="salada">Salada</option>
            </select>
            <Input 
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex: Arroz Branco, Feijão, Bife Acebolado..."
              className="flex-1 h-10 border-emerald-200"
              onKeyDown={(e) => e.key === "Enter" && handleAddOption()}
            />
          </div>
        </div>
        <Button onClick={handleAddOption} disabled={!newName.trim()} className="bg-emerald-600 hover:bg-emerald-700 h-10">
          <Plus className="h-4 w-4 mr-1" /> Adicionar
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {renderCategory("acompanhamento", "Acompanhamentos")}
        {renderCategory("carne", "Carnes")}
        {renderCategory("salada", "Saladas")}
      </div>
    </div>
  );
}
