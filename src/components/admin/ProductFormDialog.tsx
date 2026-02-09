import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Upload, X, Image as ImageIcon } from "lucide-react";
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
  is_featured?: boolean;
}

interface Category {
  id: string;
  name: string;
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
  const [formImageUrl, setFormImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Reset form when dialog opens
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      if (editing) {
        setFormName(editing.name);
        setFormDesc(editing.description || "");
        setFormPrice(editing.price.toString());
        setFormActive(editing.is_active);
        setFormFeatured(editing.is_featured ?? false);
        setFormCategoryId(editing.category_id || "none");
        setFormTag(editing.promotional_tag || "");
        setFormImageUrl(editing.image_url || null);
      } else {
        setFormName("");
        setFormDesc("");
        setFormPrice("");
        setFormActive(true);
        setFormFeatured(false);
        setFormCategoryId("none");
        setFormTag("");
        setFormImageUrl(null);
      }
    }
    onOpenChange(isOpen);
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
      image_url: formImageUrl,
    };

    if (editing) {
      const { error } = await supabase.from("store_products").update(data).eq("id", editing.id);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Produto atualizado!" });
      }
    } else {
      const { error } = await supabase.from("store_products").insert([data]);
      if (error) {
        toast({ title: "Erro ao criar", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Produto criado!" });
      }
    }

    setSaving(false);
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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
