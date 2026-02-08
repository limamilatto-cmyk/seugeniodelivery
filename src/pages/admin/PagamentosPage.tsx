import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useStore } from "@/contexts/StoreContext";
import type { PaymentMethod } from "@/types/delivery";

export default function PagamentosPage() {
  const { paymentMethods, togglePaymentMethod, updatePaymentMethodFee } = useStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Pagamentos</h1>
        <p className="text-muted-foreground">Configure as formas de pagamento aceitas</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {paymentMethods.map((pm) => (
          <Card key={pm.id} className={!pm.enabled ? "opacity-60" : ""}>
            <CardHeader className="pb-3">
              <CardTitle className="font-display flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{pm.icon}</span>
                  <span className="text-lg">{pm.name}</span>
                </div>
                <Switch checked={pm.enabled} onCheckedChange={() => togglePaymentMethod(pm.id)} />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Taxa (%)</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={pm.fee ?? 0}
                  onChange={(e) => updatePaymentMethodFee(pm.id, parseFloat(e.target.value) || 0)}
                  className="mt-1 w-32"
                  disabled={!pm.enabled}
                />
              </div>
              {pm.enabled && (
                <p className="text-xs text-muted-foreground mt-2">
                  {pm.fee && pm.fee > 0
                    ? `Taxa de ${pm.fee}% será aplicada em cada transação`
                    : "Sem taxa adicional"}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
