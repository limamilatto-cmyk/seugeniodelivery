import { useOutletContext } from "react-router-dom";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Printer, RefreshCw, Loader2, Settings, Monitor, CheckCircle2, Plus, ChevronDown, Trash2, Signal, Info, Utensils, Beer, Layout, TestTube, Search, Cpu, Wifi } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useThermalPrinter } from "@/hooks/useThermalPrinter";
import type { CurrentStore } from "@/hooks/useCurrentStore";

export default function ImpressoraPage() {
  const { store, refetch } = useOutletContext<{ store: CurrentStore; refetch: () => Promise<void> }>();
  const { toast } = useToast();
  const printer = useThermalPrinter();

  useEffect(() => {
    if (printer.isElectron) {
      printer.refreshPrinters();
    }
  }, [printer.isElectron]);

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
  const [printerRole, setPrinterRole] = useState<'all' | 'kitchen' | 'bar'>('all');
  const [addingPrinter, setAddingPrinter] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState("");
  const [printWhen, setPrintWhen] = useState<string>(() => localStorage.getItem("printer_when") || "on_receive");

  useEffect(() => {
    localStorage.setItem("printer_when", printWhen);
  }, [printWhen]);

  // Sincronizar o estado local com o printer hook
  useEffect(() => {
    if (store?.printer_paper_width) {
      setCfg(prev => ({ ...prev, paperWidth: String(store.printer_paper_width) }));
    }
  }, [store?.printer_paper_width]);

  const handleAddPrinter = async (deviceName?: string) => {
    const name = deviceName || selectedDevice;
    if (!name) return;

    const { error } = await supabase.from('store_printers').insert({
      store_id: store.id,
      name,
      device_name: name,
      role: printerRole,
      paper_width: cfg.paperWidth
    });

    if (error) {
      toast({ title: "Erro ao adicionar impressora", description: error.message, variant: "destructive" });
    } else {
      // Conecta automaticamente se for Electron
      if (printer.isElectron) {
        try { await printer.connectElectronPrinter(name); } catch {}
      }
      // Liga impressão automática
      if (!printer.autoPrint) {
        try { await printer.toggleAutoPrint(true); } catch {}
      }
      toast({ title: "Impressora adicionada!", description: "Impressão automática ativada." });
      setAddingPrinter(false);
      setSelectedDevice("");
    }
  };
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
              checked={printer.autoPrint} 
              onCheckedChange={(v) => printer.toggleAutoPrint(v)} 
            />
          </div>
          {printer.autoPrint && (
            <div className="flex items-center justify-between p-4 pl-12 bg-muted/10">
              <div>
                <p className="font-semibold text-sm">Quando imprimir os pedidos</p>
                <p className="text-xs text-muted-foreground">Defina em qual momento o pedido deve ser impresso.</p>
              </div>
              <Select value={printWhen} onValueChange={setPrintWhen}>
                <SelectTrigger className="w-[240px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="on_receive">No recebimento do pedido</SelectItem>
                  <SelectItem value="on_approve">Após aprovação</SelectItem>
                  <SelectItem value="on_ready">Quando estiver pronto</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="p-4 bg-muted/20">
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full text-destructive hover:text-destructive hover:bg-destructive/5 gap-2 border-dashed"
              onClick={() => {
                if (confirm("Tem certeza que deseja redefinir todas as configurações de impressão para os padrões? Isso limpará a impressora selecionada e preferências locais.")) {
                  printer.resetToDefaults();
                }
              }}
            >
              <RefreshCw className="h-4 w-4" />
              Redefinir para Padrões do Sistema
            </Button>
          </div>
        </CardContent>
      </Card>

       <div className="grid gap-6">
         <Card className="border-primary/20 bg-muted/30">
           <CardHeader>
             <div className="flex items-center justify-between gap-2">
               <div className="flex items-center gap-2">
                 <Printer className="h-5 w-5 text-primary" />
                 <div>
                   <CardTitle className="text-base font-display">Suas Impressoras</CardTitle>
                   <p className="text-xs text-muted-foreground mt-0.5">Gerencie as impressoras vinculadas ao sistema</p>
                 </div>
               </div>
               <Button
                 size="sm"
                 className="gap-2"
                 onClick={async () => {
                   if (printer.isElectron) await printer.refreshPrinters();
                   setAddingPrinter(true);
                 }}
               >
                 <Plus className="h-4 w-4" />
                 Adicionar Impressora
               </Button>
             </div>
           </CardHeader>
           <CardContent className="p-0">
             {printer.printers.length === 0 ? (
               <div className="p-8 text-center text-sm text-muted-foreground">
                 Nenhuma impressora configurada para roteamento.
               </div>
             ) : (
               <div className="divide-y">
                 {printer.printers.map((p) => (
                   <div key={p.id} className="flex items-center justify-between p-4">
                     <div className="flex items-center gap-3">
                       <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                         {p.role === 'kitchen' ? <Utensils className="h-5 w-5 text-primary" /> : 
                          p.role === 'bar' ? <Beer className="h-5 w-5 text-primary" /> : 
                          <Printer className="h-5 w-5 text-primary" />}
                       </div>
                       <div>
                         <p className="text-sm font-bold">{p.name}</p>
                         <p className="text-[10px] text-muted-foreground uppercase">{p.role === 'all' ? 'Geral' : p.role} • {p.paper_width}mm</p>
                       </div>
                     </div>
                     <Button variant="ghost" size="icon" onClick={async () => {
                       await supabase.from('store_printers').delete().eq('id', p.id);
                       toast({ title: "Impressora removida" });
                     }} className="text-destructive">
                       <Trash2 className="h-4 w-4" />
                     </Button>
                   </div>
                 ))}
               </div>
             )}
           </CardContent>
         </Card>
        {printer.isElectron && (
          <Card className="border-primary/20 bg-gradient-to-br from-background to-primary/5 shadow-lg overflow-hidden">
            <CardHeader className="pb-3 border-b border-primary/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-primary animate-pulse" />
                  <div>
                    <CardTitle className="text-lg font-display">Modo Desktop Ativo</CardTitle>
                    <p className="text-xs text-muted-foreground">Impressoras do Windows detectadas</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => printer.refreshPrinters()} className="gap-2">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Atualizar Lista
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-primary/5">
                {printer.loadingElectron ? (
                  <div className="p-8 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary/40 mb-2" />
                    <p className="text-sm text-muted-foreground">Buscando impressoras instaladas...</p>
                  </div>
                ) : printer.electronPrinters.length === 0 ? (
                  <div className="p-8 text-center">
                    <Printer className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="text-sm text-muted-foreground">Nenhuma impressora do Windows encontrada.</p>
                    <Button variant="link" onClick={() => printer.refreshPrinters()} className="mt-2">Tentar novamente</Button>
                  </div>
                ) : (
                  printer.electronPrinters.map((p) => (
                    <div key={p.name} className="flex items-center justify-between p-4 hover:bg-primary/5 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center ${p.isDefault ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
                          <Printer className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold flex items-center gap-2">
                            {p.name}
                            {p.isDefault && <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">Padrão</span>}
                          </p>
                          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Signal className="h-2.5 w-2.5" /> {p.status === 0 ? 'Online' : 'Offline'} • Windows Driver
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          {printer.printerInfo?.name === p.name && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => printer.printTest()} 
                              className="h-8 text-primary border-primary/20 hover:bg-primary/5 gap-1.5"
                            >
                              <TestTube className="h-3.5 w-3.5" />
                              Teste
                            </Button>
                          )}

                          {printer.printerInfo?.name === p.name ? (
                            <Button size="sm" variant="outline" className="h-8 text-green-600 border-green-200 bg-green-50 pointer-events-none gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Conectado
                            </Button>
                          ) : (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" className="h-8 gap-1.5 shadow-sm">
                                  Configurar Rota
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Configurar Rota: {p.name}</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div className="grid gap-2">
                                    <Label>Setor de Impressão</Label>
                                    <Select value={printerRole} onValueChange={(v: any) => setPrinterRole(v)}>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="all">Geral (Tudo)</SelectItem>
                                        <SelectItem value="kitchen">Cozinha</SelectItem>
                                        <SelectItem value="bar">Bar / Bebidas</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="grid gap-2">
                                    <Label>Largura do Papel</Label>
                                    <Select value={cfg.paperWidth} onValueChange={(v) => setCfg({...cfg, paperWidth: v})}>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="58">58mm</SelectItem>
                                        <SelectItem value="80">80mm</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button onClick={() => {
                                    setSelectedDevice(p.name);
                                    handleAddPrinter();
                                  }}>Salvar Configuração</Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className={printer.isElectron ? "opacity-40 grayscale pointer-events-none relative overflow-hidden" : "shadow-md"}>
          {printer.isElectron && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/20 backdrop-blur-[1px]">
              <div className="bg-background border shadow-lg p-3 rounded-lg text-center max-w-[250px]">
                <Info className="h-5 w-5 mx-auto mb-2 text-primary" />
                <p className="text-xs font-medium">No Modo Desktop (EXE), utilize a seção "Modo Desktop Ativo" acima para melhor performance.</p>
              </div>
            </div>
          )}
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Wifi className="h-5 w-5 text-muted-foreground" />
                <div>
                  <CardTitle className="text-base font-display">Impressora USB Direta</CardTitle>
                  <p className="text-xs text-muted-foreground">Web Serial API (Navegador)</p>
                </div>
              </div>
              {!printer.isElectron && (
                <Button size="sm" onClick={printer.connect} disabled={printer.connecting} className="gap-2">
                   {printer.connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                   Conectar USB
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
             {!printer.isElectron && printer.connected && printer.printerInfo?.name !== "Driver do Sistema" ? (
               <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/20">
                  <div className="flex items-center gap-3">
                    <Printer className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm font-bold">{printer.printerInfo?.name}</p>
                      <p className="text-[10px] text-muted-foreground">Conectada via USB</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={printer.disconnect} className="text-destructive">
                    Desconectar
                  </Button>
               </div>
             ) : !printer.isElectron && (
                <div className="text-center py-4">
                  <Info className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">Nenhuma impressora USB conectada pelo navegador.</p>
                </div>
             )}
             {printer.isElectron && (
               <p className="text-xs text-muted-foreground italic text-center">
                 No modo Desktop, prefira usar a lista acima para melhor compatibilidade.
               </p>
             )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={addingPrinter} onOpenChange={setAddingPrinter}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle className="text-lg font-semibold">Adicionar impressora</DialogTitle>
          </DialogHeader>

          <div className="px-6 pb-2 space-y-4">
            {/* Printer selector */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Impressora</Label>
              {printer.isElectron ? (
                <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                  <SelectTrigger className="w-full ring-1 ring-primary/40">
                    <SelectValue placeholder="Escolha a impressora" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[260px]">
                    {printer.loadingElectron ? (
                      <div className="p-3 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" /> Buscando...
                      </div>
                    ) : printer.electronPrinters.length === 0 ? (
                      <div className="p-3 text-center text-xs text-muted-foreground">
                        Nenhuma impressora encontrada
                      </div>
                    ) : (
                      printer.electronPrinters.map((p) => (
                        <SelectItem key={p.name} value={p.name}>
                          {p.name}{p.isDefault ? " (Padrão)" : ""}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              ) : (
                <>
                  <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                    <SelectTrigger className="w-full ring-1 ring-primary/40">
                      <SelectValue placeholder="Escolha a impressora" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[260px]">
                      <SelectItem value="__system__">Impressora instalada no PC (Diálogo do Sistema)</SelectItem>
                      <SelectItem value="__usb__">Impressora Térmica USB (conexão direta)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground flex items-start gap-1.5 mt-1.5">
                    <Info className="h-3 w-3 shrink-0 mt-0.5" />
                    Use "Diálogo do Sistema" para imprimir em qualquer impressora térmica já instalada no Windows (Bematech, Elgin, Epson, etc.).
                  </p>
                </>
              )}
            </div>

            {/* Toggle options */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between gap-3">
                <Label className="text-sm font-normal flex items-center gap-1.5">
                  Imprimir duas cópias da comanda completa
                  <Info className="h-3 w-3 text-muted-foreground" />
                </Label>
                <Switch checked={cfg.twoFullCopies} onCheckedChange={(v) => setCfg({ ...cfg, twoFullCopies: v })} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label className="text-sm font-normal flex items-center gap-1.5">
                  Canhoto da cozinha
                  <Info className="h-3 w-3 text-muted-foreground" />
                </Label>
                <Switch checked={cfg.kitchenStub} onCheckedChange={(v) => setCfg({ ...cfg, kitchenStub: v })} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label className="text-sm font-normal flex items-center gap-1.5">
                  Canhoto do motoboy
                  <Info className="h-3 w-3 text-muted-foreground" />
                </Label>
                <Switch checked={cfg.motoboyStub} onCheckedChange={(v) => setCfg({ ...cfg, motoboyStub: v })} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label className="text-sm font-normal flex items-center gap-1.5">
                  Impressora padrão para NFC-e
                  <Info className="h-3 w-3 text-muted-foreground" />
                </Label>
                <Switch checked={cfg.defaultNfce} onCheckedChange={(v) => setCfg({ ...cfg, defaultNfce: v })} />
              </div>
            </div>

            {/* Linked kitchen */}
            <div className="space-y-1.5">
              <Label className="text-sm font-normal flex items-center gap-1.5">
                Cozinha vinculada
                <Info className="h-3 w-3 text-muted-foreground" />
              </Label>
              <Select value={cfg.linkedKitchen || "none"} onValueChange={(v) => setCfg({ ...cfg, linkedKitchen: v === "none" ? "" : v })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Escolha uma cozinha" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhuma</SelectItem>
                  <SelectItem value="kitchen">Cozinha Principal</SelectItem>
                  <SelectItem value="bar">Bar / Bebidas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Printer settings accordion */}
            <details className="rounded-lg border bg-muted/30 group">
              <summary className="flex items-center justify-between gap-2 p-3 cursor-pointer list-none">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-md bg-background flex items-center justify-center ring-1 ring-border">
                    <Settings className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Configurações da impressora</p>
                    <p className="text-[11px] text-muted-foreground">Personalize os detalhes da sua impressora</p>
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-3 pb-3 pt-1 space-y-3 border-t">
                <div className="grid grid-cols-2 gap-3 pt-3">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Setor</Label>
                    <Select value={printerRole} onValueChange={(v: any) => setPrinterRole(v)}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Geral (Tudo)</SelectItem>
                        <SelectItem value="kitchen">Cozinha</SelectItem>
                        <SelectItem value="bar">Bar / Bebidas</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label className="text-xs">Largura do Papel</Label>
                    <Select value={cfg.paperWidth} onValueChange={(v) => setCfg({ ...cfg, paperWidth: v })}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="58">58mm</SelectItem>
                        <SelectItem value="80">80mm</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </details>
          </div>

          <DialogFooter className="px-6 py-4 bg-muted/30 border-t">
            <Button
              className="w-full"
              disabled={!selectedDevice || printer.connecting}
              onClick={async () => {
                try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch {}
                if (selectedDevice === "__system__") {
                  try { await printer.connectSystemDriver(); } catch {}
                  await handleAddPrinter("Driver do Sistema");
                  return;
                }
                if (selectedDevice === "__usb__") {
                  try { await printer.connect(); } catch {}
                  await handleAddPrinter("Impressora Térmica USB");
                  return;
                }
                handleAddPrinter();
              }}
            >
              {printer.connecting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Adicionar impressora
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configurações Adicionais</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
             <div className="grid gap-2">
              <Label>Largura do Papel (mm)</Label>
              <Select value={cfg.paperWidth} onValueChange={(v) => printer.changePaperWidth(v)}>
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
