import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus, Search, Pizza, ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import ProductFormDialog from "@/components/admin/ProductFormDialog";
import { ProductStats } from "@/components/admin/ProductStats";
import { InlineCategories, type Category } from "@/components/admin/InlineCategories";
import { ProductTable } from "@/components/admin/ProductTable";
import { PizzaSizesTab } from "@/components/admin/PizzaSizesTab";
import type { CurrentStore } from "@/hooks/useCurrentStore";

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
}

export default function ProdutosPage() {
  const { store } = useOutletContext<{store: CurrentStore;}>();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [hideUnavailable, setHideUnavailable] = useState(false);

  const fetchData = async (showLoading = true) => {
    if (!store) return;
    if (showLoading) setLoading(true);

    const [{ data: prods }, { data: cats }] = await Promise.all([
    supabase.from("store_products").select("*").eq("store_id", store.id).order("sort_order"),
    supabase.from("store_categories").select("*").eq("store_id", store.id).order("sort_order")]
    );

    const catMap = new Map<string, string>();
    const pizzaCatIds = new Set<string>();
    (cats || []).forEach((c: any) => {
      catMap.set(c.id, c.name);
      if (c.allow_half) pizzaCatIds.add(c.id);
    });

    const mappedProducts = (prods || []).map((p: any) => ({
      ...p,
      category_name: p.category_id ? catMap.get(p.category_id) : undefined
    }));

    // Filter out pizza products from the Produtos tab
    const nonPizzaProducts = mappedProducts.filter(
      (p: Product) => !p.category_id || !pizzaCatIds.has(p.category_id)
    );

    // Count products per category (non-pizza only)
    const countMap = new Map<string, number>();
    nonPizzaProducts.forEach((p: Product) => {
      if (p.category_id) {
        countMap.set(p.category_id, (countMap.get(p.category_id) || 0) + 1);
      }
    });

    // Exclude pizza categories from the categories list
    setCategories(
      (cats || []).
        filter((c: any) => !c.allow_half && c.is_active).
        map((c: any) => ({
          ...c,
          product_count: countMap.get(c.id) || 0
        })) as Category[]
    );
    setProducts(nonPizzaProducts);
    setLoading(false);
  };

  const refetchData = () => fetchData(false);

  useEffect(() => {
    fetchData();
  }, [store]);

  // Stats
  const stats = useMemo(() => {
    const total = products.length;
    const available = products.filter((p) => p.is_active).length;
    const unavailable = total - available;
    const featured = products.filter((p) => p.is_featured).length;
    return { total, available, unavailable, featured };
  }, [products]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    let result = products;
    if (selectedCategory) {
      result = result.filter((p) => p.category_id === selectedCategory);
    }
    if (hideUnavailable) {
      result = result.filter((p) => p.is_active);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description && p.description.toLowerCase().includes(q)
      );
    }
    return result;
  }, [products, selectedCategory, hideUnavailable, searchQuery]);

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

  const handleToggleActive = async (p: Product) => {
    const { error } = await supabase.
    from("store_products").
    update({ is_active: !p.is_active }).
    eq("id", p.id);
    if (!error) refetchData();
  };

  const handleChangeCategory = async (productId: string, categoryId: string | null) => {
    const { error } = await supabase.
    from("store_products").
    update({ category_id: categoryId }).
    eq("id", productId);
    if (error) {
      toast({ title: "Erro ao alterar categoria", description: error.message, variant: "destructive" });
    } else {
      refetchData();
    }
  };

  const handleToggleFeatured = async (p: Product) => {
    const { error } = await supabase.
    from("store_products").
    update({ is_featured: !p.is_featured }).
    eq("id", p.id);
    if (!error) refetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>);

  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">Produtos</h1>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Novo Produto
        </Button>
      </div>

      {/* Stats */}
      <ProductStats {...stats} />

      <Tabs defaultValue="products" className="w-full">
        <TabsList>
          <TabsTrigger value="products" className="gap-1.5">
            <ShoppingBag className="h-4 w-4" />
            Produtos
          </TabsTrigger>
          <TabsTrigger value="pizza" className="gap-1.5">
            <Pizza className="h-4 w-4" />
            Pizza / Tamanhos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="space-y-6 mt-4">
          {/* Categories inline */}
          <InlineCategories
            categories={categories}
            storeId={store.id}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onCategoriesChanged={refetchData} />


          {/* Search & filter toolbar */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar produtos..."
                className="pl-9" />

            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={hideUnavailable}
                onCheckedChange={setHideUnavailable}
                id="hide-unavailable" />

              <label htmlFor="hide-unavailable" className="text-sm text-muted-foreground cursor-pointer">
                Ocultar indisponíveis
              </label>
            </div>
          </div>

          {/* Product table */}
          <Card>
            <CardContent className="p-0">
              <ProductTable
                products={filteredProducts}
                categories={categories}
                onEdit={openEdit}
                onDelete={handleDelete}
                onToggleActive={handleToggleActive}
                onChangeCategory={handleChangeCategory}
                onToggleFeatured={handleToggleFeatured} />

            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pizza" className="mt-4">
          <PizzaSizesTab storeId={store.id} />
        </TabsContent>
      </Tabs>

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        categories={categories}
        storeId={store.id}
        onSaved={refetchData} />

    </div>);

}