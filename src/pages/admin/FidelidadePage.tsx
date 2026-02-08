import { useState } from "react";
import { usePhase4 } from "@/contexts/Phase4Context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Heart, Gift, Star, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function FidelidadePage() {
  const { loyaltyConfig, updateLoyaltyConfig, loyaltyCustomers, addLoyaltyPoints, redeemPoints } = usePhase4();
  const { toast } = useToast();
  const [configOpen, setConfigOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState<string | null>(null);
  const [redeemQty, setRedeemQty] = useState(0);
  const [configForm, setConfigForm] = useState(loyaltyConfig);

  const totalPoints = loyaltyCustomers.reduce((sum, c) => sum + c.points, 0);
  const totalCustomers = loyaltyCustomers.length;

  const handleSaveConfig = () => {
    updateLoyaltyConfig(configForm);
    setConfigOpen(false);
    toast({ title: "Configuração de fidelidade atualizada!" });
  };

  const handleRedeem = (customerId: string) => {
    if (redeemQty < loyaltyConfig.redeemPointsMin) {
      toast({ title: `Mínimo de ${loyaltyConfig.redeemPointsMin} pontos para resgate`, variant: "destructive" });
      return;
    }
    const customer = loyaltyCustomers.find((c) => c.id === customerId);
    if (!customer || customer.points < redeemQty) {
      toast({ title: "Pontos insuficientes", variant: "destructive" });
      return;
    }
    redeemPoints(customerId, redeemQty);
    setRedeemOpen(null);
    setRedeemQty(0);
    toast({ title: `${redeemQty} pontos resgatados!` });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">❤️ Fidelidade</h1>
          <p className="text-muted-foreground">Programa de pontos e recompensas</p>
        </div>
        <Dialog open={configOpen} onOpenChange={setConfigOpen}>
          <DialogTrigger asChild>
            <Button variant="outline"><Settings className="mr-2 h-4 w-4" />Configurar</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Configurar Programa</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="flex items-center justify-between">
                <Label>Programa ativo</Label>
                <Switch checked={configForm.active} onCheckedChange={(v) => setConfigForm({ ...configForm, active: v })} />
              </div>
              <div className="grid gap-2">
                <Label>Pontos por R$ gasto</Label>
                <Input type="number" value={configForm.pointsPerReal} onChange={(e) => setConfigForm({ ...configForm, pointsPerReal: Number(e.target.value) })} />
              </div>
              <div className="grid gap-2">
                <Label>Mínimo de pontos para resgate</Label>
                <Input type="number" value={configForm.redeemPointsMin} onChange={(e) => setConfigForm({ ...configForm, redeemPointsMin: Number(e.target.value) })} />
              </div>
              <div className="grid gap-2">
                <Label>Valor do resgate (R$) por {configForm.redeemPointsMin} pontos</Label>
                <Input type="number" value={configForm.redeemValue} onChange={(e) => setConfigForm({ ...configForm, redeemValue: Number(e.target.value) })} />
              </div>
              <Button onClick={handleSaveConfig}>Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Status</CardTitle></CardHeader>
          <CardContent>
            <Badge variant={loyaltyConfig.active ? "default" : "secondary"} className="text-base">
              {loyaltyConfig.active ? "✅ Ativo" : "⏸️ Inativo"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Clientes</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">{totalCustomers}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total de Pontos</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display text-primary">{totalPoints.toLocaleString("pt-BR")}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Regra</CardTitle></CardHeader>
          <CardContent><div className="text-sm font-medium">{loyaltyConfig.pointsPerReal}pt/R$1 • {loyaltyConfig.redeemPointsMin}pts = R${loyaltyConfig.redeemValue}</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="font-display">Clientes Fidelidade</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead className="text-center">Pontos</TableHead>
                <TableHead className="text-center">Pedidos</TableHead>
                <TableHead className="text-right">Total Gasto</TableHead>
                <TableHead className="text-center">Último Pedido</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loyaltyCustomers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell className="text-muted-foreground">{customer.phone}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="font-mono">
                      <Star className="mr-1 h-3 w-3 text-warning" />{customer.points}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">{customer.totalOrders}</TableCell>
                  <TableCell className="text-right font-medium">R$ {customer.totalSpent.toFixed(2)}</TableCell>
                  <TableCell className="text-center text-muted-foreground text-sm">
                    {customer.lastOrder ? new Date(customer.lastOrder).toLocaleDateString("pt-BR") : "-"}
                  </TableCell>
                  <TableCell>
                    <Dialog open={redeemOpen === customer.id} onOpenChange={(v) => { setRedeemOpen(v ? customer.id : null); setRedeemQty(0); }}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" disabled={customer.points < loyaltyConfig.redeemPointsMin}>
                          <Gift className="mr-1 h-3 w-3" />Resgatar
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Resgatar Pontos - {customer.name}</DialogTitle></DialogHeader>
                        <div className="grid gap-4 py-4">
                          <p className="text-muted-foreground">Pontos disponíveis: <strong>{customer.points}</strong></p>
                          <div className="grid gap-2">
                            <Label>Quantidade de pontos</Label>
                            <Input type="number" value={redeemQty} onChange={(e) => setRedeemQty(Number(e.target.value))} max={customer.points} />
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Valor do resgate: <strong>R$ {((redeemQty / loyaltyConfig.redeemPointsMin) * loyaltyConfig.redeemValue).toFixed(2)}</strong>
                          </p>
                          <Button onClick={() => handleRedeem(customer.id)}>Confirmar Resgate</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
