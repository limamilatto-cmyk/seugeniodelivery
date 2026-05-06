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
  const [cfg, setCfg] = useState(defaultConfig);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setCfg({ ...defaultConfig, ...JSON.parse(saved) });
    } catch {}
  }, [store?.id]);

  const saveEdit = async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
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

      <div className="border-b">
        <button className="relative px-1 pb-3 text-sm font-medium text-primary">
          Configurações de Impressão
          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
        </button>
      </div>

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
                <p className="text-xs text-muted-foreground">Imprime automaticamente os pedidos assim que chegam no sistema</p>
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b bg-muted/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Printer className="h-5 w-5 text-muted-foreground" />
              <div>
                <CardTitle className="text-base font-display">Suas Impressoras</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Gerencie as impressoras vinculadas ao sistema</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={printer.connectSystemDriver}
                className="border-primary text-primary hover:bg-primary/5"
              >
                <Monitor className="mr-2 h-4 w-4" />
                Usar Driver do Sistema (Recomendado para Executável)
              </Button>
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
                Conectar Impressora USB
              </Button>
            </div>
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
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {printer.printerInfo?.name !== "Driver do Sistema" && (
                  <Button variant="ghost" size="icon" onClick={() => printer.printTest()} title="Imprimir teste">
                    <Printer className="h-4 w-4" />
                  </Button>
                )}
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
              Nenhuma impressora vinculada. Se estiver usando o aplicativo, clique em "Usar Driver do Sistema".
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configurações Adicionais</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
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
          <DialogFooter>
            <Button onClick={() => setEditOpen(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
