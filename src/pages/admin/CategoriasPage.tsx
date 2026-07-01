import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2, GripVertical, ChevronDown, ChevronRight } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useSortOrder } from "@/hooks/useSortOrder";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface Category {
  id: string;
   name: string;
   is_active: boolean;
   sort_order: number;
   allow_half: boolean;
   emoji: string | null;
   print_role?: string;
 }

interface SortableCategoryItemProps {
  category: Category;
  onEdit: (c: Category) => void;
  onDelete: (id: string) => void;
  onToggle: (c: Category) => void;
}

function SortableCategoryItem({ category, onEdit, onDelete, onToggle }: SortableCategoryItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.8 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className={`${!category.is_active ? "opacity-50" : ""} ${isDragging ? "shadow-lg ring-2 ring-primary/20" : ""}`}>
        <CardContent className="flex items-center gap-4 p-4">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing touch-none"
            aria-label="Arrastar para reordenar"
          >
            <GripVertical className="h-5 w-5 text-muted-foreground/40 shrink-0" />
          </button>
           <div className="flex-1 min-w-0 flex items-center gap-3">
             <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-xl shrink-0">
               {category.emoji || "🍽️"}
             </div>
             <div className="font-medium truncate">
               {category.name}
               {category.allow_half && (
                 <span className="ml-2 inline-block text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">🍕 2 sabores</span>
               )}
             </div>
           </div>
          <Switch
            checked={category.is_active}
            onCheckedChange={() => onToggle(category)}
            aria-label="Ativar/desativar"
          />
          <Button variant="outline" size="sm" onClick={() => onEdit(category)}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => onDelete(category.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function SortableLunchItem({ visible, onToggle }: { visible: boolean; onToggle: (v: boolean) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: "__lunch__" });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.8 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style}>
      <Card className={`${!visible ? "opacity-50" : ""} ${isDragging ? "shadow-lg ring-2 ring-primary/20" : ""}`}>
        <CardContent className="flex items-center gap-4 p-4">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing touch-none"
            aria-label="Arrastar para reordenar"
          >
            <GripVertical className="h-5 w-5 text-muted-foreground/40 shrink-0" />
          </button>
          <div className="flex-1 min-w-0 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-xl shrink-0">
              🍱
            </div>
            <div>
              <div className="font-medium">Almoço</div>
              <p className="text-xs text-muted-foreground">
                Categoria automática — gerenciada em Cardápio → Almoço
              </p>
            </div>
          </div>
          <Switch checked={visible} onCheckedChange={onToggle} aria-label="Mostrar Almoço no cardápio" />
        </CardContent>
      </Card>
    </div>
  );
}

function PizzaGroupItem({
  childrenCats,
  expanded,
  onToggle,
  onEditChild,
  onDeleteChild,
  onToggleChild,
  groupActive,
  onToggleGroup,
}: {
  childrenCats: Category[];
  expanded: boolean;
  onToggle: () => void;
  onEditChild: (c: Category) => void;
  onDeleteChild: (id: string) => void;
  onToggleChild: (c: Category) => void;
  groupActive: boolean;
  onToggleGroup: (v: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: "__pizza__" });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.8 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style} className="space-y-2">
      <Card className={`${!groupActive ? "opacity-50" : ""} ${isDragging ? "shadow-lg ring-2 ring-primary/20" : ""}`}>
        <CardContent className="flex items-center gap-4 p-4">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing touch-none"
            aria-label="Arrastar para reordenar"
          >
            <GripVertical className="h-5 w-5 text-muted-foreground/40 shrink-0" />
          </button>
          <button onClick={onToggle} className="flex-1 min-w-0 flex items-center gap-3 text-left">
            {expanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
            )}
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-xl shrink-0">
              🍕
            </div>
            <div>
              <div className="font-medium">Pizza</div>
              <p className="text-xs text-muted-foreground">
                {childrenCats.length} {childrenCats.length === 1 ? "subcategoria" : "subcategorias"} — clique para {expanded ? "recolher" : "abrir"}
              </p>
            </div>
          </button>
          <Switch
            checked={groupActive}
            onCheckedChange={onToggleGroup}
            aria-label="Ativar/desativar Pizza"
          />
        </CardContent>
      </Card>
      {expanded && (
        <div className="pl-8 space-y-2">
          {childrenCats.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              Nenhuma subcategoria. Crie uma categoria e ative "🍕 Permitir 2 sabores".
            </p>
          ) : (
            childrenCats.map((c) => (
              <Card key={c.id} className={!c.is_active ? "opacity-50" : ""}>
                <CardContent className="flex items-center gap-4 p-3">
                  <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center text-lg shrink-0">
                    {c.emoji || "🍕"}
                  </div>
                  <div className="flex-1 min-w-0 font-medium truncate">{c.name}</div>
                  <Switch checked={c.is_active} onCheckedChange={() => onToggleChild(c)} />
                  <Button variant="outline" size="sm" onClick={() => onEditChild(c)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onDeleteChild(c.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function CategoriasPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const { updateSortOrder } = useSortOrder("store_categories");
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [activeTab, setActiveTab] = useState<"todas" | "pizza">("todas");
  const [pizzaExpanded, setPizzaExpanded] = useState(false);
  const [lunchVisible, setLunchVisible] = useState<boolean>(
    () => localStorage.getItem(`lunch_visible_${store?.id}`) !== "false"
  );
  const [lunchOrder, setLunchOrder] = useState<number>(() => {
    const v = localStorage.getItem(`lunch_sort_order_${store?.id}`);
    return v !== null ? Number(v) : 9999;
  });

   const [formName, setFormName] = useState("");
   const [formEmoji, setFormEmoji] = useState("🍽️");
   const [formActive, setFormActive] = useState(true);
   const [formAllowHalf, setFormAllowHalf] = useState(false);
   const [formPrintRole, setFormPrintRole] = useState("kitchen");
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchCategories = async () => {
    if (!store) return;
    setLoading(true);
    const { data } = await supabase
      .from("store_categories")
      .select("*")
      .eq("store_id", store.id)
      .order("sort_order");
    setCategories((data || []) as Category[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, [store]);

  useEffect(() => {
    if (!store) return;
    setLunchVisible(localStorage.getItem(`lunch_visible_${store.id}`) !== "false");
    const v = localStorage.getItem(`lunch_sort_order_${store.id}`);
    setLunchOrder(v !== null ? Number(v) : 9999);
  }, [store]);

  const toggleLunchVisible = (v: boolean) => {
    if (!store) return;
    setLunchVisible(v);
    localStorage.setItem(`lunch_visible_${store.id}`, String(v));
    window.dispatchEvent(new StorageEvent("storage", { key: `lunch_visible_${store.id}` }));
    toast({ title: v ? "Almoço visível no cardápio" : "Almoço oculto do cardápio" });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const merged = mergedItems;
    const oldIndex = merged.findIndex((i) => i.id === active.id);
    const newIndex = merged.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(merged, oldIndex, newIndex);

    const newLunchIndex = reordered.findIndex((i) => i.id === "__lunch__");
    setLunchOrder(newLunchIndex);
    if (store) {
      localStorage.setItem(`lunch_sort_order_${store.id}`, String(newLunchIndex));
      window.dispatchEvent(new StorageEvent("storage", { key: `lunch_sort_order_${store.id}` }));
    }

    // Rebuild final categories list: non-pizza in new order, with pizza block
    // inserted at the pizza sentinel's new position.
    const withoutLunch = reordered.filter((i) => i.id !== "__lunch__");
    const pizzaIdxInReordered = withoutLunch.findIndex((i) => i.id === "__pizza__");
    const nonPizzaReordered = withoutLunch.filter(
      (i) => i.id !== "__pizza__"
    ) as Category[];
    const finalCats: Category[] = [...nonPizzaReordered];
    if (pizzaChildren.length > 0) {
      const insertAt = pizzaIdxInReordered === -1 ? finalCats.length : pizzaIdxInReordered;
      finalCats.splice(Math.min(insertAt, finalCats.length), 0, ...pizzaChildren);
    }
    setCategories(finalCats);
    await updateSortOrder(finalCats);
  };

  const openNew = () => {
    setEditing(null);
     setFormName("");
     setFormEmoji("🍽️");
     setFormActive(true);
     setFormAllowHalf(false);
     setFormPrintRole("kitchen");
    setDialogOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
     setFormName(c.name);
     setFormEmoji(c.emoji || "🍽️");
     setFormActive(c.is_active);
     setFormAllowHalf(c.allow_half);
     setFormPrintRole(c.print_role || "kitchen");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);

    const categoryData = {
      name: formName.trim(),
      emoji: formEmoji,
      is_active: formActive,
      allow_half: formAllowHalf,
      print_role: formPrintRole,
    };

    if (editing) {
      const { error } = await supabase
        .from("store_categories")
        .update(categoryData as any)
        .eq("id", editing.id);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Categoria atualizada!" });
      }
    } else {
      const nextOrder = categories.length > 0
        ? Math.max(...categories.map((c) => c.sort_order)) + 1
        : 0;
      const { error } = await supabase.from("store_categories").insert([{
        ...categoryData,
        store_id: store.id,
        sort_order: nextOrder,
      }] as any);
      if (error) {
        toast({ title: "Erro ao criar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Categoria criada!" });
      }
    }

    setSaving(false);
    setDialogOpen(false);
    fetchCategories();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("store_categories").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Categoria excluída!" });
      fetchCategories();
    }
  };

  const toggleActive = async (c: Category) => {
    const { error } = await supabase
      .from("store_categories")
      .update({ is_active: !c.is_active })
      .eq("id", c.id);
    if (!error) fetchCategories();
  };

  const togglePizzaGroup = async (v: boolean) => {
    if (pizzaChildren.length === 0) return;
    const ids = pizzaChildren.map((c) => c.id);
    const { error } = await supabase
      .from("store_categories")
      .update({ is_active: v })
      .in("id", ids);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: v ? "Pizza ativada" : "Pizza desativada" });
      fetchCategories();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const pizzaChildren = categories.filter((c) => c.allow_half);
  const nonPizza = categories.filter((c) => !c.allow_half);

  // Position of the pizza group = how many non-pizza cats appear before the first pizza child
  const firstPizzaIdx = categories.findIndex((c) => c.allow_half);
  const pizzaGroupIndex =
    firstPizzaIdx === -1
      ? nonPizza.length
      : categories.slice(0, firstPizzaIdx).filter((c) => !c.allow_half).length;

  const mergedItems: Array<Category | { id: "__lunch__" } | { id: "__pizza__" }> = (() => {
    if (activeTab === "pizza") {
      return pizzaChildren;
    }
    const arr: Array<Category | { id: "__lunch__" } | { id: "__pizza__" }> = [...nonPizza];
    if (pizzaChildren.length > 0) {
      arr.splice(Math.min(pizzaGroupIndex, arr.length), 0, { id: "__pizza__" });
    }
    const idx = Math.min(Math.max(lunchOrder, 0), arr.length);
    arr.splice(idx, 0, { id: "__lunch__" });
    return arr;
  })();

  const pizzaCount = categories.filter((c) => c.allow_half).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Categorias</h1>
          <p className="text-muted-foreground">Arraste para reordenar as categorias</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" /> Nova Categoria
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "todas" | "pizza")}>
        <TabsList>
          <TabsTrigger value="todas">🍽️ Todas ({categories.length})</TabsTrigger>
          <TabsTrigger value="pizza">🍕 Pizza ({pizzaCount})</TabsTrigger>
        </TabsList>
      </Tabs>

      {mergedItems.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <p className="text-muted-foreground">
              {activeTab === "pizza"
                ? "Nenhuma categoria de pizza. Crie uma categoria e ative '🍕 Permitir 2 sabores'."
                : "Nenhuma categoria cadastrada ainda."}
            </p>
            <Button onClick={openNew}>
              <Plus className="mr-2 h-4 w-4" /> Adicionar Primeira Categoria
            </Button>
          </CardContent>
        </Card>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={mergedItems.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {mergedItems.map((i) =>
                i.id === "__lunch__" ? (
                  <SortableLunchItem
                    key="__lunch__"
                    visible={lunchVisible}
                    onToggle={toggleLunchVisible}
                  />
                ) : i.id === "__pizza__" ? (
                  <PizzaGroupItem
                    key="__pizza__"
                    childrenCats={pizzaChildren}
                    expanded={pizzaExpanded}
                    onToggle={() => setPizzaExpanded((v) => !v)}
                    onEditChild={openEdit}
                    onDeleteChild={handleDelete}
                    onToggleChild={toggleActive}
                    groupActive={pizzaChildren.some((c) => c.is_active)}
                    onToggleGroup={togglePizzaGroup}
                  />
                ) : (
                  <SortableCategoryItem
                    key={i.id}
                    category={i as Category}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                    onToggle={toggleActive}
                  />
                )
              )}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
          </DialogHeader>
           <div className="space-y-4">
             <div className="flex gap-3">
               <div className="space-y-1.5 shrink-0">
                 <Label className="font-semibold">Ícone</Label>
                 <Input
                   value={formEmoji}
                   onChange={(e) => setFormEmoji(e.target.value)}
                   className="w-16 text-center text-xl"
                   placeholder="🍽️"
                 />
               </div>
               <div className="space-y-1.5 flex-1">
                 <Label className="font-semibold">Nome *</Label>
                 <Input
                   value={formName}
                   onChange={(e) => setFormName(e.target.value)}
                   placeholder="Ex: Pizzas, Bebidas, Sobremesas..."
                 />
               </div>
             </div>
             <div className="space-y-1.5">
               <Label className="font-semibold text-slate-700">Destino de Impressão (Padrão para novos produtos)</Label>
               <Select value={formPrintRole} onValueChange={setFormPrintRole}>
                 <SelectTrigger className="bg-white">
                   <SelectValue />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="kitchen">Cozinha (Pratos/Pizzas)</SelectItem>
                   <SelectItem value="bar">Bar (Bebidas/Drinks)</SelectItem>
                   <SelectItem value="all">Geral (Imprime em todas)</SelectItem>
                 </SelectContent>
               </Select>
             </div>
            <div className="flex items-center gap-3">
              <Switch checked={formActive} onCheckedChange={setFormActive} />
              <Label>Categoria ativa</Label>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <Switch checked={formAllowHalf} onCheckedChange={setFormAllowHalf} />
              <div>
                <Label className="font-medium">🍕 Permitir 2 sabores</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Clientes podem escolher até 2 sabores (meio a meio)</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !formName.trim()}>
              {saving ? "Salvando..." : editing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
