import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { GripVertical, Pencil, Trash2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useSortOrder } from "@/hooks/useSortOrder";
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
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export interface Category {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  product_count?: number;
}

interface InlineCategoriesProps {
  categories: Category[];
  storeId: string;
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  onCategoriesChanged: () => void;
}

function SortableCategoryChip({
  category,
  isSelected,
  onSelect,
  onEdit,
  onToggle,
  onDelete,
}: {
  category: Category;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm shrink-0 transition-colors ${
        isDragging ? "shadow-lg ring-2 ring-primary/20" : ""
      } ${
        isSelected
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-background border-border hover:bg-muted"
      } ${!category.is_active ? "opacity-50" : ""}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing touch-none"
        aria-label="Arrastar"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <button onClick={onSelect} className="font-medium whitespace-nowrap">
        {category.name}
        {category.product_count !== undefined && (
          <span className="ml-1 opacity-70">({category.product_count})</span>
        )}
      </button>
      <Switch
        checked={category.is_active}
        onCheckedChange={onToggle}
        className="h-4 w-7 [&>span]:h-3 [&>span]:w-3 data-[state=checked]:[&>span]:translate-x-3"
      />
      <button
        onClick={onEdit}
        className="hover:text-primary transition-colors"
        aria-label="Editar categoria"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={onDelete}
        className="hover:text-destructive transition-colors"
        aria-label="Excluir categoria"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function InlineCategories({
  categories,
  storeId,
  selectedCategory,
  onSelectCategory,
  onCategoriesChanged,
}: InlineCategoriesProps) {
  const { toast } = useToast();
  const { updateSortOrder } = useSortOrder("store_categories");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [formName, setFormName] = useState("");
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [localCategories, setLocalCategories] = useState(categories);

  // Sync when parent changes
  if (categories !== localCategories && !dialogOpen) {
    setLocalCategories(categories);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = localCategories.findIndex((c) => c.id === active.id);
    const newIndex = localCategories.findIndex((c) => c.id === over.id);
    const reordered = arrayMove(localCategories, oldIndex, newIndex);
    setLocalCategories(reordered);
    await updateSortOrder(reordered);
    onCategoriesChanged();
  };

  const openNew = () => {
    setEditing(null);
    setFormName("");
    setFormActive(true);
    setDialogOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setFormName(c.name);
    setFormActive(c.is_active);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);

    if (editing) {
      const { error } = await supabase
        .from("store_categories")
        .update({ name: formName.trim(), is_active: formActive })
        .eq("id", editing.id);
      if (error) {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Categoria atualizada!" });
      }
    } else {
      const nextOrder =
        localCategories.length > 0
          ? Math.max(...localCategories.map((c) => c.sort_order)) + 1
          : 0;
      const { error } = await supabase.from("store_categories").insert([
        {
          store_id: storeId,
          name: formName.trim(),
          is_active: formActive,
          sort_order: nextOrder,
        },
      ]);
      if (error) {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Categoria criada!" });
      }
    }

    setSaving(false);
    setDialogOpen(false);
    onCategoriesChanged();
  };

  const toggleActive = async (c: Category) => {
    await supabase
      .from("store_categories")
      .update({ is_active: !c.is_active })
      .eq("id", c.id);
    onCategoriesChanged();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("store_categories").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Categoria excluída!" });
      if (selectedCategory === id) onSelectCategory(null);
      onCategoriesChanged();
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Arraste para reordenar as categorias</p>
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {/* "Todas" chip */}
        <button
          onClick={() => onSelectCategory(null)}
          className={`rounded-full border px-4 py-1.5 text-sm font-medium shrink-0 transition-colors ${
            selectedCategory === null
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-background border-border hover:bg-muted"
          }`}
        >
          Todas Categorias
        </button>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
            items={localCategories.map((c) => c.id)}
            strategy={horizontalListSortingStrategy}
          >
            {localCategories.map((c) => (
              <SortableCategoryChip
                key={c.id}
                category={c}
                isSelected={selectedCategory === c.id}
                onSelect={() => onSelectCategory(c.id)}
                onEdit={() => openEdit(c)}
                onToggle={() => toggleActive(c)}
                onDelete={() => {
                  const count = c.product_count ?? 0;
                  const msg =
                    count > 0
                      ? `Excluir a categoria "${c.name}"? Ela possui ${count} produto(s) vinculado(s).`
                      : `Excluir a categoria "${c.name}"?`;
                  if (window.confirm(msg)) handleDelete(c.id);
                }}
              />
            ))}
          </SortableContext>
        </DndContext>

        <Button variant="outline" size="sm" className="shrink-0 rounded-full" onClick={openNew}>
          <Plus className="h-3.5 w-3.5 mr-1" /> Nova
        </Button>
      </div>

      {/* Category edit/create dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="font-semibold">Nome *</Label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Ex: Pizzas, Bebidas, Sobremesas..."
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={formActive} onCheckedChange={setFormActive} />
              <Label>Categoria ativa</Label>
            </div>
            {editing && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  handleDelete(editing.id);
                  setDialogOpen(false);
                }}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Excluir Categoria
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving || !formName.trim()}>
              {saving ? "Salvando..." : editing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
