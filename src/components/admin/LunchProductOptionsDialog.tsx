import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Check, X, ListFilter } from "lucide-react";

interface Option {
  id: string;
  name: string;
  category: string;
}

interface Props {
  product: { id: string; name: string };
  allOptions: Option[];
  onClose: () => void;
}

export function LunchProductOptionsDialog({ product, allOptions, onClose }: Props) {
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSelected = async () => {
      const { data } = await supabase
        .from("store_lunch_product_options")
        .select("option_id")
        .eq("product_id", product.id);
      
      if (data && data.length > 0) {
        setSelectedIds(data.map(d => d.option_id));
      } else {
        // Se for a primeira vez, selecionamos todos por padrão
        setSelectedIds(allOptions.map(o => o.id));
      }
      setLoading(false);
    };
    fetchSelected();
  }, [product.id, allOptions]);

  const handleSave = async () => {
    setLoading(true);
    // Remove todos e insere os selecionados
    await supabase.from("store_lunch_product_options").delete().eq("product_id", product.id);
    
    if (selectedIds.length > 0) {
      const { error } = await supabase.from("store_lunch_product_options").insert(
        selectedIds.map(id => ({ product_id: product.id, option_id: id }))
      );
      if (error) {
        toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }
    }
    
    toast({ title: "Configurações salvas!" });
    onClose();
  };

  const toggleAll = (cat?: string) => {
    const filtered = cat ? allOptions.filter(o => o.category === cat) : allOptions;
    const filteredIds = filtered.map(o => o.id);
    const allSelected = filteredIds.every(id => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !filteredIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const renderCategory = (cat: string, title: string) => {
    const catOptions = allOptions.filter(o => o.category === cat);
    if (catOptions.length === 0) return null;

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b pb-1">
          <h4 className="text-xs font-bold uppercase text-slate-400">{title}</h4>
          <Button variant="ghost" size="sm" onClick={() => toggleAll(cat)} className="h-6 text-[10px] text-emerald-600 hover:text-emerald-700 font-bold">
            Alternar Todos
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {catOptions.map(opt => (
            <label key={opt.id} className="flex items-center gap-2 p-2 rounded-lg border bg-white hover:bg-slate-50 cursor-pointer transition-colors">
              <Checkbox 
                checked={selectedIds.includes(opt.id)} 
                onCheckedChange={() => {
                  setSelectedIds(prev => 
                    prev.includes(opt.id) ? prev.filter(id => id !== opt.id) : [...prev, opt.id]
                  );
                }}
              />
              <span className="text-sm text-slate-600 truncate">{opt.name}</span>
            </label>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <ListFilter className="h-5 w-5 text-emerald-600" />
            Opções Visíveis: {product.name}
          </DialogTitle>
          <p className="text-sm text-slate-500">Marque o que deve aparecer quando o cliente escolher este tamanho.</p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-6">
          {loading ? (
            <div className="py-12 text-center text-slate-400">Carregando...</div>
          ) : (
            <>
              {renderCategory("carne", "Carnes")}
              {renderCategory("acompanhamento", "Acompanhamentos")}
              {renderCategory("salada", "Saladas")}
            </>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700">
            Salvar Visibilidade
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
