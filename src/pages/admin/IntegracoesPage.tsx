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
  CheckCircle2 } from
"lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useThermalPrinter } from "@/contexts/ThermalPrinterContext";

const INTEGRATION_ICONS: Record<string, typeof MessageSquare> = {
  whatsapp: MessageSquare,
  impressora: Printer,
  webhook: Webhook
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
    webhook: { url: "URL do Webhook", secret: "Chave Secreta" }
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
          store: "Burger & Pizza Delivery"
        })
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
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
              <Printer className="h-7 w-7 text-primary" />
            </div>
            <div>
              <CardTitle className="font-display">Impressora Térmica</CardTitle>
              <CardDescription>Configure sua impressora térmica para impressão de pedidos via USB/Serial</CardDescription>
            </div>
            <div className="ml-auto">
              <Badge variant={printer.connected ? "default" : "secondary"} className="gap-1.5">
                {printer.connected ? <><Wifi className="h-3 w-3" /> Conectada</> : <><WifiOff className="h-3 w-3" /> Desconectada</>}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {!printer.isSupported && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              Seu navegador não suporta Web Serial API. Use Chrome ou Edge para conectar impressoras térmicas.
            </div>
          )}

          {printer.isSupported && (
            <>
              {/* Checkboxes de opções */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="possui-impressora"
                    checked={printer.connected}
                    readOnly
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                  <Label htmlFor="possui-impressora" className="cursor-pointer text-sm">
                    Possui impressora conectada
                  </Label>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="impressao-automatica"
                    checked={printer.autoPrint}
                    onChange={(e) => printer.toggleAutoPrint(e.target.checked)}
                    disabled={!printer.connected}
                    className="h-4 w-4 rounded border-input accent-primary disabled:opacity-50"
                  />
                  <Label htmlFor="impressao-automatica" className={`cursor-pointer text-sm ${!printer.connected ? 'text-muted-foreground' : ''}`}>
                    Impressão automática ao receber pedido
                  </Label>
                </div>
              </div>

              {/* Impressoras disponíveis */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Impressoras</Label>
                {printer.connected && printer.printerInfo ? (
                  <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-4 py-3">
                    <Printer className="h-4 w-4 text-muted-foreground" />
                    <span className="flex-1 text-sm font-medium">{printer.printerInfo.name || "Impressora USB"}</span>
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma impressora conectada.</p>
                )}

                {printer.pairedPorts.length > 0 && !printer.connected && (
                  <div className="space-y-1.5 mt-2">
                    {printer.pairedPorts.map((p, i) => (
                      <button
                        key={`${p.vendorId}-${p.productId}-${i}`}
                        onClick={() => printer.connectToPairedPort(p)}
                        disabled={printer.connecting}
                        className="w-full flex items-center gap-2 rounded-lg border px-4 py-3 text-left text-sm transition-colors hover:bg-accent disabled:opacity-60"
                      >
                        <Printer className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1 font-medium">{p.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Ações */}
              <div className="flex flex-wrap gap-2">
                {!printer.connected ? (
                  <Button onClick={handlePrinterConnect} disabled={printer.connecting} variant="outline" size="sm">
                    {printer.connecting ? (
                      <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2" /> Conectando...</>
                    ) : (
                      <><Search className="mr-1.5 h-4 w-4" /> Parear impressora</>
                    )}
                  </Button>
                ) : (
                  <>
                    <Button onClick={handlePrinterTest} variant="outline" size="sm">
                      <TestTube className="mr-1.5 h-4 w-4" /> Imprimir teste
                    </Button>
                    <Button onClick={handlePrinterDisconnect} variant="outline" size="sm" className="text-destructive hover:text-destructive">
                      <Unplug className="mr-1.5 h-4 w-4" /> Desconectar
                    </Button>
                  </>
                )}
              </div>

              {printer.error && (
                <p className="text-xs text-destructive bg-destructive/10 rounded-md p-3">{printer.error}</p>
              )}
            </>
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
            </Card>);

        })}
      </div>

      {/* Config dialogs */}
      {filteredIntegrations.map((integration) =>
      <Dialog key={integration.id} open={configOpen === integration.id} onOpenChange={(v) => !v && setConfigOpen(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Configurar {integration.name}</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              {Object.entries(integration.config).map(([key]) =>
            <div key={key} className="grid gap-2">
                  <Label>{configLabels[integration.type]?.[key] || key}</Label>
                  <Input
                value={configForm[key] || ""}
                onChange={(e) => setConfigForm({ ...configForm, [key]: e.target.value })}
                placeholder={`Digite ${configLabels[integration.type]?.[key] || key}`}
                type={key.toLowerCase().includes("key") || key.toLowerCase().includes("secret") ? "password" : "text"} />

                </div>
            )}
              <Button onClick={() => saveConfig(integration.id)}>Salvar Configuração</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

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

      {/* Marketplace Integrations - Em breve */}
      <div>
        <h2 className="font-display text-xl font-bold mb-3">🛒 Marketplaces</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
          { name: "iFood", emoji: "🍔", color: "bg-red-500/10 text-red-500" },
          { name: "99Food", emoji: "🛵", color: "bg-yellow-500/10 text-yellow-600" },
          { name: "Rappi", emoji: "🧡", color: "bg-orange-500/10 text-orange-500" }].
          map((mp) =>
          <Card key={mp.name} className="border-dashed opacity-75">
              <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${mp.color}`}>
                  <span className="text-2xl">{mp.emoji}</span>
                </div>
                <div>
                  <span className="font-display font-bold text-lg">{mp.name}</span>
                  <Badge variant="outline" className="ml-2 text-[10px]">Em breve</Badge>
                </div>
                <p className="text-xs text-muted-foreground">Integração com {mp.name} em desenvolvimento</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>);

}