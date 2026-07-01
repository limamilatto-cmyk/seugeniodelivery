import { useEffect, useMemo, useState } from "react";
import { createAlwaysLoadedGuard, getAddonGroupStorageKeys, loadPersistedAddonGroups, loadJSON, safePersist } from "@/utils/persistedGroups";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, GripVertical, Pencil, ChevronDown, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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

interface Addon {
  id: string;
  name: string;
  price: number;
  is_active: boolean;
  is_charged: boolean;
  max_items: number;
}

interface Props {
  productId: string;
  storeId: string;
  productName: string;
}

export function ProductAddonsInline({ productId, storeId, productName }: Props) {
  const { toast } = useToast();
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loading, setLoading] = useState(true);

  // Agrupamento local (persistido por produto): { [addonId]: groupName }
  const { groupsKey, orderKey } = getAddonGroupStorageKeys(productId);
  const initialGroups = () => loadPersistedAddonGroups(localStorage, productId);
  const [groupMap, setGroupMap] = useState<Record<string, string>>(() => initialGroups().groupMap);
  const [groupOrder, setGroupOrder] = useState<string[]>(() => initialGroups().groupOrder);
  const limitsKey = `addon_group_limits_${productId}`;
  const [groupLimits, setGroupLimits] = useState<Record<string, { min: number; max: number }>>(
    () => loadJSON<Record<string, { min: number; max: number }>>(localStorage, limitsKey, {})
  );
  const [newInputs, setNewInputs] = useState<Record<string, { name: string; price: string }>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (g: string) =>
    setCollapsedGroups(prev => ({ ...prev, [g]: !prev[g] }));

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleGroupDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setGroupOrder(prev => {
      const list = [...allGroups];
      const oldIdx = list.indexOf(String(active.id));
      const newIdx = list.indexOf(String(over.id));
      if (oldIdx === -1 || newIdx === -1) return prev;
      return arrayMove(list, oldIdx, newIdx);
    });
  };

  useEffect(() => {
    safePersist(createAlwaysLoadedGuard(), localStorage, groupsKey, groupMap);
  }, [groupMap, groupsKey]);
  useEffect(() => {
    safePersist(createAlwaysLoadedGuard(), localStorage, orderKey, groupOrder);
  }, [groupOrder, orderKey]);
  useEffect(() => {
    safePersist(createAlwaysLoadedGuard(), localStorage, limitsKey, groupLimits);
  }, [groupLimits, limitsKey]);

  const getLimits = (g: string) => groupLimits[g] || { min: 0, max: 0 };
  const setLimit = (g: string, field: "min" | "max", value: number) => {
    const safe = Number.isFinite(value) ? Math.trunc(value) : 0;
    if (safe < 0) {
      toast({
        title: "Valor inválido",
        description: "A quantidade não pode ser negativa.",
        variant: "destructive",
      });
      return;
    }
    const current = getLimits(g);
    const next = { ...current, [field]: safe };
    if (next.max > 0 && next.min > next.max) {
      toast({
        title: "Limites inválidos",
        description: "A quantidade mínima não pode ser maior que a máxima.",
        variant: "destructive",
      });
      return;
    }
    setGroupLimits(prev => ({ ...prev, [g]: next }));
  };

  const fetchAddons = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("store_product_addons")
      .select("*")
      .eq("product_id", productId)
      .order("created_at");
    if (!error) setAddons((data || []) as Addon[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchAddons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleAdd = async (group: string) => {
    const input = newInputs[group] || { name: "", price: "" };
    const name = input.name.trim();
    if (!name) return;
    const price = parseFloat((input.price || "0").replace(",", ".")) || 0;
    const { data, error } = await supabase
      .from("store_product_addons")
      .insert({
        product_id: productId,
        store_id: storeId,
        name,
        price,
        is_charged: price > 0,
        is_active: true,
        max_items: 1,
      })
      .select()
      .single();
    if (error) {
      toast({ title: "Erro ao adicionar", description: error.message, variant: "destructive" });
      return;
    }
    const added = data as Addon;
    setAddons(prev => [...prev, added]);
    setGroupMap(prev => ({ ...prev, [added.id]: group }));
    setNewInputs(prev => ({ ...prev, [group]: { name: "", price: "" } }));
  };

  const updateAddon = async (id: string, patch: Partial<Addon>) => {
    setAddons(prev => prev.map(a => a.id === id ? { ...a, ...patch } : a));
    const { error } = await supabase.from("store_product_addons").update(patch).eq("id", id);
    if (error) toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
  };

  const removeAddon = async (id: string) => {
    setAddons(prev => prev.filter(a => a.id !== id));
    setGroupMap(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    await supabase.from("store_product_addons").delete().eq("id", id);
  };

  const addGroup = () => {
    const name = window.prompt("Nome do novo grupo de complementos:", `Complementos ${productName}`);
    if (!name?.trim()) return;
    const g = name.trim();
    if (groupOrder.includes(g)) {
      toast({ title: "Grupo já existe", variant: "destructive" });
      return;
    }
    setGroupOrder(prev => [...prev, g]);
  };

  const renameGroup = (oldName: string) => {
    const name = window.prompt("Renomear grupo:", oldName);
    if (!name?.trim() || name === oldName) return;
    const g = name.trim();
    setGroupOrder(prev => prev.map(x => x === oldName ? g : x));
    setGroupMap(prev => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) next[k] = v === oldName ? g : v;
      return next;
    });
  };

  const removeGroup = (g: string) => {
    const items = addons.filter(a => (groupMap[a.id] || "Complementos") === g);
    if (items.length > 0 && !window.confirm(`Excluir grupo "${g}" e seus ${items.length} complemento(s)?`)) return;
    items.forEach(it => removeAddon(it.id));
    setGroupOrder(prev => prev.filter(x => x !== g));
  };

  // Garante grupos vindo dos addons existentes
  const allGroups = useMemo(() => {
    const set = new Set<string>(groupOrder);
    addons.forEach(a => set.add(groupMap[a.id] || "Complementos"));
    if (set.size === 0) set.add("Complementos");
    return Array.from(set);
  }, [groupOrder, groupMap, addons]);

  const SortableGroup = ({ group }: { group: string }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: group });
    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
      zIndex: isDragging ? 30 : "auto",
      opacity: isDragging ? 0.85 : 1,
    } as React.CSSProperties;
    const items = addons.filter(a => (groupMap[a.id] || "Complementos") === group);
    const input = newInputs[group] || { name: "", price: "" };
    const collapsed = !!collapsedGroups[group];
    const limits = getLimits(group);
    return (
      <div ref={setNodeRef} style={style} className="border-t border-slate-200 first:border-t-0 bg-white">
        <div className="flex items-center justify-between px-6 py-3 bg-amber-50/60 border-b border-amber-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="cursor-grab active:cursor-grabbing touch-none text-slate-400 hover:text-slate-600 shrink-0"
              aria-label="Arrastar grupo"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleGroup(group)}
              className="h-6 w-6 flex items-center justify-center rounded hover:bg-amber-100 text-slate-500 shrink-0"
              aria-label={collapsed ? "Expandir grupo" : "Recolher grupo"}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            <div>
              <p className="text-sm font-semibold text-slate-800">{group}</p>
              <p className="text-[11px] text-slate-500">
                Múltiplo · {items.length} complemento{items.length !== 1 ? "s" : ""} · mín {limits.min} / máx {limits.max || "∞"}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => renameGroup(group)} className="h-7 w-7 p-0 text-slate-400 hover:text-primary" title="Renomear grupo">
              <Pencil className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => removeGroup(group)} className="h-7 w-7 p-0 text-slate-400 hover:text-red-500" title="Excluir grupo">
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 mr-1">
              <span className="text-[10px] text-slate-500">Mín</span>
              <Input
                type="number"
                min={0}
                value={limits.min}
                onChange={(e) => setLimit(group, "min", parseInt(e.target.value, 10))}
                className="h-8 w-14 bg-white text-sm text-center"
              />
              <span className="text-[10px] text-slate-500">Máx</span>
              <Input
                type="number"
                min={0}
                value={limits.max}
                onChange={(e) => setLimit(group, "max", parseInt(e.target.value, 10))}
                className="h-8 w-14 bg-white text-sm text-center"
              />
            </div>
            <Input
              value={input.name}
              onChange={(e) => setNewInputs(prev => ({ ...prev, [group]: { ...input, name: e.target.value } }))}
              placeholder="Nome do complemento"
              className="h-8 w-44 bg-white text-sm"
              onKeyDown={(e) => e.key === "Enter" && handleAdd(group)}
            />
            <Input
              value={input.price}
              onChange={(e) => setNewInputs(prev => ({ ...prev, [group]: { ...input, price: e.target.value } }))}
              placeholder="R$ 0,00"
              className="h-8 w-20 bg-white text-sm"
              onKeyDown={(e) => e.key === "Enter" && handleAdd(group)}
            />
            <Button size="sm" onClick={() => handleAdd(group)} className="h-8">
              <Plus className="h-3.5 w-3.5 mr-1" /> Novo
            </Button>
          </div>
        </div>

        {collapsed ? null : items.length === 0 ? (
          <div className="px-6 py-6 text-center text-xs text-slate-400">
            Nenhum complemento neste grupo. Adicione acima.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((a) => (
            <div
              key={a.id}
              className={`flex items-center gap-3 px-6 py-2.5 hover:bg-white transition-colors ${!a.is_active && "opacity-60"}`}
            >
              <GripVertical className="h-4 w-4 text-slate-300 shrink-0" />
              <Input
                value={a.name}
                onChange={(e) => setAddons(prev => prev.map(x => x.id === a.id ? { ...x, name: e.target.value } : x))}
                onBlur={(e) => updateAddon(a.id, { name: e.target.value.trim() })}
                className="h-8 flex-1 bg-white text-sm"
              />
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-400">R$</span>
                <Input
                  value={a.price.toFixed(2).replace(".", ",")}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value.replace(",", ".")) || 0;
                    setAddons(prev => prev.map(x => x.id === a.id ? { ...x, price: v } : x));
                  }}
                  onBlur={(e) => {
                    const v = parseFloat(e.target.value.replace(",", ".")) || 0;
                    updateAddon(a.id, { price: v, is_charged: v > 0 });
                  }}
                  className="h-8 w-20 bg-white text-sm text-right"
                />
              </div>
              <Switch
                checked={a.is_active}
                onCheckedChange={(v) => updateAddon(a.id, { is_active: v })}
                className="scale-75"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeAddon(a.id)}
                className="h-8 w-8 p-0 text-slate-400 hover:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-slate-50/60 border-t border-slate-200">
      {loading ? (
        <div className="px-6 py-4 text-xs text-slate-400">Carregando complementos...</div>
      ) : (
        <>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleGroupDragEnd}>
            <SortableContext items={allGroups} strategy={verticalListSortingStrategy}>
              {allGroups.map((g) => <SortableGroup key={g} group={g} />)}
            </SortableContext>
          </DndContext>
          <div className="px-6 py-3 border-t border-slate-200 bg-white flex justify-center">
            <Button variant="outline" size="sm" onClick={addGroup} className="h-8">
              <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar outro grupo de complementos
            </Button>
          </div>
        </>
      )}
    </div>
  );
}