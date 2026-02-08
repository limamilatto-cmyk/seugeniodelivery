import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import type { CurrentStore } from "@/hooks/useCurrentStore";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  is_active: boolean;
  category_id: string | null;
  category_name?: string;
}

interface Category {
  id: string;
  name: string;
}

export default function ProdutosPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  // Form state
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formEmoji, setFormEmoji] = useState("🍽️");
  const [formActive, setFormActive] = useState(true);
  const [formCategoryId, setFormCategoryId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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

  const openNew = () => {
    setEditing(null);
    setFormName("");
    setFormDesc("");
    setFormPrice("");
    setFormEmoji("🍽️");
    setFormActive(true);
    setFormCategoryId(null);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setFormName(p.name);
    setFormDesc(p.description || "");
    setFormPrice(p.price.toString());
    setFormEmoji(p.emoji || "🍽️");
    setFormActive(p.is_active);
    setFormCategoryId(p.category_id);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formPrice) return;
    setSaving(true);

    const data = {
      store_id: store.id,
      name: formName.trim(),
      description: formDesc.trim() || null,
      price: parseFloat(formPrice),
      emoji: formEmoji || "🍽️",
      is_active: formActive,
      category_id: formCategoryId,
    };

    if (editing) {
      const { error } = await supabase.from("store_products").update(data).eq("id", editing.id);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Produto atualizado!" });
      }
    } else {
      const { error } = await supabase.from("store_products").insert(data);
      if (error) {
        toast({ title: "Erro ao criar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Produto criado!" });
      }
    }

    setSaving(false);
    setDialogOpen(false);
    fetchData();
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
          <p className="text-muted-foreground">Gerencie seu cardápio</p>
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <Card key={p.id} className={`overflow-hidden ${!p.is_active ? "opacity-50" : ""}`}>
              <div className="aspect-video bg-muted flex items-center justify-center">
                <span className="text-4xl">{p.emoji || "🍽️"}</span>
              </div>
              <CardContent className="p-4 space-y-1">
                <div className="text-xs text-muted-foreground">{p.category_name || "Sem categoria"}</div>
                <div className="font-medium">{p.name}</div>
                <div className="font-display font-bold text-primary">R$ {p.price.toFixed(2)}</div>
                <div className="flex items-center gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                    <Pencil className="h-3 w-3 mr-1" /> Editar
                  </Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(p.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Product Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Produto" : "Novo Produto"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Nome do produto" />
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Input value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Descrição breve" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Preço (R$)</Label>
                <Input type="number" step="0.01" value={formPrice} onChange={(e) => setFormPrice(e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label>Emoji</Label>
                <Input value={formEmoji} onChange={(e) => setFormEmoji(e.target.value)} placeholder="🍽️" />
              </div>
            </div>
            {categories.length > 0 && (
              <div className="space-y-2">
                <Label>Categoria</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={formCategoryId || ""}
                  onChange={(e) => setFormCategoryId(e.target.value || null)}
                >
                  <option value="">Sem categoria</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Switch checked={formActive} onCheckedChange={setFormActive} />
              <Label>Produto ativo</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !formName.trim() || !formPrice}>
              {saving ? "Salvando..." : editing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
