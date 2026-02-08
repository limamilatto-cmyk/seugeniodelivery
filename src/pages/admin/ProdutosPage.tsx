import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

const mockProducts = [
  { id: 1, name: "X-Burger", price: 25.9, category: "Hambúrgueres", active: true },
  { id: 2, name: "X-Salada", price: 28.9, category: "Hambúrgueres", active: true },
  { id: 3, name: "Coca-Cola 350ml", price: 6.0, category: "Bebidas", active: true },
  { id: 4, name: "Batata Frita G", price: 18.0, category: "Acompanhamentos", active: false },
];

export default function ProdutosPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Produtos</h1>
          <p className="text-muted-foreground">Gerencie seu cardápio</p>
        </div>
        <Button><Plus className="mr-2 h-4 w-4" /> Novo Produto</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {mockProducts.map((p) => (
          <Card key={p.id} className="overflow-hidden">
            <div className="aspect-video bg-muted flex items-center justify-center">
              <span className="text-4xl">🍔</span>
            </div>
            <CardContent className="p-4 space-y-1">
              <div className="text-xs text-muted-foreground">{p.category}</div>
              <div className="font-medium">{p.name}</div>
              <div className="font-display font-bold text-primary">R$ {p.price.toFixed(2)}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
