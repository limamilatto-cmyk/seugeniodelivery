import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, GripVertical, Pizza, CircleDot, Check, ChevronDown, ChevronRight, Pencil, ImagePlus, ArrowUp, ArrowDown } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow } from
"@/components/ui/table";

interface PizzaSize {
  id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  max_flavors: number;
}

interface ProductPrice {
  id: string;
  product_id: string;
  size_id: string;
  price: number;
}

interface Product {
  id: string;
  name: string;
  emoji: string | null;
  image_url: string | null;
  category_id: string | null;
  description: string | null;
  is_active: boolean;
}

interface SizeCategoryFlavors {
  id?: string;
  size_id: string;
  category_id: string;
  max_flavors: number;
}

interface Category {
  id: string;
  name: string;
  allow_half: boolean;
}

interface CategoryAddon {
  id: string;
  category_id: string;
  name: string;
  price: number;
  is_active: boolean;
  sort_order: number;
}

interface PizzaSizesTabProps {
  storeId: string;
}

export function PizzaSizesTab({ storeId }: PizzaSizesTabProps) {
  const { toast } = useToast();
  const [sizes, setSizes] = useState<PizzaSize[]>([]);
  const [prices, setPrices] = useState<ProductPrice[]>([]);
  const [pizzaProducts, setPizzaProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [pizzaCategories, setPizzaCategories] = useState<Category[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [categoryAddons, setCategoryAddons] = useState<CategoryAddon[]>([]);
  const [sizeCatFlavors, setSizeCatFlavors] = useState<SizeCategoryFlavors[]>([]);
  const [loading, setLoading] = useState(true);
  const [newSizeName, setNewSizeName] = useState("");
  const [collapsedCats, setCollapsedCats] = useState<Set<string>>(new Set());
  const [savedPrices, setSavedPrices] = useState<Map<string, string>>(new Map());
  const [newAddonName, setNewAddonName] = useState("");
  const [newAddonPrice, setNewAddonPrice] = useState("");
  const [newAddonCategoryId, setNewAddonCategoryId] = useState("");
  const [newPizzaName, setNewPizzaName] = useState("");
  const [newPizzaCategoryId, setNewPizzaCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [editingSizeId, setEditingSizeId] = useState<string | null>(null);
  const [editingSizeName, setEditingSizeName] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "prices">("list");
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);

    // Fetch pizza sizes
    const { data: sizesData } = await supabase.
    from("store_pizza_sizes").
    select("*").
    eq("store_id", storeId).
    order("sort_order");

    // Fetch all store categories
    const { data: allCatsData } = await supabase.
    from("store_categories").
    select("*").
    eq("store_id", storeId).
    eq("is_active", true).
    order("sort_order");

    // Pizza categories = those with allow_half
    const pizzaCats = (allCatsData || []).filter((c: any) => c.allow_half);
    const catIds = pizzaCats.map((c: any) => c.id);
    setPizzaCategories(pizzaCats as Category[]);

    // Store all categories for the sabores section
    setAllCategories((allCatsData || []) as Category[]);

    // Fetch ALL products for sabores section
    const { data: allProdsData } = await supabase.
    from("store_products").
    select("id, name, emoji, image_url, category_id, description, is_active").
    eq("store_id", storeId).
    order("name");

    setAllProducts((allProdsData || []) as Product[]);

    // Fetch products in pizza categories only (for pricing grid)
    const prodsData = (allProdsData || []).filter((p: any) => catIds.includes(p.category_id));

    // Fetch product prices
    const { data: pricesData } = await supabase.
    from("store_product_prices").
    select("*").
    eq("store_id", storeId);

    // Fetch category addons (bordas)
    let addonsData: any[] = [];
    if (catIds.length > 0) {
      const { data } = await supabase.
      from("store_category_addons").
      select("*").
      eq("store_id", storeId).
      in("category_id", catIds).
      order("sort_order");
      addonsData = data || [];
    }

    // Fetch size-category flavor configs
    const { data: scfData } = await supabase
      .from("store_pizza_size_category_flavors")
      .select("*")
      .eq("store_id", storeId);

    setSizes((sizesData || []) as PizzaSize[]);
    setPizzaProducts(prodsData as Product[]);
    setPrices((pricesData || []) as ProductPrice[]);
    setCategoryAddons(addonsData as CategoryAddon[]);
    setSizeCatFlavors((scfData || []) as SizeCategoryFlavors[]);
    setLoading(false);

    if (sizesData && sizesData.length > 0) {
      setSelectedSizeId((prev) => prev || (sizesData[0] as PizzaSize).id);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [storeId]);

  const handleAddSize = async () => {
    if (!newSizeName.trim()) return;

    const { data, error } = await supabase.from("store_pizza_sizes").insert({
      store_id: storeId,
      name: newSizeName.trim(),
      sort_order: sizes.length
    }).select().single();

    if (error) {
      toast({ title: "Erro ao criar tamanho", description: error.message, variant: "destructive" });
    } else {
      setNewSizeName("");
      setSizes((prev) => [...prev, data as PizzaSize]);
    }
  };

  const handleDeleteSize = async (id: string) => {
    const { error } = await supabase.from("store_pizza_sizes").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    } else {
      setSizes((prev) => prev.filter((s) => s.id !== id));
      setPrices((prev) => prev.filter((p) => p.size_id !== id));
    }
  };

  const handleMoveSize = async (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= sizes.length) return;
    const newSizes = [...sizes];
    [newSizes[index], newSizes[newIndex]] = [newSizes[newIndex], newSizes[index]];
    setSizes(newSizes.map((s, i) => ({ ...s, sort_order: i })));
    for (const [i, s] of newSizes.entries()) {
      await supabase.from("store_pizza_sizes").update({ sort_order: i }).eq("id", s.id);
    }
  };

  const handleToggleSize = async (size: PizzaSize) => {
    await supabase.
    from("store_pizza_sizes").
    update({ is_active: !size.is_active }).
    eq("id", size.id);
    setSizes((prev) => prev.map((s) => s.id === size.id ? { ...s, is_active: !s.is_active } : s));
  };

  const handlePriceChange = async (productId: string, sizeId: string, value: string) => {
    const price = parseFloat(value) || 0;
    const existing = prices.find((p) => p.product_id === productId && p.size_id === sizeId);

    if (existing) {
      await supabase.
      from("store_product_prices").
      update({ price }).
      eq("id", existing.id);
      setPrices((prev) => prev.map((p) =>
        p.product_id === productId && p.size_id === sizeId ? { ...p, price } : p
      ));
    } else {
      const { data } = await supabase.from("store_product_prices").insert({
        store_id: storeId,
        product_id: productId,
        size_id: sizeId,
        price
      }).select().single();
      if (data) {
        setPrices((prev) => [...prev, data as ProductPrice]);
      }
    }
  };

  const getPrice = (productId: string, sizeId: string) => {
    const p = prices.find((pr) => pr.product_id === productId && pr.size_id === sizeId);
    return p ? String(p.price) : "";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>);

  }

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    const { data, error } = await supabase.from("store_categories").insert({
      store_id: storeId,
      name: newCategoryName.trim(),
      allow_half: true,
      sort_order: pizzaCategories.length,
    }).select().single();
    if (error) {
      toast({ title: "Erro ao criar categoria", description: error.message, variant: "destructive" });
    } else {
      setNewCategoryName("");
      setPizzaCategories((prev) => [...prev, data as Category]);
      setAllCategories((prev) => [...prev, data as Category]);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    const { error } = await supabase.from("store_categories").delete().eq("id", catId);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    } else {
      setPizzaCategories((prev) => prev.filter((c) => c.id !== catId));
      setAllCategories((prev) => prev.filter((c) => c.id !== catId));
    }
  };

  return (
    <Tabs defaultValue="tamanhos" className="w-full">
      <TabsList className="bg-transparent p-0 h-auto gap-1 border-b border-slate-200 rounded-none w-full justify-start">
        <TabsTrigger value="tamanhos" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2 text-sm">Tamanhos</TabsTrigger>
        <TabsTrigger value="sabores" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2 text-sm">Sabores</TabsTrigger>
        <TabsTrigger value="bordas" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2 text-sm">Bordas</TabsTrigger>
        <TabsTrigger value="massas" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2 text-sm">Massas</TabsTrigger>
        <TabsTrigger value="adicionais" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2 text-sm">Adicionais</TabsTrigger>
      </TabsList>

      <TabsContent value="tamanhos" className="space-y-6 mt-4">
      {/* Pizza Categories */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-display font-bold text-lg mb-3 flex items-center gap-2">
            <Pizza className="h-5 w-5 text-primary" />
            Categorias de Pizza
          </h3>
          <div className="flex items-center gap-2 mb-4">
            <Input
              placeholder="Nova categoria (ex: Pizza Salgada, Pizza Doce)"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
              className="max-w-sm"
            />
            <Button size="sm" onClick={handleAddCategory} disabled={!newCategoryName.trim()}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar
            </Button>
          </div>
          {pizzaCategories.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Nenhuma categoria de pizza cadastrada. Adicione categorias como "Pizza Salgada" e "Pizza Doce".
            </p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {pizzaCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center gap-2 rounded-lg border border-primary bg-primary/5 px-3 py-2"
                >
                  {editingCatId === cat.id ? (
                    <Input
                      autoFocus
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                      onKeyDown={async (e) => {
                        if (e.key === "Enter" && editingCatName.trim()) {
                          await supabase.from("store_categories").update({ name: editingCatName.trim() }).eq("id", cat.id);
                          setPizzaCategories((prev) => prev.map((c) => c.id === cat.id ? { ...c, name: editingCatName.trim() } : c));
                          setAllCategories((prev) => prev.map((c) => c.id === cat.id ? { ...c, name: editingCatName.trim() } : c));
                          setEditingCatId(null);
                        }
                        if (e.key === "Escape") setEditingCatId(null);
                      }}
                      onBlur={async () => {
                        if (editingCatName.trim() && editingCatName.trim() !== cat.name) {
                          await supabase.from("store_categories").update({ name: editingCatName.trim() }).eq("id", cat.id);
                          setPizzaCategories((prev) => prev.map((c) => c.id === cat.id ? { ...c, name: editingCatName.trim() } : c));
                          setAllCategories((prev) => prev.map((c) => c.id === cat.id ? { ...c, name: editingCatName.trim() } : c));
                        }
                        setEditingCatId(null);
                      }}
                      className="h-7 w-40 text-sm"
                    />
                  ) : (
                    <span
                      className="font-medium text-sm cursor-pointer hover:underline"
                      onDoubleClick={() => { setEditingCatId(cat.id); setEditingCatName(cat.name); }}
                    >
                      {cat.name}
                    </span>
                  )}
                  <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                    {allProducts.filter((p) => p.category_id === cat.id).length} sabores
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                    onClick={() => { setEditingCatId(cat.id); setEditingCatName(cat.name); }}
                  >
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                    onClick={() => handleDeleteCategory(cat.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add size */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-display font-bold text-lg mb-3 flex items-center gap-2">
            <Pizza className="h-5 w-5 text-primary" />
            Tamanhos de Pizza
          </h3>
          <div className="flex items-center gap-2 mb-4">
            <Input
              placeholder="Nome do tamanho (ex: Média, Família, Maracanã)"
              value={newSizeName}
              onChange={(e) => setNewSizeName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddSize()}
              className="max-w-sm" />

            <Button size="sm" onClick={handleAddSize} disabled={!newSizeName.trim()}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar
            </Button>
          </div>

          {sizes.length === 0 ?
          <p className="text-sm text-muted-foreground py-4 text-center">
              Nenhum tamanho cadastrado. Adicione tamanhos como Média, Família, Maracanã.
            </p> :

          <div className="flex flex-wrap gap-3">
              {sizes.map((size, sizeIndex) =>
            <div
              key={size.id}
              className={`flex flex-col gap-2 rounded-lg border px-3 py-2 transition-colors ${
              size.is_active ? "border-primary bg-primary/5" : "border-border opacity-50"}`
              }>
              <div className="flex items-center gap-2">
                  <div className="flex flex-col gap-0.5">
                    <button
                      className="text-muted-foreground hover:text-primary disabled:opacity-30 transition-colors"
                      disabled={sizeIndex === 0}
                      onClick={() => handleMoveSize(sizeIndex, "up")}
                      title="Mover para cima"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      className="text-muted-foreground hover:text-primary disabled:opacity-30 transition-colors"
                      disabled={sizeIndex === sizes.length - 1}
                      onClick={() => handleMoveSize(sizeIndex, "down")}
                      title="Mover para baixo"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                  {editingSizeId === size.id ? (
                    <Input
                      autoFocus
                      value={editingSizeName}
                      onChange={(e) => setEditingSizeName(e.target.value)}
                      onBlur={async () => {
                        if (editingSizeName.trim() && editingSizeName.trim() !== size.name) {
                          await supabase.from("store_pizza_sizes").update({ name: editingSizeName.trim() }).eq("id", size.id);
                          setSizes((prev) => prev.map((s) => s.id === size.id ? { ...s, name: editingSizeName.trim() } : s));
                          toast({ title: `Renomeado para "${editingSizeName.trim()}"` });
                        }
                        setEditingSizeId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        if (e.key === "Escape") setEditingSizeId(null);
                      }}
                      className="h-7 text-sm font-medium w-28"
                    />
                  ) : (
                    <span
                      className="font-medium text-sm cursor-pointer hover:text-primary transition-colors"
                      onClick={() => { setEditingSizeId(size.id); setEditingSizeName(size.name); }}
                      title="Clique para editar o nome"
                    >
                      {size.name}
                    </span>
                  )}
                  <button
                    className="text-muted-foreground hover:text-primary transition-colors"
                    onClick={() => { setEditingSizeId(size.id); setEditingSizeName(size.name); }}
                    title="Editar nome"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                    {prices.filter((p) => p.size_id === size.id && p.price > 0).length}/{pizzaProducts.length}
                  </span>
              </div>
              {/* Per-category flavor selectors */}
              {pizzaCategories.map((cat) => {
                const existing = sizeCatFlavors.find((f) => f.size_id === size.id && f.category_id === cat.id);
                const currentMax = existing?.max_flavors ?? size.max_flavors;
                return (
                  <div key={cat.id} className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap truncate max-w-[80px]" title={cat.name}>
                      {cat.name.replace("Pizza ", "")}:
                    </span>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4].map((n) => (
                        <button
                          key={n}
                          onClick={async () => {
                            if (existing) {
                              await supabase
                                .from("store_pizza_size_category_flavors")
                                .update({ max_flavors: n })
                                .eq("id", existing.id);
                              setSizeCatFlavors((prev) =>
                                prev.map((f) => f.id === existing.id ? { ...f, max_flavors: n } : f)
                              );
                            } else {
                              const { data } = await supabase
                                .from("store_pizza_size_category_flavors")
                                .insert({
                                  store_id: storeId,
                                  size_id: size.id,
                                  category_id: cat.id,
                                  max_flavors: n,
                                })
                                .select()
                                .single();
                              if (data) setSizeCatFlavors((prev) => [...prev, data as SizeCategoryFlavors]);
                            }
                          }}
                          className={`h-6 w-6 rounded text-[10px] font-bold transition-colors ${
                            currentMax === n
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                    variant="outline"
                    size="sm"
                    className="h-6 text-[10px] px-2"
                    disabled={pizzaProducts.length === 0}>

                        <Plus className="h-3 w-3 mr-0.5" /> Sabores
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 max-h-72 overflow-y-auto p-2" align="start">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold">Sabores para {size.name}</p>
                        <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[10px] px-2"
                      onClick={async () => {
                        const existingProductIds = new Set(
                          prices.filter((p) => p.size_id === size.id).map((p) => p.product_id)
                        );
                        const toInsert = pizzaProducts.
                        filter((p) => !existingProductIds.has(p.id)).
                        map((p) => ({
                          store_id: storeId,
                          product_id: p.id,
                          size_id: size.id,
                          price: 0
                        }));
                        if (toInsert.length > 0) {
                          const { data } = await supabase.from("store_product_prices").insert(toInsert).select();
                          if (data) setPrices((prev) => [...prev, ...(data as ProductPrice[])]);
                        }
                      }}>

                          Marcar todos
                        </Button>
                      </div>
                      <div className="space-y-1">
                        {pizzaProducts.map((product) => {
                      const isLinked = prices.some(
                        (p) => p.product_id === product.id && p.size_id === size.id
                      );
                      return (
                        <label
                          key={product.id}
                          className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted cursor-pointer text-sm">

                              <Checkbox
                            checked={isLinked}
                            onCheckedChange={async (checked) => {
                              if (checked) {
                                const { data } = await supabase.from("store_product_prices").insert({
                                  store_id: storeId,
                                  product_id: product.id,
                                  size_id: size.id,
                                  price: 0
                                }).select().single();
                                if (data) setPrices((prev) => [...prev, data as ProductPrice]);
                              } else {
                                const existing = prices.find(
                                  (p) => p.product_id === product.id && p.size_id === size.id
                                );
                                if (existing) {
                                  await supabase.from("store_product_prices").delete().eq("id", existing.id);
                                  setPrices((prev) => prev.filter((p) => p.id !== existing.id));
                                }
                              }
                            }} />

                              <span>{product.emoji || "🍕"} {product.name}</span>
                            </label>);

                    })}
                      </div>
                    </PopoverContent>
                  </Popover>
                  <Switch
                checked={size.is_active}
                onCheckedChange={() => handleToggleSize(size)}
                className="scale-75" />

                  <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                onClick={() => handleDeleteSize(size.id)}>

                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
            )}
            </div>
          }
        </CardContent>
      </Card>
      </TabsContent>

      <TabsContent value="sabores" className="space-y-6 mt-4">
      {/* Pizza flavors grouped by category (Salgada / Doce) */}
      {pizzaCategories.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-muted-foreground text-sm">Crie ao menos uma categoria de pizza na aba <strong>Tamanhos</strong> para cadastrar sabores.</CardContent></Card>
      ) : null}
      {pizzaCategories.length > 0 &&
      <Card>
          <CardContent className="p-4">
            <h3 className="font-display font-bold text-lg mb-3 flex items-center gap-2">
              <Pizza className="h-5 w-5 text-primary" />
              Sabores de Pizza
            </h3>

            <div className="flex bg-muted p-1 rounded-md mb-4 w-fit">
              <button 
                onClick={() => setViewMode("list")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${viewMode === "list" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                Lista
              </button>
              <button 
                onClick={() => setViewMode("prices")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${viewMode === "prices" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                Valores
              </button>
            </div>

            {viewMode === "prices" && (
              <div className="flex flex-wrap gap-2 mb-4 p-3 bg-primary/5 rounded-lg border border-primary/10">
                <p className="w-full text-[10px] font-bold text-primary uppercase mb-1">Selecione o Tamanho:</p>
                {sizes.map((size) => (
                  <button
                    key={size.id}
                    onClick={() => setSelectedSizeId(size.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-all ${
                      selectedSizeId === size.id 
                        ? "bg-primary text-white border-primary shadow-md scale-105" 
                        : "bg-white text-muted-foreground border-border hover:border-primary/50"
                    }`}
                  >
                    {size.name}
                  </button>
                ))}
              </div>
            )}

            {/* Add new flavor */}
            {viewMode === "list" && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mb-6">
              <Select value={newPizzaCategoryId} onValueChange={setNewPizzaCategoryId}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Tipo de pizza" />
                </SelectTrigger>
                <SelectContent>
                  {pizzaCategories.map((cat) =>
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <Input
                placeholder="Nome do sabor (ex: Calabresa)"
                value={newPizzaName}
                onChange={(e) => setNewPizzaName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newPizzaName.trim() && newPizzaCategoryId) {
                    (async () => {
                      const { data, error } = await supabase.from("store_products").insert({
                        store_id: storeId,
                        name: newPizzaName.trim(),
                        category_id: newPizzaCategoryId,
                        emoji: "🍕",
                        price: 0,
                      }).select("id, name, emoji, image_url, category_id, description").single();
                      if (error) {
                        toast({ title: "Erro", description: error.message, variant: "destructive" });
                      } else {
                        setNewPizzaName("");
                        const prod = data as Product;
                        setAllProducts((prev) => [...prev, prod]);
                        setPizzaProducts((prev) => [...prev, prod]);
                      }
                    })();
                  }
                }}
                className="max-w-sm"
              />
              <Button
                size="sm"
                onClick={async () => {
                  if (!newPizzaName.trim() || !newPizzaCategoryId) return;
                  const { data, error } = await supabase.from("store_products").insert({
                    store_id: storeId,
                    name: newPizzaName.trim(),
                    category_id: newPizzaCategoryId,
                    emoji: "🍕",
                    price: 0,
                  }).select("id, name, emoji, image_url, category_id, description").single();
                  if (error) {
                    toast({ title: "Erro", description: error.message, variant: "destructive" });
                  } else {
                    setNewPizzaName("");
                    const prod = data as Product;
                    setAllProducts((prev) => [...prev, prod]);
                    setPizzaProducts((prev) => [...prev, prod]);
                  }
                }}
                disabled={!newPizzaName.trim() || !newPizzaCategoryId}
              >
                <Plus className="h-4 w-4 mr-1" /> Adicionar
              </Button>
              </div>
            )}

            {/* List grouped by category */}
            {pizzaCategories.map((cat) => {
              const catProducts = allProducts.filter((p) => p.category_id === cat.id);
              return (
                <div key={cat.id} className="mb-5 last:mb-0">
                  <button
                    type="button"
                    className="flex items-center gap-2 mb-2 w-full text-left"
                    onClick={() => setCollapsedCats((prev) => {
                      const next = new Set(prev);
                      next.has(cat.id) ? next.delete(cat.id) : next.add(cat.id);
                      return next;
                    })}
                  >
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${collapsedCats.has(cat.id) ? "-rotate-90" : ""}`} />
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {cat.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                      {catProducts.length} sabores
                    </span>
                  </button>
                  {!collapsedCats.has(cat.id) && (
                    catProducts.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-2 pl-6">Nenhum sabor cadastrado.</p>
                    ) : (
                      <div className="space-y-1 pl-6">
                        {catProducts.map((product) => (
                          <div
                            key={product.id}
                            className="flex items-center justify-between rounded-lg border px-3 py-2 hover:bg-muted/50 transition-colors"
                          >
                            {/* Image thumbnail + upload */}
                            <div className="relative mr-3 shrink-0">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt={product.name}
                                  className="h-10 w-10 rounded-md object-cover border"
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-md border border-dashed flex items-center justify-center bg-muted/30 text-muted-foreground">
                                  <span className="text-lg">{product.emoji || "🍕"}</span>
                                </div>
                              )}
                              <label
                                className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center cursor-pointer hover:bg-primary/90 transition-colors shadow-sm"
                                title="Adicionar imagem"
                              >
                                <ImagePlus className="h-3 w-3" />
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    if (!file.type.startsWith("image/")) return;
                                    if (file.size > 5 * 1024 * 1024) {
                                      toast({ title: "Arquivo muito grande", description: "Máximo 5MB", variant: "destructive" });
                                      return;
                                    }
                                    const ext = file.name.split(".").pop();
                                    const filePath = `${storeId}/${crypto.randomUUID()}.${ext}`;
                                    const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, file);
                                    if (uploadError) {
                                      toast({ title: "Erro no upload", description: uploadError.message, variant: "destructive" });
                                      return;
                                    }
                                    const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(filePath);
                                    const newUrl = urlData.publicUrl;
                                    await supabase.from("store_products").update({ image_url: newUrl }).eq("id", product.id);
                                    setAllProducts((prev) => prev.map((p) => p.id === product.id ? { ...p, image_url: newUrl } : p));
                                    setPizzaProducts((prev) => prev.map((p) => p.id === product.id ? { ...p, image_url: newUrl } : p));
                                    toast({ title: "Imagem adicionada!" });
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm">{product.name}</span>
                                </div>
                                {viewMode === "list" && (
                                  <Input
                                    placeholder="Ingredientes (ex: molho, mussarela, calabresa)"
                                    defaultValue={product.description || ""}
                                    className="mt-1 h-7 text-xs border-dashed"
                                    onBlur={async (e) => {
                                      const val = e.target.value.trim();
                                      if (val !== (product.description || "")) {
                                        await supabase
                                          .from("store_products")
                                          .update({ description: val || null })
                                          .eq("id", product.id);
                                        setAllProducts((prev) => prev.map((p) => p.id === product.id ? { ...p, description: val || null } : p));
                                      }
                                    }}
                                  />
                                )}
                              </div>

                              {viewMode === "prices" && selectedSizeId && (
                                <div className="flex items-center gap-2 shrink-0 bg-muted/30 p-1.5 rounded-md border border-dashed border-primary/20">
                                  <span className="text-xs font-bold text-primary">R$</span>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="h-8 w-24 text-center font-bold"
                                    value={getPrice(product.id, selectedSizeId)}
                                    onChange={(e) => handlePriceChange(product.id, selectedSizeId, e.target.value)}
                                    placeholder="0.00"
                                  />
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2 ml-2 shrink-0">
                              <Switch
                                checked={true}
                                onCheckedChange={async (checked) => {
                                  await supabase
                                    .from("store_products")
                                    .update({ is_active: checked })
                                    .eq("id", product.id);
                                  setAllProducts((prev) => prev.map((p) => p.id === product.id ? { ...p, is_active: checked } : p));
                                }}
                                className="scale-75"
                              />
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                                onClick={async () => {
                                  await supabase.from("store_products").delete().eq("id", product.id);
                                  setAllProducts((prev) => prev.filter((p) => p.id !== product.id));
                                  setPizzaProducts((prev) => prev.filter((p) => p.id !== product.id));
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      }

      {/* Prices grid */}
      {sizes.length > 0 && pizzaProducts.length > 0 &&
      <Card>
          <CardContent className="p-4">
            <h3 className="font-display font-bold text-lg mb-3">Preços por Tamanho</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Defina o preço de cada sabor por tamanho. Apenas produtos de categorias com "múltiplos sabores" ativado aparecem aqui.
            </p>
            <div className="overflow-x-auto overflow-y-auto max-h-[60vh] relative">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow>
                    <TableHead className="min-w-[200px]">Sabor</TableHead>
                    {sizes.filter((s) => s.is_active).map((size) =>
                  <TableHead key={size.id} className="text-center min-w-[120px]">
                        {size.name}
                      </TableHead>
                  )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pizzaCategories.map((cat) => {
                    const catProds = pizzaProducts.filter((p) => p.category_id === cat.id);
                    if (catProds.length === 0) return null;
                    const isOpen = !collapsedCats.has(cat.id);
                    return (
                      <React.Fragment key={cat.id}>
                        <TableRow>
                          <TableCell colSpan={sizes.filter((s) => s.is_active).length + 1} className="bg-muted/50 p-0">
                            <button
                              onClick={() => setCollapsedCats(prev => {
                                const next = new Set(prev);
                                if (next.has(cat.id)) next.delete(cat.id);
                                else next.add(cat.id);
                                return next;
                              })}
                              className="flex items-center gap-1.5 w-full px-4 py-1.5 hover:bg-muted/80 transition-colors cursor-pointer"
                            >
                              {isOpen ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
                              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{cat.name}</span>
                              <span className="text-[10px] text-muted-foreground/60">({catProds.length})</span>
                            </button>
                          </TableCell>
                        </TableRow>
                        {isOpen && catProds.map((product) =>
                          <TableRow key={product.id}>
                            <TableCell className="font-medium">
                              <span className="mr-2">{product.emoji || "🍕"}</span>
                              {product.name}
                            </TableCell>
                            {sizes.filter((s) => s.is_active).map((size) => {
                              const price = getPrice(product.id, size.id);
                              const numPrice = parseFloat(price) || 0;
                              const key = `${product.id}__${size.id}`;
                              const isEnabled = numPrice > 0;
                              return (
                                <TableCell key={size.id} className="text-center">
                                  <div className="flex flex-col items-center gap-1">
                                    <Switch
                                      checked={isEnabled}
                                      onCheckedChange={async (checked) => {
                                        if (!checked) {
                                          // Save current price before hiding
                                          if (numPrice > 0) {
                                            setSavedPrices((prev) => new Map(prev).set(key, price));
                                          }
                                          handlePriceChange(product.id, size.id, "0");
                                        } else {
                                          // Restore saved price
                                          const restored = savedPrices.get(key) || "1";
                                          handlePriceChange(product.id, size.id, restored);
                                        }
                                      }}
                                      className="scale-75"
                                    />
                                    {isEnabled && (
                                      <div className="flex items-center gap-1 justify-center">
                                        <span className="text-xs text-muted-foreground">R$</span>
                                        <Input
                                          type="number"
                                          step="0.01"
                                          min="0"
                                          className="h-8 w-20 text-center text-sm"
                                          value={price}
                                          placeholder="0.00"
                                          onChange={(e) => handlePriceChange(product.id, size.id, e.target.value)}
                                          onBlur={() => {}} />
                                      </div>
                                    )}
                                    {!isEnabled && (
                                      <span className="text-[10px] text-muted-foreground">Oculto</span>
                                    )}
                                  </div>
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      }

      {sizes.length > 0 && pizzaProducts.length === 0 &&
      <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <Pizza className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">
              Nenhum produto de pizza encontrado. Ative "Múltiplos sabores" em uma categoria e adicione produtos nela.
            </p>
          </CardContent>
        </Card>
      }
      </TabsContent>

      <TabsContent value="bordas" className="mt-4">
      {/* Category Addons (Bordas Recheadas) */}
      {pizzaCategories.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-muted-foreground text-sm">Crie ao menos uma categoria de pizza para cadastrar bordas.</CardContent></Card>
      ) : null}
      {pizzaCategories.length > 0 &&
      <Card>
          <CardContent className="p-4">
            <h3 className="font-display font-bold text-lg mb-3 flex items-center gap-2">
              <CircleDot className="h-5 w-5 text-primary" />
              Bordas Recheadas
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Adicionais que aparecem para todos os produtos de uma categoria de pizza.
            </p>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mb-4">
              <Select value={newAddonCategoryId} onValueChange={setNewAddonCategoryId}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  {pizzaCategories.map((cat) =>
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                )}
                </SelectContent>
              </Select>
              <Input
              placeholder="Nome (ex: Borda Catupiry)"
              value={newAddonName}
              onChange={(e) => setNewAddonName(e.target.value)}
              className="max-w-[200px]" />

              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">R$</span>
                <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={newAddonPrice}
                onChange={(e) => setNewAddonPrice(e.target.value)}
                className="w-24" />

              </div>
              <Button
              size="sm"
              onClick={async () => {
                if (!newAddonName.trim() || !newAddonCategoryId) return;
                const { data, error } = await supabase.from("store_category_addons").insert({
                  store_id: storeId,
                  category_id: newAddonCategoryId,
                  name: newAddonName.trim(),
                  price: parseFloat(newAddonPrice) || 0,
                  sort_order: categoryAddons.length
                }).select().single();
                if (error) {
                  toast({ title: "Erro", description: error.message, variant: "destructive" });
                } else {
                  setNewAddonName("");
                  setNewAddonPrice("");
                  if (data) setCategoryAddons((prev) => [...prev, data as CategoryAddon]);
                }
              }}
              disabled={!newAddonName.trim() || !newAddonCategoryId}>

                <Plus className="h-4 w-4 mr-1" /> Adicionar
              </Button>
            </div>

            {categoryAddons.length === 0 ?
          <p className="text-sm text-muted-foreground text-center py-4">
                Nenhuma borda cadastrada. Adicione opções como Borda Catupiry, Borda Cheddar, etc.
              </p> :

          <div className="space-y-2">
                {pizzaCategories.map((cat) => {
              const catAddons = categoryAddons.filter((a) => a.category_id === cat.id);
              if (catAddons.length === 0) return null;
              return (
                <div key={cat.id}>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{cat.name}</p>
                      <div className="flex flex-wrap gap-2">
                        {catAddons.map((addon) =>
                    <div
                      key={addon.id}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 transition-colors ${
                      addon.is_active ? "border-primary bg-primary/5" : "border-border opacity-50"}`
                      }>

                            <span className="font-medium text-sm">{addon.name}</span>
                            <span className="text-xs text-muted-foreground">
                              R$ {addon.price.toFixed(2)}
                            </span>
                            <Switch
                        checked={addon.is_active}
                        onCheckedChange={async () => {
                          await supabase.
                          from("store_category_addons").
                          update({ is_active: !addon.is_active }).
                          eq("id", addon.id);
                          setCategoryAddons((prev) => prev.map((a) => a.id === addon.id ? { ...a, is_active: !a.is_active } : a));
                        }}
                        className="scale-75" />

                            <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                        onClick={async () => {
                          await supabase.from("store_category_addons").delete().eq("id", addon.id);
                          setCategoryAddons((prev) => prev.filter((a) => a.id !== addon.id));
                        }}>

                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                    )}
                      </div>
                    </div>);

            })}
              </div>
          }
          </CardContent>
        </Card>
      }
      </TabsContent>

      <TabsContent value="massas" className="mt-4">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground text-sm">
            <p className="font-medium mb-1">Massas</p>
            <p>Em breve você poderá cadastrar tipos de massa (tradicional, fina, integral...).</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="adicionais" className="mt-4">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground text-sm">
            <p className="font-medium mb-1">Adicionais</p>
            <p>Use a aba <strong>Bordas</strong> para criar adicionais por categoria de pizza.</p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>);

}