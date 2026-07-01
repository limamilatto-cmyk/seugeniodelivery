import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, GripVertical, Utensils, Check, Pencil, Copy, ListFilter, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Settings2 } from "lucide-react";
import { LunchProductOptionsDialog } from "./LunchProductOptionsDialog";

interface LunchOption {
  id: string;
  name: string;
  category: string;
  is_active: boolean;
}

interface LunchProduct {
  id: string;
  name: string;
  price: number;
  is_active: boolean;
  image_url?: string | null;
}

interface LunchSetting {
  category: string;
  max_items: number;
}

interface LunchManagerTabProps {
  storeId: string;
}

export function LunchManagerTab({ storeId }: LunchManagerTabProps) {
  const { toast } = useToast();
  const [options, setOptions] = useState<LunchOption[]>([]);
  const [products, setProducts] = useState<LunchProduct[]>([]);
  const [settings, setSettings] = useState<LunchSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<string>("acompanhamento");
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [configProduct, setConfigProduct] = useState<LunchProduct | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingProductName, setEditingProductName] = useState("");
  const [editingProductPrice, setEditingProductPrice] = useState("");
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [hiddenDefaults, setHiddenDefaults] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const newItemInputRef = React.useRef<HTMLInputElement>(null);

  const defaultCategories = ["acompanhamento", "carne", "salada"];

  const slugifyCategory = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

  const canonicalCategory = (value: string) => {
    const slug = slugifyCategory(value);
    const collapsed = slug.replace(/_/g, "");

    if (["acompanhamento", "acompanhamentos"].includes(collapsed)) return "acompanhamento";
    if (["carne", "carnes", "proteina", "proteinas"].includes(collapsed)) return "carne";
    if (["salada", "saladas", "legume", "legumes", "vegetal", "vegetais"].includes(collapsed)) return "salada";

    return slug;
  };

  const normalizeLunchOption = (option: LunchOption): LunchOption => ({
    ...option,
    category: canonicalCategory(option.category),
  });

  const normalizeLunchSetting = (setting: LunchSetting): LunchSetting => ({
    ...setting,
    category: canonicalCategory(setting.category),
  });

  const lsKey = `lunch_cats_${storeId}`;
  useEffect(() => {
    try {
      const raw = localStorage.getItem(lsKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const savedCustom = (Array.isArray(parsed.custom) ? parsed.custom : []).filter(
          (category: unknown): category is string => typeof category === "string"
        );
        const savedHidden = (Array.isArray(parsed.hidden) ? parsed.hidden : []).filter(
          (category: unknown): category is string => typeof category === "string"
        );
        const normalizedCustom: string[] = Array.from(new Set(savedCustom.map(canonicalCategory)));
        const normalizedHidden: string[] = Array.from(new Set(savedHidden.map(canonicalCategory)));

        setCustomCategories(normalizedCustom.filter(category => !defaultCategories.includes(category)));
        setHiddenDefaults(
          normalizedHidden.filter(category => defaultCategories.includes(category) && !normalizedCustom.includes(category))
        );
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);
  useEffect(() => {
    try {
      localStorage.setItem(lsKey, JSON.stringify({ custom: customCategories, hidden: hiddenDefaults }));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customCategories, hiddenDefaults, storeId]);

  const saveProductEdit = async (prod: LunchProduct) => {
    const newName = editingProductName.trim();
    const newPrice = parseFloat(editingProductPrice.replace(",", "."));
    if (!newName || isNaN(newPrice)) {
      setEditingProductId(null);
      return;
    }
    const { error } = await supabase
      .from("store_lunch_products")
      .update({ name: newName, price: newPrice })
      .eq("id", prod.id);
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      setProducts(prev => prev.map(p => p.id === prod.id ? { ...p, name: newName, price: newPrice } : p));
      toast({ title: "Prato atualizado!" });
    }
    setEditingProductId(null);
  };

  const fetchOptions = async () => {
    setLoading(true);
    const [optRes, prodRes, setRes] = await Promise.all([
      supabase
      .from("store_lunch_options")
      .select("*")
      .eq("store_id", storeId)
      .order("category")
      .order("sort_order"),
      supabase
      .from("store_lunch_products")
      .select("*")
      .eq("store_id", storeId)
      .order("sort_order"),
      supabase
      .from("store_lunch_settings")
      .select("*")
      .eq("store_id", storeId)
    ]);
    
    if (optRes.error) {
      toast({ title: "Erro ao carregar", description: optRes.error.message, variant: "destructive" });
    } else {
      setOptions((optRes.data as LunchOption[]).map(normalizeLunchOption));
    }

    if (prodRes.error) {
      toast({ title: "Erro ao carregar pratos", description: prodRes.error.message, variant: "destructive" });
    } else {
      setProducts(prodRes.data as LunchProduct[]);
    }

    if (!setRes.error) {
      setSettings((setRes.data as LunchSetting[]).map(normalizeLunchSetting));
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchOptions();
  }, [storeId]);

  const handleAddProduct = async () => {
    if (!newProductName.trim() || !newProductPrice) return;
    const { data, error } = await supabase
      .from("store_lunch_products")
      .insert({
        store_id: storeId,
        name: newProductName.trim(),
        price: parseFloat(newProductPrice.replace(",", ".")),
        sort_order: products.length,
        is_active: true
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Erro ao adicionar prato", description: error.message, variant: "destructive" });
    } else {
      setNewProductName("");
      setNewProductPrice("");
      setProducts(prev => [...prev, data as LunchProduct]);
      toast({ title: "Prato adicionado!" });
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const { error } = await supabase.from("store_lunch_products").delete().eq("id", id);
    if (!error) {
      setProducts(prev => prev.filter(p => p.id !== id));
      toast({ title: "Prato excluído!" });
    }
  };

  const handleToggleProductActive = async (product: LunchProduct) => {
    const { error } = await supabase
      .from("store_lunch_products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);
    
    if (!error) {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, is_active: !p.is_active } : p));
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, productId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(productId);
    const ext = file.name.split(".").pop();
    const filePath = `${storeId}/lunch/${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage.from("product-images").upload(filePath, file);
    if (error) {
      toast({ title: "Erro no upload", description: error.message, variant: "destructive" });
      setUploading(null);
      return;
    }

    const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(filePath);
    const publicUrl = urlData.publicUrl;

    const { error: updateError } = await supabase
      .from("store_lunch_products")
      .update({ image_url: publicUrl })
      .eq("id", productId);

    if (updateError) {
      toast({ title: "Erro ao salvar", description: updateError.message, variant: "destructive" });
    } else {
      setProducts(prev => prev.map(p => p.id === productId ? { ...p, image_url: publicUrl } : p));
      toast({ title: "Foto atualizada!" });
    }
    setUploading(null);
  };

  const removeImage = async (productId: string) => {
    const { error } = await supabase
      .from("store_lunch_products")
      .update({ image_url: null })
      .eq("id", productId);

    if (!error) {
      setProducts(prev => prev.map(p => p.id === productId ? { ...p, image_url: null } : p));
      toast({ title: "Foto removida!" });
    }
  };

  const handleDuplicateProduct = async (product: LunchProduct) => {
    const { data, error } = await supabase
      .from("store_lunch_products")
      .insert({
        store_id: storeId,
        name: `${product.name} (Cópia)`,
        price: product.price,
        sort_order: products.length,
        is_active: product.is_active
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Erro ao duplicar", description: error.message, variant: "destructive" });
    } else {
      setProducts(prev => [...prev, data as LunchProduct]);
      toast({ title: "Prato duplicado!" });
    }
  };

  const handleAddOption = async () => {
    if (!newName.trim()) return;
    const targetCategory = canonicalCategory(newCategory);
    const { data, error } = await supabase
      .from("store_lunch_options")
      .insert({
        store_id: storeId,
        name: newName.trim(),
        category: targetCategory,
        sort_order: options.filter(o => o.category === targetCategory).length
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Erro ao adicionar", description: error.message, variant: "destructive" });
    } else {
      const insertedOption = normalizeLunchOption(data as LunchOption);

      if (products.length > 0) {
        await supabase.from("store_lunch_product_options").insert(
          products.map(product => ({ product_id: product.id, option_id: insertedOption.id }))
        );
      }

      setNewName("");
      setNewCategory(targetCategory);
      setOptions(prev => [...prev, insertedOption]);
      toast({ title: `Adicionado em ${formatCategoryTitle(targetCategory)}!` });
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

  const dataCategories = Array.from(new Set([
    ...customCategories.map(canonicalCategory),
    ...settings.map(s => canonicalCategory(s.category)),
    ...options.map(o => canonicalCategory(o.category)),
  ])).filter(Boolean);

  const categories = Array.from(new Set([
    ...defaultCategories.filter(c => !hiddenDefaults.includes(c) || dataCategories.includes(c)),
    ...dataCategories,
  ])).filter(Boolean);
  const formatCategoryTitle = (cat: string) => {
    if (cat === "acompanhamento") return "Acompanhamentos";
    if (cat === "carne") return "Proteínas";
    if (cat === "salada") return "Legumes";
    return cat.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  };

  const handleAddCategory = async (rawName?: string) => {
    const name = (rawName ?? newCategoryName).trim();
    if (!name) {
      setShowNewCategoryInput(true);
      return;
    }
    const slug = canonicalCategory(name);
    if (!slug) return;
    if (categories.includes(slug)) {
      setNewCategory(slug);
      setNewCategoryName("");
      setShowNewCategoryInput(false);
      toast({ title: `${formatCategoryTitle(slug)} já existe`, description: "Ela foi selecionada para receber o próximo item." });
      setTimeout(() => newItemInputRef.current?.focus(), 50);
      return;
    }
    // Detecta categoria semelhante (singular/plural) e migra itens automaticamente
    const norm = (s: string) => canonicalCategory(s).replace(/s$/, "");
    const similar = categories.find(c => c !== slug && norm(c) === norm(slug));
    if (similar) {
      const existingItems = options.filter(o => o.category === similar);
      if (existingItems.length > 0) {
        // Migra no banco
        await supabase
          .from("store_lunch_options")
          .update({ category: slug })
          .eq("store_id", storeId)
          .eq("category", similar);
        // Atualiza UI
        setOptions(prev => prev.map(o => o.category === similar ? { ...o, category: slug } : o));
      }
      // Move a configuração de limite também
      const existingSetting = settings.find(s => s.category === similar);
      if (existingSetting) {
        await supabase
          .from("store_lunch_settings")
          .upsert({ store_id: storeId, category: slug, max_items: existingSetting.max_items }, { onConflict: "store_id,category" });
        await supabase
          .from("store_lunch_settings")
          .delete()
          .eq("store_id", storeId)
          .eq("category", similar);
        setSettings(prev => prev
          .filter(s => s.category !== similar)
          .concat([{ category: slug, max_items: existingSetting.max_items }]));
      }
      // Esconde a antiga
      if (defaultCategories.includes(similar)) {
        setHiddenDefaults(prev => prev.includes(similar) ? prev : [...prev, similar]);
      } else {
        setCustomCategories(prev => prev.filter(c => c !== similar));
      }
      toast({ title: `Itens migrados de "${formatCategoryTitle(similar)}" para "${formatCategoryTitle(slug)}"` });
    }
    setCustomCategories(prev => defaultCategories.includes(slug) || prev.includes(slug) ? prev : [...prev, slug]);
    setSettings(prev => prev.some(s => s.category === slug) ? prev : [...prev, { category: slug, max_items: 1 }]);
    setNewCategory(slug);
    setNewCategoryName("");
    setShowNewCategoryInput(false);
    toast({ title: `Categoria "${formatCategoryTitle(slug)}" criada!`, description: "Já está selecionada — digite o item e clique em Adicionar." });
    setTimeout(() => newItemInputRef.current?.focus(), 50);
  };

  const handleRenameCategory = async (oldCat: string) => {
    const name = window.prompt("Novo nome da categoria:", formatCategoryTitle(oldCat));
    if (!name) return;
    const slug = canonicalCategory(name);
    if (!slug || slug === oldCat) return;
    if (categories.includes(slug)) {
      toast({ title: "Já existe uma categoria com esse nome", variant: "destructive" });
      return;
    }
    // Atualização otimista na UI
    setCustomCategories(prev => {
      const next = prev.filter(c => c !== oldCat);
      if (!next.includes(slug)) next.push(slug);
      return next;
    });
    // Se renomeou uma categoria padrão, esconde a antiga
    if (defaultCategories.includes(oldCat)) {
      setHiddenDefaults(prev => prev.includes(oldCat) ? prev : [...prev, oldCat]);
    }
    if (newCategory === oldCat) setNewCategory(slug);
    setOptions(prev => prev.map(o => o.category === oldCat ? { ...o, category: slug } : o));
    setSettings(prev => prev.map(s => s.category === oldCat ? { ...s, category: slug } : s));
    toast({ title: "Categoria renomeada!" });

    // Persistência em background — não bloqueia a UI se houver erro de permissão
    const hasRows = options.some(o => o.category === oldCat);
    if (hasRows) {
      supabase
        .from("store_lunch_options")
        .update({ category: slug })
        .eq("store_id", storeId)
        .eq("category", oldCat)
        .then(({ error }) => {
          if (error) console.warn("[lunch] rename options falhou:", error.message);
        });
    }
    const existingSetting = settings.find(s => s.category === oldCat);
    supabase
      .from("store_lunch_settings")
      .upsert({ store_id: storeId, category: slug, max_items: existingSetting?.max_items ?? 1 }, { onConflict: "store_id,category" })
      .then(({ error }) => {
        if (error) console.warn("[lunch] rename settings falhou:", error.message);
      });
    if (existingSetting) {
      supabase
        .from("store_lunch_settings")
        .delete()
        .eq("store_id", storeId)
        .eq("category", oldCat)
        .then(({ error }) => {
          if (error) console.warn("[lunch] delete old settings falhou:", error.message);
        });
    }
  };

  const handleDeleteCategory = async (cat: string) => {
    if (!window.confirm(`Excluir categoria "${formatCategoryTitle(cat)}" e todos os itens dela?`)) return;
    await supabase.from("store_lunch_options").delete().eq("store_id", storeId).eq("category", cat);
    await supabase.from("store_lunch_settings").delete().eq("store_id", storeId).eq("category", cat);
    setOptions(prev => prev.filter(o => o.category !== cat));
    setSettings(prev => prev.filter(s => s.category !== cat));
    setCustomCategories(prev => prev.filter(c => c !== cat));
    if (defaultCategories.includes(cat)) {
      setHiddenDefaults(prev => prev.includes(cat) ? prev : [...prev, cat]);
    }
    if (newCategory === cat) setNewCategory("acompanhamento");
    toast({ title: "Categoria excluída!" });
  };

  const handleDeleteAllCategories = async () => {
    if (!window.confirm("Excluir TODAS as categorias e seus itens? Esta ação não pode ser desfeita.")) return;
    await supabase.from("store_lunch_options").delete().eq("store_id", storeId);
    await supabase.from("store_lunch_settings").delete().eq("store_id", storeId);
    setOptions([]);
    setSettings([]);
    setCustomCategories([]);
    setHiddenDefaults([...defaultCategories]);
    setNewCategory("acompanhamento");
    toast({ title: "Todas as categorias foram excluídas!" });
  };

  const renderCategory = (cat: string, title: string) => {
    const catOptions = options.filter(o => canonicalCategory(o.category) === cat);
    const limit = settings.find(s => s.category === cat)?.max_items || (cat === 'carne' ? 1 : cat === 'acompanhamento' ? 3 : 2);

    return (
      <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-widest text-slate-400 flex items-center gap-2">
              {title}
              <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full text-[10px]">
                {catOptions.length}
              </span>
            </h3>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => handleRenameCategory(cat)} className="h-7 w-7 p-0 text-slate-400 hover:text-emerald-600" title="Renomear categoria">
                <Pencil className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleDeleteCategory(cat)} className="h-7 w-7 p-0 text-slate-400 hover:text-red-500" title="Excluir categoria">
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between bg-emerald-50/50 p-2 rounded-lg border border-emerald-100/50">
            <div className="flex items-center gap-2">
              <Settings2 className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-[11px] text-emerald-700 font-bold uppercase">Qtd. Máxima</span>
            </div>
            <Input 
              type="number" 
              className="h-7 w-14 text-xs px-2 text-center bg-white border-emerald-200 focus-visible:ring-emerald-500 font-bold" 
              value={limit}
              min={1}
              max={20}
              onChange={(e) => handleUpdateLimit(cat, parseInt(e.target.value) || 1)}
            />
          </div>
        </div>
        <div className="grid gap-2 max-h-[420px] overflow-y-auto pr-1 scroll-smooth">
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
      {/* Products Section (Sizes/Prices) */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Utensils className="h-5 w-5 text-emerald-600" />
          Tamanhos e Preços do Almoço
        </h2>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-end gap-3">
          <div className="flex-1 w-full space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase">Novo Prato (Ex: Marmitex P, Comercial...)</label>
            <div className="flex gap-2">
              <Input 
                value={newProductName}
                onChange={(e) => setNewProductName(e.target.value)}
                placeholder="Nome do tamanho/prato"
                className="flex-1 h-10 bg-white"
              />
              <Input 
                value={newProductPrice}
                onChange={(e) => setNewProductPrice(e.target.value)}
                placeholder="R$ 0,00"
                className="w-32 h-10 bg-white"
              />
            </div>
          </div>
          <Button onClick={handleAddProduct} disabled={!newProductName.trim() || !newProductPrice} className="bg-slate-800 hover:bg-slate-900 h-10">
            <Plus className="h-4 w-4 mr-1" /> Adicionar Prato
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {products.map(prod => (
            <div key={prod.id} className={`flex flex-col p-4 rounded-xl border bg-white shadow-sm transition-all ${!prod.is_active && 'opacity-60 bg-slate-50'}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 group">
                    {prod.image_url ? (
                      <>
                        <img src={prod.image_url} alt={prod.name} className="h-full w-full object-cover" />
                        <button 
                          onClick={() => removeImage(prod.id)}
                          className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4 text-white" />
                        </button>
                      </>
                    ) : (
                      <label className="h-full w-full flex items-center justify-center cursor-pointer hover:bg-slate-200 transition-colors">
                        {uploading === prod.id ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        ) : (
                          <Upload className="h-5 w-5 text-slate-400" />
                        )}
                        <input 
                          type="file" 
                          className="hidden" 
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, prod.id)} 
                        />
                      </label>
                    )}
                  </div>
                  <div className="flex flex-col">
                    {editingProductId === prod.id ? (
                      <div className="flex flex-col gap-1">
                        <Input
                          autoFocus
                          value={editingProductName}
                          onChange={(e) => setEditingProductName(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && saveProductEdit(prod)}
                          className="h-7 py-0 text-sm"
                          placeholder="Nome"
                        />
                        <Input
                          value={editingProductPrice}
                          onChange={(e) => setEditingProductPrice(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && saveProductEdit(prod)}
                          className="h-7 py-0 text-sm w-24"
                          placeholder="R$ 0,00"
                        />
                        <div className="flex gap-1 mt-1">
                          <Button size="sm" onClick={() => saveProductEdit(prod)} className="h-6 px-2 text-[10px] bg-emerald-600 hover:bg-emerald-700">Salvar</Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingProductId(null)} className="h-6 px-2 text-[10px]">Cancelar</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <span className="font-bold text-slate-700">{prod.name}</span>
                        <span className="text-sm font-bold text-emerald-600">R$ {Number(prod.price).toFixed(2)}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => { setEditingProductId(prod.id); setEditingProductName(prod.name); setEditingProductPrice(String(prod.price)); }} className="h-8 w-8 p-0 text-slate-400 hover:text-emerald-600" title="Editar">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfigProduct(prod)} className="h-8 w-8 p-0 text-slate-400 hover:text-emerald-600" title="Configurar Itens Visíveis">
                    <ListFilter className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDuplicateProduct(prod)} className="h-8 w-8 p-0 text-slate-400 hover:text-emerald-600" title="Duplicar">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Switch checked={prod.is_active} onCheckedChange={() => handleToggleProductActive(prod)} className="scale-75" />
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteProduct(prod.id)} className="h-8 w-8 p-0 text-slate-400 hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
          {products.length === 0 && (
            <div className="col-span-full py-8 text-center border-2 border-dashed border-slate-200 rounded-xl text-slate-400 text-sm italic">
              Nenhum prato/tamanho cadastrado ainda.
            </div>
          )}
        </div>
      </div>

      {configProduct && (
        <LunchProductOptionsDialog 
          product={configProduct} 
          allOptions={options} 
          onClose={() => setConfigProduct(null)} 
        />
      )}

      <div className="h-px bg-slate-200 my-8" />

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Settings2 className="h-5 w-5 text-emerald-600" />
          Opções de Acompanhamento (Cardápio Compartilhado)
        </h2>
        {categories.length > 0 && (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleDeleteAllCategories}
              className="h-9 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4 mr-1.5" /> Excluir todas as categorias
            </Button>
          </div>
        )}
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex flex-col sm:flex-row items-end gap-3">
          <div className="flex-1 w-full space-y-1.5">
            <label className="text-xs font-bold text-emerald-700 uppercase">
              Novo item em: <span className="text-emerald-900 bg-emerald-200/60 px-2 py-0.5 rounded">{formatCategoryTitle(newCategory)}</span>
            </label>
            <div className="flex gap-2">
              <select 
                value={newCategory} 
                onChange={(e) => setNewCategory(e.target.value)}
                className="h-10 px-3 rounded-md border-2 border-emerald-400 bg-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {categories.map(c => (
                  <option key={c} value={c}>{formatCategoryTitle(c)}</option>
                ))}
              </select>
              <Button type="button" variant="outline" onClick={() => setShowNewCategoryInput(v => !v)} className="h-10 border-emerald-300 text-emerald-700 hover:bg-emerald-50" title="Nova categoria">
                <Plus className="h-4 w-4" />
              </Button>
              <Input 
                ref={newItemInputRef}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex: Arroz Branco, Feijão, Bife Acebolado..."
                className="flex-1 h-10 border-emerald-200"
                onKeyDown={(e) => e.key === "Enter" && handleAddOption()}
              />
            </div>
            {showNewCategoryInput && (
              <div className="flex gap-2 mt-2">
                <Input
                  autoFocus
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nome da nova categoria (ex: Bebida, Sobremesa)"
                  className="flex-1 h-10 border-emerald-200"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddCategory();
                    if (e.key === "Escape") { setShowNewCategoryInput(false); setNewCategoryName(""); }
                  }}
                />
                <Button type="button" onClick={() => handleAddCategory()} className="h-10 bg-emerald-600 hover:bg-emerald-700">
                  Criar
                </Button>
                <Button type="button" variant="outline" onClick={() => { setShowNewCategoryInput(false); setNewCategoryName(""); }} className="h-10">
                  Cancelar
                </Button>
              </div>
            )}
          </div>
          <Button onClick={handleAddOption} disabled={!newName.trim()} className="bg-emerald-600 hover:bg-emerald-700 h-10">
            <Plus className="h-4 w-4 mr-1" /> Adicionar
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map(cat => (
            <React.Fragment key={cat}>
              {renderCategory(cat, formatCategoryTitle(cat))}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
