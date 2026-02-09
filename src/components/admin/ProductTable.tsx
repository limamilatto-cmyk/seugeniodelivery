import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Pencil, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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

interface ProductTableProps {
  products: Product[];
  onEdit: (p: Product) => void;
  onDelete: (id: string) => void;
  onToggleActive: (p: Product) => void;
}

export function ProductTable({ products, onEdit, onDelete, onToggleActive }: ProductTableProps) {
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
                  <span className="text-xl">{p.emoji || "🍽️"}</span>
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
                  {p.is_featured && <span className="text-xs">⭐</span>}
                </div>
                {p.description && (
                  <p className="text-sm text-muted-foreground line-clamp-1 max-w-md">
                    {p.description}
                  </p>
                )}
              </div>
            </TableCell>
            <TableCell>
              <span className="text-sm">{p.category_name || "—"}</span>
            </TableCell>
            <TableCell className="text-right font-medium">
              R$ {p.price.toFixed(2)}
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
