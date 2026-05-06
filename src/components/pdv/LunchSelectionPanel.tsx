 import React, { useState, useEffect } from "react";
 import { Button } from "@/components/ui/button";
 import { Check, X, Utensils } from "lucide-react";
 import { supabase } from "@/integrations/supabase/client";
 
 interface LunchOption {
   id: string;
   name: string;
   category: "acompanhamento" | "carne" | "salada";
 }
 
 interface LunchSelectionPanelProps {
   storeId: string;
   product: { id: string; name: string; price: number; emoji?: string; is_lunch?: boolean };
   onClose: () => void;
   onConfirm: (product: any) => void;
 }
 
 export function LunchSelectionPanel({ storeId, product, onClose, onConfirm }: LunchSelectionPanelProps) {
   const [options, setOptions] = useState<LunchOption[]>([]);
   const [limits, setLimits] = useState<Record<string, number>>({
     carne: 1,
     acompanhamento: 3,
     salada: 2
   });
   const [selections, setSelections] = useState<{
     acompanhamento: string[];
     carne: string[];
     salada: string[];
   }>({ acompanhamento: [], carne: [], salada: [] });
   const [loading, setLoading] = useState(true);
 
   useEffect(() => {
     const fetchOptions = async () => {
       const [optRes, setRes] = await Promise.all([
         supabase
           .from("store_lunch_options")
           .select("*")
           .eq("store_id", storeId)
           .eq("is_active", true)
           .order("sort_order"),
         supabase
           .from("store_lunch_settings")
           .select("category, max_items")
           .eq("store_id", storeId)
       ]);
 
       if (optRes.data) setOptions(optRes.data as LunchOption[]);
       if (setRes.data) {
         const newLimits = { ...limits };
         setRes.data.forEach((s: any) => {
           newLimits[s.category] = s.max_items;
         });
         setLimits(newLimits);
       }
       setLoading(false);
     };
     fetchOptions();
   }, [storeId]);
 
   const toggleOption = (cat: keyof typeof selections, name: string) => {
     setSelections(prev => {
       const current = prev[cat];
       const limit = limits[cat];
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
     const observation = [
       selections.carne.length ? `Carne: ${selections.carne.join(", ")}` : "",
       selections.acompanhamento.length ? `Acomp: ${selections.acompanhamento.join(", ")}` : "",
       selections.salada.length ? `Salada: ${selections.salada.join(", ")}` : ""
     ].filter(Boolean).join(" | ");
 
     const cartProduct = {
       ...product,
       name: `${product.name}${observation ? ` (${observation})` : ""}`,
       price: product.price,
       emoji: product.emoji || "🍱"
     };
 
     onConfirm(cartProduct);
     onClose();
   };
 
   const renderSection = (cat: keyof typeof selections, title: string, limit: number) => {
     const catOptions = options.filter(o => o.category === cat);
     if (catOptions.length === 0) return null;
 
     return (
       <div className="space-y-2">
         <div className="flex justify-between items-center px-1">
           <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</h4>
           <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">
             {selections[cat].length}/{limit}
           </span>
         </div>
         <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
           {catOptions.map(opt => {
             const isSelected = selections[cat].includes(opt.name);
             return (
               <button
                 key={opt.id}
                 onClick={() => toggleOption(cat, opt.name)}
                 className={`flex items-center justify-between p-2.5 rounded-lg border text-left transition-all ${
                   isSelected 
                     ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm" 
                     : "border-border bg-card hover:border-primary/30"
                 }`}
               >
                 <span className={`text-xs font-medium truncate ${isSelected ? "text-primary" : "text-foreground"}`}>
                   {opt.name}
                 </span>
                 {isSelected && <Check className="h-3 w-3 text-primary shrink-0 ml-1" />}
               </button>
             );
           })}
         </div>
       </div>
     );
   };
 
   return (
     <div className="rounded-xl border-2 border-primary bg-primary/5 p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
       <div className="flex items-center justify-between">
         <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
           <Utensils className="h-4 w-4 text-primary" />
           Montando {product.name}
         </h3>
         <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
           <X className="h-4 w-4" />
         </Button>
       </div>
 
       <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
         {loading ? (
           <div className="py-8 text-center text-xs text-muted-foreground">Carregando opções...</div>
         ) : (
           <>
             {renderSection("carne", "Proteína", limits.carne)}
             {renderSection("acompanhamento", "Acompanhamentos", limits.acompanhamento)}
             {renderSection("salada", "Saladas", limits.salada)}
           </>
         )}
       </div>
 
       <div className="flex gap-2 pt-2">
         <Button variant="outline" size="sm" className="flex-1" onClick={onClose}>
           Cancelar
         </Button>
         <Button 
           size="sm" 
           className="flex-1" 
           onClick={handleConfirm}
           disabled={loading}
         >
           Confirmar • R$ {product.price.toFixed(2)}
         </Button>
       </div>
     </div>
   );
 }