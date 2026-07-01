import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface LunchOption {
  id: string;
  name: string;
  category: string;
}

interface StoreLunchModalProps {
  storeId: string;
  product: { id: string; name: string; price: number; emoji?: string; is_lunch_product?: boolean; image_url?: string | null };
  onClose: () => void;
  onAddToCart: (product: any, addons: any[], qty: number) => void;
}

export function StoreLunchModal({ storeId, product, onClose, onAddToCart }: StoreLunchModalProps) {
  const [options, setOptions] = useState<LunchOption[]>([]);
  const [limits, setLimits] = useState<Record<string, number>>({
    carne: 1,
    acompanhamento: 3,
    salada: 2,
  });
  const [categoryLabels, setCategoryLabels] = useState<Record<string, string>>({});
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [visibleOptionIds, setVisibleOptionIds] = useState<string[] | null>(null);

  const normalizeCategory = (value: string) => {
    const slug = value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const collapsed = slug.replace(/_/g, "");

    if (["acompanhamento", "acompanhamentos"].includes(collapsed)) return "acompanhamento";
    if (["carne", "carnes"].includes(collapsed)) return "carne";
    if (["salada", "saladas"].includes(collapsed)) return "salada";

    return slug;
  };

  const prettyLabel = (raw: string) => {
    const key = normalizeCategory(raw);
    const defaults: Record<string, string> = {
      carne: "Proteínas",
      acompanhamento: "Acompanhamentos",
      salada: "Legumes",
    };
    if (defaults[key]) return defaults[key];
    const spaced = raw.replace(/_/g, " ").trim();
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
  };

  useEffect(() => {
    const fetchOptions = async () => {
      const [optRes, setRes, visibilityRes] = await Promise.all([
        supabase
        .from("store_lunch_options")
        .select("*")
        .eq("store_id", storeId)
        .order("sort_order"),
        supabase
        .from("store_lunch_settings")
        .select("category, max_items")
        .eq("store_id", storeId),
        product.is_lunch_product ? supabase
          .from("store_lunch_product_options")
          .select("option_id")
          .eq("product_id", product.id) : Promise.resolve({ data: null })
      ]);

      const labels: Record<string, string> = {};
      if (optRes.data) {
        const LABEL_PREFIX = "__LABEL__::";
        const raw = optRes.data as (LunchOption & { is_active?: boolean })[];
        // Extrai rótulos customizados
        raw
          .filter(r => r.name?.startsWith(LABEL_PREFIX))
          .forEach(r => {
            labels[normalizeCategory(r.category)] = r.name.slice(LABEL_PREFIX.length);
          });
        const realRows = raw.filter(r => r.is_active && !r.name?.startsWith(LABEL_PREFIX));
        setOptions(realRows.map(option => {
          const key = normalizeCategory(option.category);
          if (!labels[key]) labels[key] = prettyLabel(option.category);
          return { ...option, category: key };
        }));
      }
      
      if (setRes.data) {
        const newLimits = { ...limits };
        setRes.data.forEach((s: any) => {
          const key = normalizeCategory(s.category);
          newLimits[key] = s.max_items;
          if (!labels[key]) labels[key] = prettyLabel(s.category);
        });
        setLimits(newLimits);
      }
      setCategoryLabels(labels);
      
      if (visibilityRes.data && visibilityRes.data.length > 0) {
        setVisibleOptionIds(visibilityRes.data.map((d: any) => d.option_id));
      } else {
        setVisibleOptionIds(null);
      }

      setLoading(false);
    };
    fetchOptions();

    const channel = supabase
      .channel(`lunch-labels-${storeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_lunch_options", filter: `store_id=eq.${storeId}` },
        () => fetchOptions()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_lunch_settings", filter: `store_id=eq.${storeId}` },
        () => fetchOptions()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [storeId, product.id]);

  const toggleOption = (cat: string, name: string) => {
    setSelections(prev => {
      const current = prev[cat] || [];
      const limit = limits[cat] ?? 1;
      
      if (current.includes(name)) {
        return { ...prev, [cat]: current.filter(n => n !== name) };
      }
      if (current.length < limit) {
        return { ...prev, [cat]: [...current, name] };
      }
      return prev;
    });
  };

  const handleConfirm = () => {
    const observation = Object.entries(selections)
      .filter(([, items]) => items.length > 0)
      .map(([cat, items]) => `${categoryLabels[cat] || cat}: ${items.join(", ")}`)
      .join(" | ");

    const cartProduct = {
      ...product,
      description: observation
    };

    onAddToCart(cartProduct, [], 1);
    onClose();
  };

  const renderSection = (cat: string, title: string, limit: number) => {
    const catOptions = options.filter(o => {
      const isInCategory = o.category === cat;
      const isVisible = visibleOptionIds === null || visibleOptionIds.includes(o.id);
      return isInCategory && isVisible;
    });

    if (catOptions.length === 0) return null;

    return (
      <div key={cat} className="space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-slate-800">{title}</h3>
          <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
            Escolha até {limit}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {catOptions.map(opt => {
            const isSelected = (selections[cat] || []).includes(opt.name);
            return (
              <button
                key={opt.id}
                onClick={() => toggleOption(cat, opt.name)}
                className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                  isSelected 
                    ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500" 
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <span className={`text-sm font-medium ${isSelected ? "text-emerald-700" : "text-slate-600"}`}>
                  {opt.name}
                </span>
                {isSelected && <Check className="h-4 w-4 text-emerald-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const isButtonDisabled = Object.values(selections).every(items => items.length === 0);

  const allCategories = Array.from(
    new Set([
      ...Object.keys(limits),
      ...options.map(o => o.category),
    ])
  );
  // Preferred order: carne, acompanhamento, salada, then extras alphabetically
  const order = ["carne", "acompanhamento", "salada"];
  const sortedCategories = allCategories.sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return (categoryLabels[a] || a).localeCompare(categoryLabels[b] || b);
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden gap-0 rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col">
        <div className="relative">
          {product.image_url ? (
            <div className="h-48 w-full relative overflow-hidden">
              <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6">
                <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                  🍱 Montar seu {product.name}
                </DialogTitle>
                <p className="text-sm text-slate-200">Selecione seus itens favoritos abaixo.</p>
              </div>
            </div>
          ) : (
            <DialogHeader className="p-6 pb-2">
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                🍱 Montar seu {product.name}
              </DialogTitle>
              <p className="text-sm text-slate-500">Selecione seus itens favoritos abaixo.</p>
            </DialogHeader>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-6">
          {loading ? (
            <div className="py-12 text-center text-slate-400">Carregando cardápio...</div>
          ) : (
            <>
              {sortedCategories.map(cat =>
                renderSection(cat, categoryLabels[cat] || prettyLabel(cat), limits[cat] ?? 1)
              )}
            </>
          )}
        </div>

        <div className="p-6 bg-slate-50 border-t flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-slate-500">Total do item</span>
            <span className="text-lg font-bold text-emerald-600">R$ {product.price.toFixed(2)}</span>
          </div>
          <Button 
            onClick={handleConfirm} 
            disabled={isButtonDisabled}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 h-12 rounded-xl font-bold text-base shadow-lg shadow-emerald-200"
          >
            Adicionar ao Carrinho
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
