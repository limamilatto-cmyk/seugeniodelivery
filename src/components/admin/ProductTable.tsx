import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Pencil, Trash2, Star } from "lucide-react";
import { ProductEmoji } from "@/lib/productPlaceholder";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  category_name?: string;
  promotional_tag?: string | null;
  is_featured?: boolean;
}

interface Category {
  id: string;
  name: string;
}

interface ProductTableProps {
  products: Product[];
  categories?: Category[];
  onEdit: (p: Product) => void;
  onDelete: (id: string) => void;
  onToggleActive: (p: Product) => void;
  onChangeCategory?: (productId: string, categoryId: string | null) => void;
  onToggleFeatured?: (p: Product) => void;
}

export function ProductTable({
  products,
  categories = [],
  onEdit,
  onDelete,
  onToggleActive,
  onChangeCategory,
  onToggleFeatured,
}: ProductTableProps) {
  if (products.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Nenhum produto encontrado.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">Imagem</TableHead>
          <TableHead>Nome</TableHead>
          <TableHead>Categoria</TableHead>
          <TableHead className="text-right">Preço</TableHead>
          <TableHead className="text-center">Destaque</TableHead>
          <TableHead className="text-center">No Cardápio</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((p) => (
          <TableRow key={p.id} className={!p.is_active ? "opacity-50" : ""}>
            <TableCell>
              <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  <ProductEmoji emoji={p.emoji} className="text-xl" imgClassName="h-8 w-8 object-contain" />
                )}
              </div>
            </TableCell>
            <TableCell>
              <div>
                <div className="font-medium flex items-center gap-2">
                  {p.name}
                  {p.promotional_tag && (
                    <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                      {p.promotional_tag}
                    </span>
                  )}
                </div>
                {p.description && (
                  <p className="text-sm text-muted-foreground line-clamp-1 max-w-md">
                    {p.description}
                  </p>
                )}
              </div>
            </TableCell>
            <TableCell>
              {onChangeCategory && categories.length > 0 ? (
                <Select
                  value={p.category_id || "none"}
                  onValueChange={(v) => onChangeCategory(p.id, v === "none" ? null : v)}
                >
                  <SelectTrigger className="h-8 w-[160px] text-xs">
                    <SelectValue placeholder="Sem categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem categoria</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span className="text-sm">{p.category_name || "—"}</span>
              )}
            </TableCell>
            <TableCell className="text-right font-medium">
              R$ {p.price.toFixed(2)}
            </TableCell>
            <TableCell className="text-center">
              {onToggleFeatured ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className={p.is_featured ? "text-warning" : "text-muted-foreground"}
                  onClick={() => onToggleFeatured(p)}
                >
                  <Star className="h-4 w-4" fill={p.is_featured ? "currentColor" : "none"} />
                </Button>
              ) : (
                p.is_featured && <span className="text-xs">⭐</span>
              )}
            </TableCell>
            <TableCell className="text-center">
              <Switch
                checked={p.is_active}
                onCheckedChange={() => onToggleActive(p)}
                aria-label="Disponível no cardápio"
              />
            </TableCell>
            <TableCell className="text-right">
              <div className="flex items-center justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onEdit(p)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onDelete(p.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
