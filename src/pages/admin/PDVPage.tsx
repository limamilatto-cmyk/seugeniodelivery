import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const mockProducts = [
  { id: 1, name: "X-Burger", price: 25.9, category: "Hambúrgueres" },
  { id: 2, name: "X-Salada", price: 28.9, category: "Hambúrgueres" },
  { id: 3, name: "Coca-Cola 350ml", price: 6.0, category: "Bebidas" },
  { id: 4, name: "Batata Frita G", price: 18.0, category: "Acompanhamentos" },
];

export default function PDVPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">PDV</h1>
          <p className="text-muted-foreground">Ponto de venda rápido</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar produto..." className="pl-10" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {mockProducts.map((p) => (
              <Card key={p.id} className="cursor-pointer transition-shadow hover:shadow-md">
                <CardContent className="p-4">
                  <div className="text-xs text-muted-foreground">{p.category}</div>
                  <div className="font-medium">{p.name}</div>
                  <div className="font-display font-bold text-primary">R$ {p.price.toFixed(2)}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" /> Venda Atual
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Nenhum item adicionado</p>
            <div className="border-t pt-4">
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>R$ 0,00</span>
              </div>
            </div>
            <Button className="w-full" size="lg">Finalizar Venda</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
