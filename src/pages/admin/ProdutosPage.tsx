import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, GripVertical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useSortOrder } from "@/hooks/useSortOrder";
import ProductFormDialog from "@/components/admin/ProductFormDialog";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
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

interface Category {
  id: string;
  name: string;
}

interface SortableProductCardProps {
  product: Product;
  onEdit: (p: Product) => void;
  onDelete: (id: string) => void;
}

function SortableProductCard({ product, onEdit, onDelete }: SortableProductCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: product.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className={`overflow-hidden ${!product.is_active ? "opacity-50" : ""} ${isDragging ? "shadow-lg ring-2 ring-primary/20 opacity-80" : ""}`}>
        <div className="relative aspect-video bg-muted flex items-center justify-center overflow-hidden">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-4xl">{product.emoji || "🍽️"}</span>
          )}
          <button
            {...attributes}
            {...listeners}
            className="absolute top-2 left-2 cursor-grab active:cursor-grabbing touch-none rounded-md bg-background/70 backdrop-blur-sm p-1.5 hover:bg-background/90 transition-colors"
            aria-label="Arrastar para reordenar"
          >
            <GripVertical className="h-4 w-4 text-foreground/60" />
          </button>
        </div>
        <CardContent className="p-4 space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{product.category_name || "Sem categoria"}</span>
            {product.promotional_tag && (
              <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                {product.promotional_tag}
              </span>
            )}
            {product.is_featured && (
              <span className="text-xs">⭐</span>
            )}
          </div>
          <div className="font-medium">{product.name}</div>
          <div className="font-display font-bold text-primary">R$ {product.price.toFixed(2)}</div>
          <div className="flex items-center gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => onEdit(product)}>
              <Pencil className="h-3 w-3 mr-1" /> Editar
            </Button>
            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onDelete(product.id)}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProdutosPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const { updateSortOrder } = useSortOrder("store_products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchData = async () => {
    if (!store) return;
    setLoading(true);

    const [{ data: prods }, { data: cats }] = await Promise.all([
      supabase.from("store_products").select("*").eq("store_id", store.id).order("sort_order"),
      supabase.from("store_categories").select("id, name").eq("store_id", store.id).order("sort_order"),
    ]);

    const catMap = new Map<string, string>();
    (cats || []).forEach((c: any) => catMap.set(c.id, c.name));

    setCategories((cats || []) as Category[]);
    setProducts(
      (prods || []).map((p: any) => ({
        ...p,
        category_name: p.category_id ? catMap.get(p.category_id) : undefined,
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [store]);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = products.findIndex((p) => p.id === active.id);
    const newIndex = products.findIndex((p) => p.id === over.id);
    const reordered = arrayMove(products, oldIndex, newIndex);
    setProducts(reordered);
    await updateSortOrder(reordered);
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
      fetchData();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Produtos</h1>
          <p className="text-muted-foreground">Arraste para reordenar os produtos</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Novo Produto
        </Button>
      </div>

      {products.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <p className="text-muted-foreground">Nenhum produto cadastrado ainda.</p>
            <Button onClick={openNew}>
              <Plus className="mr-2 h-4 w-4" /> Adicionar Primeiro Produto
            </Button>
          </CardContent>
        </Card>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={products.map((p) => p.id)} strategy={rectSortingStrategy}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => (
                <SortableProductCard
                  key={p.id}
                  product={p}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        categories={categories}
        storeId={store.id}
        onSaved={fetchData}
      />
    </div>
  );
}
