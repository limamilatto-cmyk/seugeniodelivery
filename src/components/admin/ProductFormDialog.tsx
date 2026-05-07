import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Upload, X, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
  is_active: boolean;
  category_id: string | null;
  promotional_tag?: string | null;
  print_role?: string | null;
  is_featured?: boolean;
}

interface Category {
  id: string;
  name: string;
}

interface Addon {
  id?: string;
  name: string;
  price: number;
  is_charged: boolean;
  is_active: boolean;
  max_items: number;
  _isNew?: boolean;
  _deleted?: boolean;
}

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Product | null;
  categories: Category[];
  storeId: string;
  onSaved: () => void;
}

const PROMOTIONAL_TAGS = [
  { value: "", label: "Sem tag" },
  { value: "novo", label: "🆕 Novo" },
  { value: "promocao", label: "🔥 Promoção" },
  { value: "mais_vendido", label: "⭐ Mais Vendido" },
  { value: "vegano", label: "🌱 Vegano" },
  { value: "sem_gluten", label: "🚫 Sem Glúten" },
];

export default function ProductFormDialog({
  open,
  onOpenChange,
  editing,
  categories,
  storeId,
  onSaved,
}: ProductFormDialogProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formActive, setFormActive] = useState(true);
  const [formFeatured, setFormFeatured] = useState(false);
  const [formCategoryId, setFormCategoryId] = useState<string>("none");
  const [formTag, setFormTag] = useState("");
  const [formPrintRole, setFormPrintRole] = useState<string>("kitchen");
  const [formImageUrl, setFormImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Addons state
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loadingAddons, setLoadingAddons] = useState(false);

  // Populate form when dialog opens or editing changes
  useEffect(() => {
    if (open) {
      if (editing) {
        setFormName(editing.name);
        setFormDesc(editing.description || "");
        setFormPrice(editing.price.toString());
        setFormActive(editing.is_active);
        setFormFeatured(editing.is_featured ?? false);
        setFormCategoryId(editing.category_id || "none");
        setFormTag(editing.promotional_tag || "");
        setFormPrintRole(editing.print_role || "kitchen");
        setFormImageUrl(editing.image_url || null);
        fetchAddons(editing.id);
      } else {
        setFormName("");
        setFormDesc("");
        setFormPrice("");
        setFormActive(true);
        setFormFeatured(false);
        setFormCategoryId("none");
        setFormTag("");
        setFormPrintRole("kitchen");
        setFormImageUrl(null);
        setAddons([]);
      }
    }
  }, [open, editing]);

  const fetchAddons = async (productId: string) => {
    setLoadingAddons(true);
    const { data, error } = await supabase
      .from("store_product_addons")
      .select("*")
      .eq("product_id", productId)
      .order("created_at");

    if (data) {
      setAddons(
        data.map((a: any) => ({
          id: a.id,
          name: a.name,
          price: a.price,
          is_charged: a.is_charged,
          is_active: a.is_active,
          max_items: a.max_items ?? 0,
        }))
      );
    }
    setLoadingAddons(false);
  };

  const addNewAddon = () => {
    setAddons((prev) => [
      ...prev,
      { name: "", price: 0, is_charged: true, is_active: true, max_items: 0, _isNew: true },
    ]);
  };

  const updateAddon = (index: number, field: keyof Addon, value: any) => {
    setAddons((prev) =>
      prev.map((a, i) => (i === index ? { ...a, [field]: value } : a))
    );
  };

  const removeAddon = (index: number) => {
    setAddons((prev) => {
      const addon = prev[index];
      if (addon.id) {
        // Mark existing addon as deleted
        return prev.map((a, i) => (i === index ? { ...a, _deleted: true } : a));
      }
      // Remove new addon entirely
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast({ title: "Formato inválido", description: "Use PNG, JPEG ou WebP", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Arquivo muito grande", description: "Máximo 5MB", variant: "destructive" });
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop();
    const filePath = `${storeId}/${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage.from("product-images").upload(filePath, file);
    if (error) {
      toast({ title: "Erro no upload", description: error.message, variant: "destructive" });
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(filePath);
    setFormImageUrl(urlData.publicUrl);
    setUploading(false);
  };

  const removeImage = () => {
    setFormImageUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const saveAddons = async (productId: string) => {
    const visibleAddons = addons.filter((a) => a.name.trim());

    // Delete removed addons
    const toDelete = visibleAddons.filter((a) => a._deleted && a.id);
    for (const addon of toDelete) {
      await supabase.from("store_product_addons").delete().eq("id", addon.id!);
    }

    // Insert new addons
    const toInsert = visibleAddons.filter((a) => a._isNew && !a._deleted);
    if (toInsert.length > 0) {
      await supabase.from("store_product_addons").insert(
        toInsert.map((a) => ({
          product_id: productId,
          store_id: storeId,
          name: a.name.trim(),
          price: a.is_charged ? a.price : 0,
          is_charged: a.is_charged,
          is_active: a.is_active,
          max_items: a.max_items,
        }))
      );
    }

    // Update existing addons
    const toUpdate = visibleAddons.filter((a) => a.id && !a._isNew && !a._deleted);
    for (const addon of toUpdate) {
      await supabase
        .from("store_product_addons")
        .update({
          name: addon.name.trim(),
          price: addon.is_charged ? addon.price : 0,
          is_charged: addon.is_charged,
          is_active: addon.is_active,
          max_items: addon.max_items,
        })
        .eq("id", addon.id!);
    }
  };

  const handleSave = async () => {
    if (!formName.trim() || !formPrice) return;
    setSaving(true);

    const data = {
      store_id: storeId,
      name: formName.trim(),
      description: formDesc.trim() || null,
      price: parseFloat(formPrice),
      emoji: "🍽️" as string,
      is_active: formActive,
      is_featured: formFeatured,
      category_id: formCategoryId === "none" ? null : formCategoryId,
      promotional_tag: formTag || null,
      print_role: formPrintRole,
      image_url: formImageUrl,
    };

    let productId = editing?.id;

    if (editing) {
      const { error } = await supabase.from("store_products").update(data).eq("id", editing.id);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      toast({ title: "Produto atualizado!" });
    } else {
      const { data: inserted, error } = await supabase
        .from("store_products")
        .insert([data])
        .select("id")
        .single();
      if (error) {
        toast({ title: "Erro ao criar", description: error.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      productId = inserted.id;
      toast({ title: "Produto criado!" });
    }

    // Save addons
    if (productId) {
      await saveAddons(productId);
    }

    setSaving(false);
    onOpenChange(false);
    onSaved();
  };

  const visibleAddons = addons.filter((a) => !a._deleted);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {editing ? "Editar Produto" : "Novo Produto"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Nome */}
          <div className="space-y-1.5">
            <Label className="font-semibold">Nome *</Label>
            <Input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Nome do produto"
            />
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <Label className="font-semibold">Descrição</Label>
            <Textarea
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Descrição do produto"
              rows={3}
            />
          </div>

          {/* Preço + Categoria */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="font-semibold">Preço *</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="font-semibold">Categoria</Label>
              <Select value={formCategoryId} onValueChange={setFormCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem categoria</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Imagem do Produto */}
          <div className="space-y-1.5">
            <Label className="font-semibold">Imagem do Produto</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleImageUpload}
            />
            {formImageUrl ? (
              <div className="relative rounded-lg border border-border overflow-hidden">
                <img
                  src={formImageUrl}
                  alt="Preview"
                  className="w-full h-40 object-cover"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 rounded-full bg-background/80 backdrop-blur-sm p-1.5 hover:bg-destructive hover:text-destructive-foreground transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="w-full rounded-lg border-2 border-dashed border-border py-8 flex flex-col items-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
              >
                {uploading ? (
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                ) : (
                  <>
                    <Upload className="h-8 w-8" />
                    <span className="text-sm font-medium">Clique para enviar uma imagem</span>
                    <span className="text-xs">PNG, JPEG ou WebP (máx. 5MB)</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Roteamento de Impressão */}
          <div className="space-y-1.5">
            <Label className="font-semibold">Destino de Impressão (Roteamento)</Label>
            <Select value={formPrintRole} onValueChange={setFormPrintRole}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="kitchen">Cozinha (Pratos/Pizzas)</SelectItem>
                <SelectItem value="bar">Bar (Bebidas/Drinks)</SelectItem>
                <SelectItem value="all">Geral (Imprime em todas)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tag Promocional */}
          <div className="space-y-1.5">
            <Label className="font-semibold">Tag Promocional</Label>
            <Select value={formTag} onValueChange={setFormTag}>
              <SelectTrigger>
                <SelectValue placeholder="Sem tag" />
              </SelectTrigger>
              <SelectContent>
                {PROMOTIONAL_TAGS.map((tag) => (
                  <SelectItem key={tag.value || "none"} value={tag.value || "none"}>
                    {tag.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Adicionais */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="font-semibold">Adicionais</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addNewAddon}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Adicionar
              </Button>
            </div>

            {loadingAddons ? (
              <div className="flex justify-center py-4">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            ) : visibleAddons.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-3 rounded-lg border border-dashed border-border">
                Nenhum adicional cadastrado
              </p>
            ) : (
              <div className="space-y-3">
                {addons.map((addon, index) => {
                  if (addon._deleted) return null;
                  return (
                    <div
                      key={addon.id || `new-${index}`}
                      className="rounded-lg border border-border p-3 space-y-3"
                    >
                      <div className="flex items-start gap-2">
                        <div className="flex-1 space-y-1.5">
                          <Input
                            value={addon.name}
                            onChange={(e) => updateAddon(index, "name", e.target.value)}
                            placeholder="Nome do adicional"
                            className="h-9"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-destructive hover:text-destructive shrink-0"
                          onClick={() => removeAddon(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={addon.is_charged}
                            onCheckedChange={(val) => updateAddon(index, "is_charged", val)}
                          />
                          <span className="text-sm text-muted-foreground">Cobrar</span>
                        </div>

                        {addon.is_charged && (
                          <div className="flex items-center gap-1.5 flex-1 min-w-[120px]">
                            <span className="text-sm text-muted-foreground">R$</span>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={addon.price}
                              onChange={(e) =>
                                updateAddon(index, "price", parseFloat(e.target.value) || 0)
                              }
                              placeholder="0.00"
                              className="h-9"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground whitespace-nowrap">Limite por pedido</span>
                        <Input
                          type="number"
                          min="0"
                          value={addon.max_items}
                          onChange={(e) =>
                            updateAddon(index, "max_items", parseInt(e.target.value) || 0)
                          }
                          placeholder="0"
                          className="h-9 w-20"
                        />
                        <span className="text-xs text-muted-foreground">(0 = ilimitado)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Switches */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Switch checked={formActive} onCheckedChange={setFormActive} />
              <Label className="font-medium">Disponível</Label>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={formFeatured} onCheckedChange={setFormFeatured} />
              <Label className="font-medium">Destaque</Label>
            </div>
          </div>

          {/* Botões */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              className="flex-1"
              onClick={handleSave}
              disabled={saving || !formName.trim() || !formPrice}
            >
              {saving ? "Salvando..." : editing ? "Salvar" : "Criar Produto"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
