import { Card, CardContent } from "@/components/ui/card";

interface ProductStatsProps {
  total: number;
  available: number;
  unavailable: number;
  featured: number;
}

export function ProductStats({ total, available, unavailable, featured }: ProductStatsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="border-l-4 border-l-primary">
        <CardContent className="p-4 text-center">
          <p className="text-sm text-muted-foreground">Todos</p>
          <p className="text-3xl font-bold">{total}</p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-l-green-500">
        <CardContent className="p-4 text-center">
          <p className="text-sm text-muted-foreground">Disponíveis</p>
          <p className="text-3xl font-bold text-green-600">{available}</p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-l-red-500">
        <CardContent className="p-4 text-center">
          <p className="text-sm text-muted-foreground">Indisponíveis</p>
          <p className="text-3xl font-bold text-red-500">{unavailable}</p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-l-yellow-500">
        <CardContent className="p-4 text-center">
          <p className="text-sm text-muted-foreground">Destaques</p>
          <p className="text-3xl font-bold">{featured}</p>
        </CardContent>
      </Card>
    </div>
  );
}
