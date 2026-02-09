import { useState } from "react";
import { usePhase4 } from "@/contexts/Phase4Context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  MessageSquare,
  Printer,
  Webhook,
  Settings,
  ExternalLink,
  Zap,
  Search,
  Unplug,
  TestTube,
  Wifi,
  WifiOff,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useThermalPrinter } from "@/hooks/useThermalPrinter";

const INTEGRATION_ICONS: Record<string, typeof MessageSquare> = {
  whatsapp: MessageSquare,
  impressora: Printer,
  webhook: Webhook,
};

export default function IntegracoesPage() {
  const { integrations, toggleIntegration, updateIntegrationConfig } = usePhase4();
  const { toast } = useToast();
  const printer = useThermalPrinter();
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

  const handlePrinterConnect = async () => {
    await printer.connect();
    if (printer.connected) {
      toast({ title: "Impressora conectada!" });
    }
  };

  const handlePrinterDisconnect = async () => {
    await printer.disconnect();
    toast({ title: "Impressora desconectada" });
  };

  const handlePrinterTest = async () => {
    const success = await printer.printTest();
    if (success) {
      toast({ title: "Página de teste enviada!" });
    } else {
      toast({ title: "Erro ao imprimir teste", variant: "destructive" });
    }
  };

  // Filter out the "impressora" integration from the generic list since we have a dedicated section
  const filteredIntegrations = integrations.filter((i) => i.type !== "impressora");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">🔌 Integrações</h1>
        <p className="text-muted-foreground">Impressora térmica, WhatsApp e webhooks</p>
      </div>

      {/* Thermal Printer Section */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
              <Printer className="h-7 w-7 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <CardTitle className="font-display">Impressora Térmica</CardTitle>
                {printer.connected ? (
                  <Badge className="gap-1">
                    <Wifi className="h-3 w-3" />
                    Conectada
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="gap-1">
                    <WifiOff className="h-3 w-3" />
                    Desconectada
                  </Badge>
                )}
              </div>
              <CardDescription>
                Conecte uma impressora térmica USB/Serial para imprimir pedidos automaticamente (ESC/POS)
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          {!printer.isSupported ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm font-medium text-destructive">Web Serial API não suportada</p>
              <p className="text-xs text-muted-foreground mt-1">
                Use o Google Chrome ou Microsoft Edge para conectar impressoras térmicas.
              </p>
            </div>
          ) : printer.connected ? (
            <>
              {/* Connected state */}
              <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{printer.printerInfo?.name || "Impressora Serial"}</p>
                  <p className="text-xs text-muted-foreground">
                    {printer.printerInfo?.vendorId
                      ? `Vendor: 0x${printer.printerInfo.vendorId.toString(16).toUpperCase()} | Product: 0x${(printer.printerInfo.productId || 0).toString(16).toUpperCase()}`
                      : "Conectada via porta serial"}
                  </p>
                </div>
                <div className="h-3 w-3 rounded-full bg-primary animate-pulse" />
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handlePrinterTest}>
                  <TestTube className="mr-1.5 h-4 w-4" />
                  Imprimir Teste
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={handlePrinterDisconnect}
                >
                  <Unplug className="mr-1.5 h-4 w-4" />
                  Desconectar
                </Button>
              </div>
            </>
          ) : (
            <>
              {/* Disconnected state */}
              <div className="rounded-lg border border-dashed p-6 text-center space-y-3">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                  <Printer className="h-8 w-8 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Nenhuma impressora conectada</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Clique no botão abaixo para procurar e conectar uma impressora térmica USB
                  </p>
                </div>
                <Button
                  onClick={handlePrinterConnect}
                  disabled={printer.connecting}
                  className="mx-auto"
                >
                  {printer.connecting ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      Procurando...
                    </>
                  ) : (
                    <>
                      <Search className="mr-2 h-4 w-4" />
                      Procurar Impressora
                    </>
                  )}
                </Button>
              </div>

              <div className="rounded-lg bg-muted/50 p-3 space-y-1.5">
                <p className="text-xs font-medium">Como conectar:</p>
                <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Conecte a impressora térmica via cabo USB ao computador</li>
                  <li>Clique em "Procurar Impressora" acima</li>
                  <li>Selecione a impressora na janela do navegador</li>
                  <li>Pronto! Os pedidos serão impressos automaticamente</li>
                </ol>
              </div>
            </>
          )}

          {printer.error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-xs text-destructive">{printer.error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Other integrations */}
      <div className="grid gap-4">
        {filteredIntegrations.map((integration) => {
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
      {filteredIntegrations.map((integration) => (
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
