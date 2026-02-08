import { useState } from "react";
import { usePhase4 } from "@/contexts/Phase4Context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageSquare, Printer, Webhook, Settings, ExternalLink, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const INTEGRATION_ICONS: Record<string, typeof MessageSquare> = {
  whatsapp: MessageSquare,
  impressora: Printer,
  webhook: Webhook,
};

export default function IntegracoesPage() {
  const { integrations, toggleIntegration, updateIntegrationConfig } = usePhase4();
  const { toast } = useToast();
  const [configOpen, setConfigOpen] = useState<string | null>(null);
  const [configForm, setConfigForm] = useState<Record<string, string>>({});

  const [zapierUrl, setZapierUrl] = useState("");
  const [zapierLoading, setZapierLoading] = useState(false);

  const openConfig = (id: string) => {
    const integration = integrations.find((i) => i.id === id);
    if (integration) {
      setConfigForm({ ...integration.config });
      setConfigOpen(id);
    }
  };

  const saveConfig = (id: string) => {
    updateIntegrationConfig(id, configForm);
    setConfigOpen(null);
    toast({ title: "Configuração salva!" });
  };

  const configLabels: Record<string, Record<string, string>> = {
    whatsapp: { phone: "Número WhatsApp", apiKey: "API Key" },
    impressora: { ip: "Endereço IP", port: "Porta" },
    webhook: { url: "URL do Webhook", secret: "Chave Secreta" },
  };

  const testZapier = async () => {
    if (!zapierUrl) {
      toast({ title: "Insira a URL do webhook", variant: "destructive" });
      return;
    }
    setZapierLoading(true);
    try {
      await fetch(zapierUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        mode: "no-cors",
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          triggered_from: window.location.origin,
          event: "test_connection",
          store: "Burger & Pizza Delivery",
        }),
      });
      toast({ title: "Requisição enviada!", description: "Verifique o histórico do seu Zap para confirmar." });
    } catch {
      toast({ title: "Erro ao enviar", variant: "destructive" });
    } finally {
      setZapierLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">🔌 Integrações</h1>
        <p className="text-muted-foreground">WhatsApp, impressora e webhooks</p>
      </div>

      <div className="grid gap-4">
        {integrations.map((integration) => {
          const Icon = INTEGRATION_ICONS[integration.type] || Webhook;
          return (
            <Card key={integration.id}>
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
                    <Icon className="h-7 w-7 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-lg">{integration.name}</span>
                      <Badge variant={integration.enabled ? "default" : "secondary"}>
                        {integration.enabled ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{integration.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" onClick={() => openConfig(integration.id)}>
                    <Settings className="mr-1 h-4 w-4" />Configurar
                  </Button>
                  <Switch checked={integration.enabled} onCheckedChange={() => toggleIntegration(integration.id)} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Config dialogs */}
      {integrations.map((integration) => (
        <Dialog key={integration.id} open={configOpen === integration.id} onOpenChange={(v) => !v && setConfigOpen(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Configurar {integration.name}</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              {Object.entries(integration.config).map(([key]) => (
                <div key={key} className="grid gap-2">
                  <Label>{configLabels[integration.type]?.[key] || key}</Label>
                  <Input
                    value={configForm[key] || ""}
                    onChange={(e) => setConfigForm({ ...configForm, [key]: e.target.value })}
                    placeholder={`Digite ${configLabels[integration.type]?.[key] || key}`}
                    type={key.toLowerCase().includes("key") || key.toLowerCase().includes("secret") ? "password" : "text"}
                  />
                </div>
              ))}
              <Button onClick={() => saveConfig(integration.id)}>Salvar Configuração</Button>
            </div>
          </DialogContent>
        </Dialog>
      ))}

      {/* Zapier Integration */}
      <Card className="border-dashed">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-warning/10">
              <Zap className="h-7 w-7 text-warning" />
            </div>
            <div>
              <CardTitle className="font-display">Zapier</CardTitle>
              <CardDescription>Conecte a automações externas via Zapier Webhooks</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>URL do Webhook Zapier</Label>
            <Input placeholder="https://hooks.zapier.com/hooks/catch/..." value={zapierUrl} onChange={(e) => setZapierUrl(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button onClick={testZapier} disabled={zapierLoading} variant="outline">
              {zapierLoading ? "Enviando..." : "Testar Conexão"}
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href="https://zapier.com/apps/webhook" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1 h-3 w-3" />Como criar um Zap
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
