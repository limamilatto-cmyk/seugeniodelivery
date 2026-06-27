import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Plus, Search, Pizza, ShoppingBag, Star, Pencil, Trash2, FileUp, Eye, GripVertical, Tag, LayoutGrid, Layout, Utensils, ChevronDown, ChevronRight, Copy } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductImportDialog } from "@/components/admin/ProductImportDialog";
import { cn } from "@/lib/utils";
import { ProductEmoji } from "@/lib/productPlaceholder";

import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import ProductFormDialog from "@/components/admin/ProductFormDialog";
import type { Category } from "@/components/admin/InlineCategories";
import { PizzaSizesTab } from "@/components/admin/PizzaSizesTab";
import { LunchManagerTab } from "@/components/admin/LunchManagerTab";
import { ProductAddonsInline } from "@/components/admin/ProductAddonsInline";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
   is_active: boolean;
   category_id: string | null;
   category_name?: string;
   promotional_tag?: string | null;
   is_featured?: boolean;
   print_role?: string | null;
 }

export default function ProdutosPage() {
  const { store } = useOutletContext<{store: CurrentStore;}>();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pizzaCatIds, setPizzaCatIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    setExpandedProducts(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const persistOrder = async (ordered: Product[]) => {
    await Promise.all(
      ordered.map((p, idx) =>
        supabase.from("store_products").update({ sort_order: idx }).eq("id", p.id)
      )
    );
  };

  const handleDragEnd = (event: DragEndEvent, scope: Product[]) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = scope.findIndex((p) => p.id === active.id);
    const newIdx = scope.findIndex((p) => p.id === over.id);
    if (oldIdx === -1 || newIdx === -1) return;
    const reordered = arrayMove(scope, oldIdx, newIdx);
    // Update global products list, preserving items outside scope
    setProducts((prev) => {
      const scopeIds = new Set(scope.map((p) => p.id));
      const reorderedMap = new Map(reordered.map((p, i) => [p.id, i]));
      const others = prev.filter((p) => !scopeIds.has(p.id));
      return [...others, ...reordered].sort((a, b) => {
        const ai = reorderedMap.get(a.id);
        const bi = reorderedMap.get(b.id);
        if (ai !== undefined && bi !== undefined) return ai - bi;
        return 0;
      });
    });
    persistOrder(reordered);
  };

  const fetchData = async (showLoading = true) => {
    if (!store) return;
    if (showLoading) setLoading(true);

    const [{ data: prods }, { data: cats }] = await Promise.all([
    supabase.from("store_products").select("*").eq("store_id", store.id).order("sort_order"),
    supabase.from("store_categories").select("*").eq("store_id", store.id).order("sort_order")]
    );

    const catMap = new Map<string, string>();
    const _pizzaCatIds = new Set<string>();
    (cats || []).forEach((c: any) => {
      catMap.set(c.id, c.name);
      if (c.allow_half) _pizzaCatIds.add(c.id);
    });
    setPizzaCatIds(_pizzaCatIds);

    const mappedProducts = (prods || []).map((p: any) => ({
      ...p,
      category_name: p.category_id ? catMap.get(p.category_id) : undefined
    }));

    // Count products per category (non-pizza only for the chip count)
    const countMap = new Map<string, number>();
    mappedProducts.forEach((p: Product) => {
      if (p.category_id) {
        countMap.set(p.category_id, (countMap.get(p.category_id) || 0) + 1);
      }
    });

    setCategories(
      (cats || []).map((c: any) => ({
        ...c,
        product_count: countMap.get(c.id) || 0
      })) as Category[]
    );
    setProducts(mappedProducts);
    setLoading(false);
  };

  const refetchData = () => fetchData(false);

  useEffect(() => {
    fetchData();
  }, [store]);

  // Build groups: Promoção + each category (with non-pizza products + a "Pizzas" pseudo-group)
  const groups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = (p: Product) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q));

    const promo = products.filter((p) => matches(p) && (p.promotional_tag || p.is_featured));
    const nonPizzaCats = categories.filter((c) => !pizzaCatIds.has(c.id));
    return { promo, nonPizzaCats, matches };
  }, [products, categories, pizzaCatIds, searchQuery]);

  const hasPizza = pizzaCatIds.size > 0;

  const handleAddCategory = async () => {
    if (!newCategoryName.trim() || !store) return;
    const { error } = await supabase.from("store_categories").insert({
      store_id: store.id,
      name: newCategoryName.trim(),
      sort_order: categories.length,
      is_active: true,
    });
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setNewCategoryName("");
      refetchData();
    }
  };

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("store_products").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Produto excluído!" });
      refetchData();
    }
  };

  const handleDuplicate = async (p: Product) => {
    if (!store) return;
    // Fetch full row to copy all fields
    const { data: full, error: fetchErr } = await supabase
      .from("store_products")
      .select("*")
      .eq("id", p.id)
      .single();
    if (fetchErr || !full) {
      toast({ title: "Erro ao duplicar", description: fetchErr?.message, variant: "destructive" });
      return;
    }
    const { id, created_at, updated_at, ...rest } = full as any;
    const insertPayload = { ...rest, name: `${rest.name} (cópia)` };
    const { data: created, error } = await supabase
      .from("store_products")
      .insert(insertPayload)
      .select()
      .single();
    if (error || !created) {
      toast({ title: "Erro ao duplicar", description: error?.message, variant: "destructive" });
      return;
    }
    // Duplicate addons
    const { data: addons } = await supabase
      .from("store_product_addons")
      .select("*")
      .eq("product_id", p.id);
    const idMap: Record<string, string> = {};
    if (addons && addons.length > 0) {
      // Insert one-by-one to map old -> new ids (needed to rebuild group assignments)
      for (const a of addons as any[]) {
        const { id: oldId, created_at, updated_at, ...arest } = a;
        const { data: ins } = await supabase
          .from("store_product_addons")
          .insert({ ...arest, product_id: created.id })
          .select()
          .single();
        if (ins) idMap[oldId] = (ins as any).id;
      }
    }
    // Copy addon groups (stored in localStorage per product)
    try {
      const oldGroups: Record<string, string> = JSON.parse(
        localStorage.getItem(`addon_groups_${p.id}`) || "{}"
      );
      const oldOrder: string[] = JSON.parse(
        localStorage.getItem(`addon_group_order_${p.id}`) || '["Complementos"]'
      );
      // Remap addon->group with new IDs
      const newGroups: Record<string, string> = {};
      for (const [oldAddonId, groupName] of Object.entries(oldGroups)) {
        const newId = idMap[oldAddonId];
        if (newId) newGroups[newId] = groupName;
      }
      // Build full group list = persisted order ∪ groups referenced by addons
      const allGroups = new Set<string>(oldOrder);
      Object.values(oldGroups).forEach((g) => allGroups.add(g));
      const finalOrder = [
        ...oldOrder,
        ...Array.from(allGroups).filter((g) => !oldOrder.includes(g)),
      ];
      localStorage.setItem(`addon_groups_${created.id}`, JSON.stringify(newGroups));
      localStorage.setItem(`addon_group_order_${created.id}`, JSON.stringify(finalOrder));
    } catch {}
    toast({ title: "Produto duplicado!" });
    refetchData();
  };

  const handleToggleActive = async (p: Product) => {
    const { error } = await supabase.
    from("store_products").
    update({ is_active: !p.is_active }).
    eq("id", p.id);
    if (!error) refetchData();
  };

  const handleToggleCategoryActive = async (c: Category) => {
    await supabase.from("store_categories").update({ is_active: !c.is_active }).eq("id", c.id);
    refetchData();
  };

  const handleDeleteCategory = async (c: Category) => {
    const count = c.product_count ?? 0;
    const msg =
      count > 0
        ? `Excluir a categoria "${c.name}"? Ela possui ${count} produto(s) vinculado(s) que ficarão sem categoria.`
        : `Excluir a categoria "${c.name}"?`;
    if (!window.confirm(msg)) return;
    const { error } = await supabase.from("store_categories").delete().eq("id", c.id);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Categoria excluída!" });
      refetchData();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>);

  }

  const ProductRow = ({ p }: { p: Product }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.id });
    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
      zIndex: isDragging ? 50 : "auto",
      opacity: isDragging ? 0.8 : 1,
    } as React.CSSProperties;
    const expanded = expandedProducts.has(p.id);
    return (
      <div ref={setNodeRef} style={style} className="border-b border-slate-100 last:border-b-0 bg-white">
        <div
          className={cn(
            "flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60 transition-colors",
            !p.is_active && "opacity-60"
          )}
        >
          <button
            type="button"
            className="cursor-grab active:cursor-grabbing touch-none text-slate-300 hover:text-slate-500 shrink-0"
            aria-label="Arrastar para reordenar"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleExpand(p.id)}
            className="h-6 w-6 flex items-center justify-center rounded hover:bg-slate-100 text-slate-500 shrink-0"
            aria-label={expanded ? "Recolher complementos" : "Expandir complementos"}
          >
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
          {p.image_url ? (
            <img src={p.image_url} alt={p.name} className="h-10 w-10 rounded-md object-cover border border-slate-200 shrink-0" />
          ) : (
            <div className="h-10 w-10 rounded-md border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-base shrink-0 overflow-hidden">
              <ProductEmoji emoji={p.emoji} imgClassName="h-8 w-8 object-contain" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-800 truncate">{p.name}</span>
              {p.is_featured && <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />}
            </div>
            {p.description && (
              <p className="text-xs text-slate-500 truncate">{p.description}</p>
            )}
          </div>
          <span className="text-sm font-semibold text-slate-700 tabular-nums whitespace-nowrap">
            R$ {p.price.toFixed(2)}
          </span>
          <Switch checked={p.is_active} onCheckedChange={() => handleToggleActive(p)} className="scale-90" />
          <Button variant="ghost" size="sm" onClick={() => openEdit(p)} className="h-8 w-8 p-0 text-slate-500 hover:text-primary">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleDuplicate(p)} className="h-8 w-8 p-0 text-slate-500 hover:text-primary" title="Duplicar">
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleDelete(p.id)} className="h-8 w-8 p-0 text-slate-400 hover:text-red-500">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
        {expanded && (
          <ProductAddonsInline productId={p.id} storeId={store!.id} productName={p.name} />
        )}
      </div>
    );
  };

  const SortableProductList = ({ items }: { items: Product[] }) => (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleDragEnd(e, items)}>
      <SortableContext items={items.map((p) => p.id)} strategy={verticalListSortingStrategy}>
        <div>
          {items.map((p) => (
            <ProductRow key={p.id} p={p} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-white/5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20 shadow-inner">
            <ShoppingBag className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Editor de Produtos</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Escolha e configure seus produtos e categorias</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportDialogOpen(true)} className="bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm">
            <FileUp className="mr-2 h-4 w-4" /> Importar cardápio
          </Button>
          <Button variant="outline" className="bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm" onClick={() => store?.slug && window.open(`/${store.slug}`, "_blank")}>
            <Eye className="mr-2 h-4 w-4" /> Visualizar
          </Button>
          <Button onClick={openNew} className="shadow-lg shadow-primary/20">
            <Plus className="mr-2 h-4 w-4" /> Novo Produto
          </Button>
        </div>
      </div>

      <ProductImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        storeId={store.id}
        categories={categories}
        onImported={refetchData}
      />

      <Tabs defaultValue="pizzas" className="w-full space-y-6">
        <TabsList className="inline-flex w-auto justify-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl shadow-sm overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="pizzas" className="flex items-center gap-2 px-6 py-2.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
            <Pizza className="h-4 w-4" />
            Pizza
          </TabsTrigger>
          <TabsTrigger value="almoco" className="flex items-center gap-2 px-6 py-2.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
            <Utensils className="h-4 w-4" />
            Almoço
          </TabsTrigger>
          <TabsTrigger value="geral" className="flex items-center gap-2 px-6 py-2.5 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
            <LayoutGrid className="h-4 w-4" />
            Cardápio Geral
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pizzas" className="space-y-4 outline-none">
          <Card className="border-slate-200 shadow-sm overflow-hidden rounded-xl bg-white">
            <div className="p-4 bg-slate-50/50 border-b border-slate-100">
              <p className="text-sm text-slate-500 font-medium">Configure tamanhos, sabores, bordas e massas.</p>
            </div>
            <div className="p-4">
              <PizzaSizesTab storeId={store.id} />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="almoco" className="space-y-4 outline-none">
          <Card className="border-slate-200 shadow-sm overflow-hidden rounded-xl bg-white">
            <div className="p-4 bg-slate-50/50 border-b border-slate-100">
              <p className="text-sm text-slate-500 font-medium">Gerencie as opções de acompanhamentos, carnes e saladas para o almoço.</p>
            </div>
            <div className="p-4">
              <LunchManagerTab storeId={store.id} />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="geral" className="space-y-6 outline-none">
          {/* Toolbar: New category + search (only for general) */}
          <div className="flex items-center gap-3 flex-wrap bg-white dark:bg-white/5 p-4 rounded-xl border border-slate-200 dark:border-white/10 shadow-sm">
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-white/5 p-1 rounded-lg border border-slate-200 dark:border-white/10">
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                placeholder="Nova categoria"
                className="h-10 w-44 bg-white"
              />
              <Button onClick={handleAddCategory} disabled={!newCategoryName.trim()} className="h-10">
                <Plus className="h-4 w-4 mr-1" /> Adicionar
              </Button>
            </div>
            <div className="relative flex-1 min-w-[240px] max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquise pelo produto"
                className="pl-9 h-10 bg-white"
              />
            </div>
          </div>

          <Card className="border-slate-200 shadow-sm overflow-hidden rounded-xl bg-white">
            <Accordion type="multiple" defaultValue={["promo"]} className="divide-y divide-slate-100">
              <AccordionItem value="promo" className="border-l-4 border-l-primary border-b-0">
                <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-slate-50/50">
                  <div className="flex items-center gap-2 text-left">
                    <Tag className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-slate-800">Itens em Promoção</span>
                    <span className="text-[11px] text-slate-400 font-normal">({groups.promo.length})</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-0">
                  {groups.promo.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-slate-400 text-center">Nenhum item em promoção</p>
                  ) : (
                    <SortableProductList items={groups.promo} />
                  )}
                </AccordionContent>
              </AccordionItem>

              {groups.nonPizzaCats.map((cat) => {
                const catProducts = products.filter((p) => p.category_id === cat.id && groups.matches(p));
                return (
                  <AccordionItem
                    key={cat.id}
                    value={cat.id}
                    className={cn("border-l-4 border-b-0", cat.is_active ? "border-l-emerald-500" : "border-l-slate-300 opacity-70")}
                  >
                    <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-slate-50/50">
                      <div className="flex items-center gap-2 text-left flex-1">
                        <GripVertical className="h-4 w-4 text-slate-300" />
                        <span className="font-semibold text-slate-800">{cat.name}</span>
                        <span className="text-[11px] text-slate-400 font-normal">({cat.product_count ?? 0})</span>
                      </div>
                      <Switch
                        checked={cat.is_active}
                        onCheckedChange={() => handleToggleCategoryActive(cat)}
                        onClick={(e) => e.stopPropagation()}
                        className="scale-90 mr-2"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCategory(cat);
                        }}
                        className="mr-2 text-slate-400 hover:text-destructive transition-colors"
                        aria-label="Excluir categoria"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </AccordionTrigger>
                    <AccordionContent className="pb-0">
                      {catProducts.length === 0 ? (
                        <p className="px-4 py-6 text-sm text-slate-400 text-center">Nenhum item</p>
                      ) : (
                        <SortableProductList items={catProducts} />
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}

              {groups.nonPizzaCats.length === 0 && (
                <div className="px-4 py-12 text-center text-slate-400 text-sm">
                  Nenhuma categoria criada ainda. Use o campo acima para adicionar a primeira.
                </div>
              )}
            </Accordion>
          </Card>
        </TabsContent>
      </Tabs>
      <ProductFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          editing={editing}
          categories={categories}
          storeId={store.id}
          onSaved={refetchData} />
    </div>
  );

}