import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const mockOrders = [
  { id: "#001", customer: "João Silva", total: "R$ 52,80", status: "Novo", time: "2 min" },
  { id: "#002", customer: "Maria Santos", total: "R$ 34,90", status: "Preparando", time: "10 min" },
  { id: "#003", customer: "Pedro Lima", total: "R$ 78,00", status: "Saiu para entrega", time: "25 min" },
  { id: "#004", customer: "Ana Costa", total: "R$ 22,90", status: "Entregue", time: "45 min" },
];

const statusColors: Record<string, string> = {
  "Novo": "bg-info text-info-foreground",
  "Preparando": "bg-warning text-warning-foreground",
  "Saiu para entrega": "bg-primary text-primary-foreground",
  "Entregue": "bg-success text-success-foreground",
};

export default function PedidosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Pedidos</h1>
        <p className="text-muted-foreground">Gestão de pedidos em tempo real</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {["Novo", "Preparando", "Saiu para entrega", "Entregue"].map((status) => (
          <Card key={status}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                <Badge className={statusColors[status]}>{status}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {mockOrders.filter((o) => o.status === status).map((order) => (
                <div key={order.id} className="rounded-lg border p-3 space-y-1">
                  <div className="flex justify-between text-sm font-medium">
                    <span>{order.id}</span>
                    <span className="text-muted-foreground">{order.time}</span>
                  </div>
                  <div className="text-sm">{order.customer}</div>
                  <div className="font-display font-bold text-primary">{order.total}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
