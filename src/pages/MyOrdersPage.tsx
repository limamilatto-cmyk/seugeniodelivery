import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Clock,
  ChefHat,
  Truck,
  PackageCheck,
  XCircle,
  ShoppingBag,
  Home,
  Eye,
} from "lucide-react";
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/types/delivery";
import type { OrderStatus } from "@/types/delivery";

const STATUS_ICONS: Record<string, React.ReactNode> = {
  novo: <Clock className="h-4 w-4" />,
  preparando: <ChefHat className="h-4 w-4" />,
  saiu_entrega: <Truck className="h-4 w-4" />,
  entregue: <PackageCheck className="h-4 w-4" />,
  cancelado: <XCircle className="h-4 w-4" />,
};

export default function MyOrdersPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  // For now, show a message since we don't track client identity without auth
  // In a full implementation, we'd use localStorage or customer phone to fetch orders

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/${slug}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="font-display text-lg font-bold">Meus Pedidos</span>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
            <h2 className="font-display text-xl font-bold">Histórico de Pedidos</h2>
            <p className="text-muted-foreground">
              Use o link de acompanhamento enviado após cada pedido para verificar o status.
            </p>
            <Button onClick={() => navigate(`/${slug}`)}>
              <Home className="mr-2 h-4 w-4" /> Voltar ao Cardápio
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
