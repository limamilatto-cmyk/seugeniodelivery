import { useOutletContext } from "react-router-dom";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Printer, RefreshCw, Unplug, Loader2, Settings, Monitor, CheckCircle2, Pencil, Plus, ChevronDown, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { HelpCircle, Bike, UtensilsCrossed, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useThermalPrinter } from "@/hooks/useThermalPrinter";
import type { CurrentStore } from "@/hooks/useCurrentStore";

export default function ImpressoraPage() {
  const { store, refetch } = useOutletContext<{ store: CurrentStore; refetch: () => Promise<void> }>();
  const { toast } = useToast();
  const printer = useThermalPrinter();

  const STORAGE_KEY = `printer_edit_config_${store?.id || "default"}`;
  const defaultConfig = {
    name: "Impressora USB",
    types: { delivery: true, table: true, pickup: true },
    fullReceipt: true,
    twoFullCopies: false,
    kitchenStub: false,
    motoboyStub: false,
    defaultNfce: false,
    linkedKitchen: "",
    cutType: "complete",
    paperWidth: "80",
    charsPerLine: 41,
    genericDriver: false,
  };
  const [editOpen, setEditOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(true);
  const [cfg, setCfg] = useState(defaultConfig);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setCfg({ ...defaultConfig, ...JSON.parse(saved) });
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.id]);

  const saveEdit = async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    // Sync paper width with store-level setting (already used elsewhere)
    try {
      await supabase.from("stores").update({
        printer_paper_width: parseInt(cfg.paperWidth),
      } as any).eq("id", store.id);
    } catch {}
    toast({ title: "Impressora atualizada!", description: "As configurações foram salvas." });
    setEditOpen(false);
  };

  return (
    <div className="container mx-auto p-4 lg:p-8 max-w-5xl space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h2 className="text-2xl font-display font-bold flex items-center gap-2">
          <Printer className="h-6 w-6 text-primary" /> Impressão
        </h2>
        <p className="text-sm text-muted-foreground">
          Gerencie impressoras, comportamentos e preferências de impressão
        </p>
      </div>

      {/* Tabs visual */}
      <div className="border-b">
        <button className="relative px-1 pb-3 text-sm font-medium text-primary">
          Configurações de Impressão
          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
        </button>
      </div>

      {/* Configurações Gerais */}
      <Card>
        <CardHeader className="border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-muted-foreground" />
              <div>
                <CardTitle className="text-base font-display">Configurações Gerais</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Infraestrutura de impressão do sistema</p>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent className="p-0 divide-y">
          <div className="flex items-center justify-between p-4">
            <div className="flex gap-3">
              <Monitor className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Utiliza múltiplos computadores</p>
                <p className="text-xs text-muted-foreground">Permite que mais de um computador envie impressões para uma única impressora vinculada.</p>
              </div>
            </div>
            <Switch
              checked={(store as any)?.printer_multi_computer || false}
              onCheckedChange={async (v) => {
                await supabase.from("stores").update({ printer_multi_computer: v } as any).eq("id", store.id);
                await refetch();
                toast({ title: "Configuração salva" });
              }}
            />
          </div>
          <div className="flex items-center justify-between p-4">
            <div className="flex gap-3">
              <CheckCircle2 className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Aprovar pedidos automaticamente</p>
                <p className="text-xs text-muted-foreground">Aprova automaticamente os pedidos assim que chegam no sistema</p>
              </div>
            </div>
            <Switch
              checked={(store as any)?.auto_approve_orders ?? true}
              onCheckedChange={async (v) => {
                await supabase.from("stores").update({ auto_approve_orders: v } as any).eq("id", store.id);
                await refetch();
                toast({ title: "Configuração salva" });
              }}
            />
          </div>
          <div className="flex items-center justify-between p-4">
            <div className="flex gap-3">
              <Printer className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Imprimir pedidos automaticamente</p>
                <p className="text-xs text-muted-foreground">Imprime automaticamente os pedidos assim que chegam no sistema (Exceto pagamentos online, que são impressos somente após o pagamento)</p>
              </div>
            </div>
            <Switch
               checked={(store as any)?.auto_print || false}
               onCheckedChange={async (v) => {
                 await supabase.from("stores").update({ auto_print: v } as any).eq("id", store.id);
                 await refetch();
                 toast({ title: "Configuração salva" });
               }}
            />
          </div>
          <div className="flex items-center justify-between p-4 pl-12">
            <div>
              <p className="font-semibold text-sm">Quando imprimir os pedidos</p>
              <p className="text-xs text-muted-foreground">Defina em qual momento o pedido deve ser impresso.</p>
            </div>
            <Select
              value={(store as any)?.printer_trigger || "approval"}
              onValueChange={async (v) => {
                await supabase.from("stores").update({ printer_trigger: v } as any).eq("id", store.id);
                await refetch();
                toast({ title: "Configuração salva" });
              }}
            >
              <SelectTrigger className="w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="received">Ao receber o pedido</SelectItem>
                <SelectItem value="approval">Na aprovação do pedido</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Suas Impressoras */}
      <Card>
        <CardHeader className="border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Printer className="h-5 w-5 text-muted-foreground" />
              <div>
                <CardTitle className="text-base font-display">Suas Impressoras</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Gerencie as impressoras vinculadas ao sistema</p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={printer.connect}
              disabled={printer.connecting}
              className="bg-primary hover:bg-primary/90"
            >
              {printer.connecting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
            <Button 
              size="sm" 
              variant="outline" 
              onClick={printer.connectSystemDriver} 
              className="border-primary text-primary hover:bg-primary/5 mr-2" 
            > 
              <Monitor className="mr-2 h-4 w-4" /> 
              Driver do Sistema 
            </Button>
              Adicionar Impressora USB
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {printer.error && (
            <p className="text-xs text-destructive p-4 bg-destructive/5 border-b">{printer.error}</p>
          )}
          {printer.connected ? (
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                  <Printer className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-bold text-sm">{printer.printerInfo?.name || "Impressora USB"}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      📄 {(store as any)?.printer_paper_width || 58}mm
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      ✕ Completo
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      📦 Retirada
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      🛵 Entrega
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      🍽️ Mesa
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => printer.printTest()} title="Imprimir teste">
                  <Printer className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" title="Editar" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={printer.disconnect} className="text-destructive hover:text-destructive" title="Desconectar">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <Printer className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <Button 
              size="sm" 
              variant="outline" 
              onClick={printer.connectSystemDriver} 
              className="border-primary text-primary hover:bg-primary/5 mr-2" 
            > 
              <Monitor className="mr-2 h-4 w-4" /> 
              Driver do Sistema 
            </Button>
              Nenhuma impressora vinculada. Clique em "Adicionar Impressora USB" para conectar.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preferências de impressão */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-base">Preferências de Impressão</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Largura do Papel (mm)</Label>
              <Select
                value={String((store as any)?.printer_paper_width || 58)}
                onValueChange={async (v) => {
                  await supabase.from("stores").update({ printer_paper_width: parseInt(v) } as any).eq("id", store.id);
                  await refetch();
                  toast({ title: "Configuração salva" });
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="58">58mm</SelectItem>
                  <SelectItem value="80">80mm</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Cópias por pedido</Label>
              <Input
                type="number"
                defaultValue={(store as any)?.printer_copies || 1}
                onBlur={async (e) => {
                  await supabase.from("stores").update({ printer_copies: parseInt(e.target.value) } as any).eq("id", store.id);
                  await refetch();
                  toast({ title: "Configuração salva" });
                }}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Rodapé (ex: Agradecimento)</Label>
            <Input
              defaultValue={(store as any)?.printer_footer || "Obrigado pela preferência!"}
              onBlur={async (e) => {
                await supabase.from("stores").update({ printer_footer: e.target.value } as any).eq("id", store.id);
                await refetch();
                toast({ title: "Configuração salva" });
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* ===== Edit Printer Dialog ===== */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar impressora</DialogTitle>
          </DialogHeader>

          <div className="space-y-5">
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Impressora</Label>
              <Select value={cfg.name} onValueChange={(v) => setCfg({ ...cfg, name: v })}>
                <SelectTrigger className="bg-muted/40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Impressora USB">Impressora USB</SelectItem>
                  <SelectItem value="ELGIN i9 (USB)">ELGIN i9 (USB)</SelectItem>
                  <SelectItem value="Bematech MP-4200">Bematech MP-4200</SelectItem>
                  <SelectItem value="Epson TM-T20">Epson TM-T20</SelectItem>
                  <SelectItem value="Generic ESC/POS">Generic ESC/POS</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Label className="text-sm font-semibold">Tipos de Pedido</Label>
                <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={cfg.types.delivery}
                    onCheckedChange={(v) => setCfg({ ...cfg, types: { ...cfg.types, delivery: !!v } })}
                  />
                  <span className="text-sm flex items-center gap-1"><Bike className="h-4 w-4" /> Entrega</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={cfg.types.table}
                    onCheckedChange={(v) => setCfg({ ...cfg, types: { ...cfg.types, table: !!v } })}
                  />
                  <span className="text-sm flex items-center gap-1"><UtensilsCrossed className="h-4 w-4" /> Mesa</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={cfg.types.pickup}
                    onCheckedChange={(v) => setCfg({ ...cfg, types: { ...cfg.types, pickup: !!v } })}
                  />
                  <span className="text-sm flex items-center gap-1"><ShoppingBag className="h-4 w-4" /> Retirada</span>
                </label>
              </div>
            </div>

            <div className="divide-y border rounded-lg">
              {[
                { key: "fullReceipt" as const, label: "Imprimir comanda completa" },
                { key: "twoFullCopies" as const, label: "Imprimir duas cópias da comanda completa" },
                { key: "kitchenStub" as const, label: "Canhoto da cozinha" },
                { key: "motoboyStub" as const, label: "Canhoto do motoboy" },
                { key: "defaultNfce" as const, label: "Impressora padrão para NFC-e" },
              ].map((row) => (
                <div key={row.key} className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold">{row.label}</span>
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <Switch
                    checked={(cfg as any)[row.key]}
                    onCheckedChange={(v) => setCfg({ ...cfg, [row.key]: v } as any)}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label className="text-sm font-semibold">Cozinha vinculada</Label>
                <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <Select value={cfg.linkedKitchen || "none"} onValueChange={(v) => setCfg({ ...cfg, linkedKitchen: v === "none" ? "" : v })}>
                <SelectTrigger className="bg-muted/40">
                  <SelectValue placeholder="Escolha uma cozinha" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhuma</SelectItem>
                  <SelectItem value="cozinha_principal">Cozinha Principal</SelectItem>
                  <SelectItem value="bar">Bar</SelectItem>
                  <SelectItem value="sobremesas">Sobremesas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Configurações da impressora (avançadas) */}
            <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
              <div className="rounded-lg border bg-muted/30">
                <CollapsibleTrigger className="flex w-full items-center justify-between p-3">
                  <div className="flex items-center gap-2 text-left">
                    <Settings className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-semibold">Configurações da impressora</p>
                      <p className="text-xs text-muted-foreground">Personalize os detalhes da sua impressora</p>
                    </div>
                  </div>
                  <ChevronDown className={`h-4 w-4 transition-transform ${advancedOpen ? "rotate-180" : ""}`} />
                </CollapsibleTrigger>
                <CollapsibleContent className="p-3 pt-0 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Tipo de corte</Label>
                      <Select value={cfg.cutType} onValueChange={(v) => setCfg({ ...cfg, cutType: v })}>
                        <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="complete">Corte Completo</SelectItem>
                          <SelectItem value="partial">Corte Parcial</SelectItem>
                          <SelectItem value="none">Sem corte</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Largura da bobina</Label>
                      <Select value={cfg.paperWidth} onValueChange={(v) => setCfg({ ...cfg, paperWidth: v, charsPerLine: v === "80" ? 41 : 32 })}>
                        <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="58">58mm</SelectItem>
                          <SelectItem value="80">80mm (padrão)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Caracteres por linha</Label>
                    <Input
                      type="number"
                      value={cfg.charsPerLine}
                      onChange={(e) => setCfg({ ...cfg, charsPerLine: parseInt(e.target.value) || 0 })}
                      className="w-24"
                    />
                    <p className="text-xs text-muted-foreground">Quantidade máxima de caracteres que cabem em uma linha.</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">Utiliza driver genérico</Label>
                    <Switch
                      checked={cfg.genericDriver}
                      onCheckedChange={(v) => setCfg({ ...cfg, genericDriver: v })}
                    />
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          </div>

          <DialogFooter>
            <Button onClick={saveEdit} className="bg-primary hover:bg-primary/90">
              Salvar edições
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
