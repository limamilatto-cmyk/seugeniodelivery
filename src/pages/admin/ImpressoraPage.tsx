import { useOutletContext } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useThermalPrinter } from "@/hooks/useThermalPrinter";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Printer, Plus, Trash2, TestTube, CheckCircle2, Loader2, Info,
  Utensils, Beer, Monitor, Usb, Settings, Power, HelpCircle, XCircle, Wifi, WifiOff, Network, RefreshCw,
} from "lucide-react";
import { z } from "zod";
import {
  isPrinterDebugEnabled,
  setPrinterDebugEnabled,
  subscribePrinterLogs,
  clearPrinterLogs,
  type PrinterLogEntry,
} from "@/utils/printerDebug";
import { PrintQueuePanel } from "@/components/admin/PrintQueuePanel";
import {
  isReceiptPreviewEnabled,
  setReceiptPreviewEnabled,
  requestReceiptPreview,
  buildSampleOrder,
} from "@/utils/receiptPreview";
import { Eye } from "lucide-react";

type Role = "all" | "kitchen" | "bar";
type ConnType = "system" | "usb" | "network";

interface NewPrinter {
  name: string;
  deviceName: string;
  conn: ConnType;
  role: Role;
  paperWidth: "58" | "80";
  copies: number;
  host: string;
  port: number;
  kitchenStub: boolean;
  motoboyStub: boolean;
  defaultNfce: boolean;
}

const DEFAULT_NEW: NewPrinter = {
  name: "",
  deviceName: "",
  conn: "system",
  role: "all",
  paperWidth: "80",
  copies: 1,
  host: "",
  port: 9100,
  kitchenStub: false,
  motoboyStub: false,
  defaultNfce: false,
};

const IPV4 = /^(25[0-5]|2[0-4]\d|[01]?\d?\d)(\.(25[0-5]|2[0-4]\d|[01]?\d?\d)){3}$/;
const HOSTNAME = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

const printerSchema = z.object({
  name: z.string().trim().max(60, "Nome muito longo"),
  conn: z.enum(["system", "usb", "network"]),
  role: z.enum(["all", "kitchen", "bar"]),
  paperWidth: z.enum(["58", "80"]),
  copies: z.number().int().min(1, "Mínimo 1 cópia").max(5, "Máximo 5 cópias"),
  host: z.string().trim().max(253).optional(),
  port: z.number().int().min(1, "Porta inválida").max(65535, "Porta inválida"),
}).superRefine((v, ctx) => {
  if (v.conn === "network") {
    if (!v.host || (!IPV4.test(v.host) && !HOSTNAME.test(v.host))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["host"], message: "IP ou hostname inválido" });
    }
  }
});

const ROLE_META: Record<Role, { label: string; icon: typeof Printer }> = {
  all: { label: "Geral", icon: Printer },
  kitchen: { label: "Cozinha", icon: Utensils },
  bar: { label: "Bar / Bebidas", icon: Beer },
};

export default function ImpressoraPage() {
  const { store } = useOutletContext<{ store: CurrentStore; refetch: () => Promise<void> }>();
  const { toast } = useToast();
  const printer = useThermalPrinter();

  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<NewPrinter>(DEFAULT_NEW);
  const [saving, setSaving] = useState(false);
  const [printWhen, setPrintWhen] = useState<string>(
    () => localStorage.getItem("printer_when") || "on_receive"
  );
  const [previewEnabled, setPreviewEnabled] = useState<boolean>(() => isReceiptPreviewEnabled());

  const handleShowSamplePreview = async () => {
    const width = parseInt(String(store?.printer_paper_width || 80)) || 80;
    await requestReceiptPreview(buildSampleOrder(store?.name), width, {
      title: "Modelo de comanda",
      showActions: false,
    });
  };

  // Web Serial — dispositivos USB autorizados
  const webSerialSupported =
    typeof navigator !== "undefined" && "serial" in navigator;
  const [serialPorts, setSerialPorts] = useState<any[]>([]);
  const [scanning, setScanning] = useState(false);

  const formatPort = (port: any, idx: number) => {
    const info = port.getInfo?.() ?? {};
    const vid = info.usbVendorId ? `VID 0x${info.usbVendorId.toString(16).padStart(4, "0")}` : null;
    const pid = info.usbProductId ? `PID 0x${info.usbProductId.toString(16).padStart(4, "0")}` : null;
    const tag = [vid, pid].filter(Boolean).join(" · ");
    return tag || `Dispositivo serial #${idx + 1}`;
  };

  const refreshSerialPorts = async () => {
    if (!webSerialSupported) return;
    setScanning(true);
    try {
      const ports = await (navigator as any).serial.getPorts();
      setSerialPorts(ports);
    } catch {
      setSerialPorts([]);
    } finally {
      setScanning(false);
    }
  };

  const requestSerialPermission = async () => {
    if (!webSerialSupported) {
      toast({
        title: "Navegador não suportado",
        description: "Use Chrome ou Edge para conectar via USB direto.",
        variant: "destructive",
      });
      return;
    }
    try {
      await (navigator as any).serial.requestPort();
      await refreshSerialPorts();
      toast({ title: "Dispositivo autorizado!", description: "Impressora pronta para conectar." });
    } catch {
      // user cancelou
    }
  };

  // Atualiza lista ao abrir o diálogo ou trocar para USB
  useEffect(() => {
    if (!addOpen || draft.conn !== "usb") return;
    refreshSerialPorts();
    if (!webSerialSupported) return;
    const nav: any = navigator;
    const onConnect = () => refreshSerialPorts();
    const onDisconnect = () => refreshSerialPorts();
    nav.serial.addEventListener?.("connect", onConnect);
    nav.serial.addEventListener?.("disconnect", onDisconnect);
    return () => {
      nav.serial.removeEventListener?.("connect", onConnect);
      nav.serial.removeEventListener?.("disconnect", onDisconnect);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addOpen, draft.conn]);

  // status do teste de impressão por impressora
  type TestStatus = "idle" | "printing" | "success" | "error";
  const [testStatus, setTestStatus] = useState<Record<string, TestStatus>>({});
  const [testError, setTestError] = useState<Record<string, string>>({});

  const handleTestPrint = async (p: any) => {
    const id = p.id as string;
    setTestStatus((s) => ({ ...s, [id]: "printing" }));
    setTestError((s) => ({ ...s, [id]: "" }));
    try {
      const isSystem = p.type === "system" || p.device_name === "Driver do Sistema";
      if (isSystem && printer.isElectron && window.electronAPI?.printTest) {
        const res = await window.electronAPI.printTest({
          printerName: p.device_name === "Driver do Sistema" ? undefined : p.device_name,
          width: `${p.paper_width || 80}mm`,
        });
        if (!res.success) throw new Error(res.error || "Falha ao enviar teste para o Windows.");
      } else if (isSystem) {
        try { await printer.connectSystemDriver?.(); } catch {}
        await printer.printTest();
      } else if (!printer.connected) {
        await printer.connect();
        await printer.printTest();
      } else {
        await printer.printTest();
      }
      setTestStatus((s) => ({ ...s, [id]: "success" }));
      toast({ title: "Teste enviado!", description: `Comanda de teste enviada para ${p.name}.` });
      setTimeout(() => setTestStatus((s) => ({ ...s, [id]: "idle" })), 3000);
    } catch (err: any) {
      const msg = err?.message ?? "Falha ao imprimir o teste.";
      setTestStatus((s) => ({ ...s, [id]: "error" }));
      setTestError((s) => ({ ...s, [id]: msg }));
      toast({ title: "Erro no teste", description: msg, variant: "destructive" });
      setTimeout(() => setTestStatus((s) => ({ ...s, [id]: "idle" })), 5000);
    }
  };

  useEffect(() => {
    localStorage.setItem("printer_when", printWhen);
  }, [printWhen]);

  const resetDraft = () => setDraft(DEFAULT_NEW);

  const systemPrinters = printer.electronPrinters ?? [];
  const selectedSystemPrinter = systemPrinters.find((p: any) => p.name === draft.deviceName);

  useEffect(() => {
    if (!addOpen || draft.conn !== "system" || !printer.isElectron) return;
    printer.refreshPrinters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addOpen, draft.conn, printer.isElectron]);

  const handleSave = async () => {
    if (!store?.id) return;
    if (draft.conn === "system" && printer.isElectron && !draft.deviceName) {
      toast({
        title: "Selecione uma impressora",
        description: "Escolha uma impressora instalada no Windows antes de adicionar.",
        variant: "destructive",
      });
      return;
    }
    const parsed = printerSchema.safeParse(draft);
    if (!parsed.success) {
      const first = parsed.error.errors[0];
      toast({
        title: "Dados inválidos",
        description: first?.message ?? "Verifique os campos.",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      // Conecta conforme tipo escolhido (rede não precisa de conexão local)
      if (draft.conn === "system") {
        if (printer.isElectron && draft.deviceName) {
          try { await printer.connectElectronPrinter(draft.deviceName); } catch {}
        } else {
          try { await printer.connectSystemDriver(); } catch {}
        }
      } else if (draft.conn === "usb") {
        try { await printer.connect(); } catch {}
      }

      const finalName =
        draft.name.trim() ||
        (draft.conn === "system"
          ? selectedSystemPrinter?.displayName || draft.deviceName || "Impressora do Sistema"
          : draft.conn === "usb"
            ? "Impressora USB"
            : `Impressora ${draft.host}`);

      const { error } = await supabase.from("store_printers").insert({
        store_id: store.id,
        name: finalName,
        device_name:
          draft.conn === "system" ? draft.deviceName || "Driver do Sistema"
          : draft.conn === "usb" ? "USB"
          : `${draft.host}:${draft.port}`,
        role: draft.role,
        paper_width: draft.paperWidth,
        type: draft.conn,
        connection_type: draft.conn,
        host: draft.conn === "network" ? draft.host.trim() : null,
        port: draft.conn === "network" ? draft.port : null,
        copies: draft.copies,
        is_active: true,
      } as any);
      if (error) throw error;

      if (!printer.autoPrint) {
        try { await printer.toggleAutoPrint(true); } catch {}
      }

      toast({ title: "Impressora adicionada!", description: "Impressão automática ativada." });
      try { await printer.refreshStorePrinters?.(); } catch {}
      setAddOpen(false);
      resetDraft();
    } catch (err: any) {
      toast({
        title: "Erro ao adicionar",
        description: err?.message ?? "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("store_printers").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao remover", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Impressora removida" });
    try { await printer.refreshStorePrinters?.(); } catch {}
  };

  const printers = printer.printers ?? [];

  return (
    <div className="container mx-auto p-4 lg:p-8 max-w-5xl space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold flex items-center gap-2">
            <Printer className="h-6 w-6 text-primary" /> Impressoras
          </h2>
          <p className="text-sm text-muted-foreground">
            Conecte impressoras térmicas para imprimir comandas automaticamente quando um pedido chegar.
          </p>
        </div>
      </div>

      <PrintQueuePanel />

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await Promise.all([
                printer.refreshPrinters?.(),
                printer.refreshStorePrinters?.(),
              ]);
              toast({ title: "Lista atualizada", description: "Impressoras recarregadas com sucesso." });
            }}
            disabled={printer.loadingElectron}
            className="gap-2"
          >
            {printer.loadingElectron ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Atualizar lista
          </Button>
          <Button onClick={() => { resetDraft(); setAddOpen(true); }} className="gap-2 shadow-sm">
            <Plus className="h-4 w-4" /> Adicionar impressora
          </Button>
        </div>
      </div>

      {/* Status geral */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-display flex items-center gap-2">
            <Power className="h-4 w-4 text-primary" /> Comportamento da impressão
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border p-4 bg-muted/20">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Impressão automática</Label>
              <p className="text-xs text-muted-foreground">
                Imprimir comanda assim que o pedido chegar
              </p>
            </div>
            <Switch
              checked={printer.autoPrint}
              onCheckedChange={(v) => printer.toggleAutoPrint(v)}
            />
          </div>
          <div className="space-y-1.5 rounded-xl border p-4 bg-muted/20">
            <Label className="text-sm font-medium">Quando imprimir</Label>
            <Select value={printWhen} onValueChange={setPrintWhen}>
              <SelectTrigger className="h-9 bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="on_receive">Ao receber o pedido</SelectItem>
                <SelectItem value="on_accept">Ao aceitar o pedido</SelectItem>
                <SelectItem value="manual">Somente manualmente</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Prévia da comanda */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-display flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" /> Prévia antes de imprimir
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border p-4 bg-muted/20">
            <div className="space-y-0.5 pr-3">
              <Label className="text-sm font-medium">Mostrar prévia</Label>
              <p className="text-xs text-muted-foreground">
                Abre uma janela com a comanda antes de enviar para a impressora.
              </p>
            </div>
            <Switch
              checked={previewEnabled}
              onCheckedChange={(v) => {
                setPreviewEnabled(v);
                setReceiptPreviewEnabled(v);
                toast({
                  title: v ? "Prévia ativada" : "Prévia desativada",
                  description: v
                    ? "Você poderá conferir cada comanda antes de imprimir."
                    : "As comandas serão impressas direto.",
                });
              }}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border p-4 bg-muted/20">
            <div className="space-y-0.5 pr-3">
              <Label className="text-sm font-medium">Ver modelo de comanda</Label>
              <p className="text-xs text-muted-foreground">
                Visualize um exemplo para conferir se ficou igual ao modelo desejado.
              </p>
            </div>
            <Button variant="outline" size="sm" className="gap-2" onClick={handleShowSamplePreview}>
              <Eye className="h-4 w-4" /> Ver prévia
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de impressoras */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-display">Suas impressoras</CardTitle>
            <span className="text-xs text-muted-foreground">{printers.length} cadastrada(s)</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {printers.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <Printer className="h-7 w-7 text-primary" />
              </div>
              <p className="text-sm font-semibold">Nenhuma impressora cadastrada</p>
              <p className="text-xs text-muted-foreground max-w-sm mt-1">
                Adicione uma impressora térmica para imprimir comandas automaticamente.
              </p>
              <Button
                size="sm"
                className="mt-4 gap-2"
                onClick={() => { resetDraft(); setAddOpen(true); }}
              >
                <Plus className="h-4 w-4" /> Adicionar agora
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {printers.map((p: any) => {
                const role = (p.role as Role) ?? "all";
                const meta = ROLE_META[role] ?? ROLE_META.all;
                const Icon = meta.icon;
                const isSystem = p.type === "system" || p.device_name === "Driver do Sistema";
                return (
                  <div key={p.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-11 w-11 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{p.name}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-medium uppercase tracking-wide bg-muted px-1.5 py-0.5 rounded">
                            {meta.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {p.paper_width || 80}mm
                          </span>
                          <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                            {isSystem ? <Monitor className="h-3 w-3" /> : p.type === "network" ? <Network className="h-3 w-3" /> : <Usb className="h-3 w-3" />}
                            {isSystem ? p.device_name || "Sistema (Windows)" : p.type === "network" ? "Rede TCP/IP" : "USB direto"}
                          </span>
                          <ConnBadge
                            isSystem={isSystem}
                            connecting={printer.connecting}
                            connected={printer.connected}
                            testStatus={testStatus[p.id] ?? "idle"}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <TestButton
                        status={testStatus[p.id] ?? "idle"}
                        error={testError[p.id]}
                        onClick={() => handleTestPrint(p)}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(p.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ajuda */}
      <Card className="border-amber-100 bg-amber-50/50">
        <CardContent className="flex gap-3 p-4">
          <HelpCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-bold">Como conectar sua térmica</p>
            <p>
              <b>Sistema (Windows):</b> use se a impressora já está instalada no PC (Bematech,
              Elgin, Epson, etc.) — abre o diálogo de impressão do Windows.
            </p>
            <p>
              <b>USB direto:</b> conecta direto no navegador via Web Serial. Funciona apenas em
              Chrome ou Edge.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Adicionar */}
      <Dialog open={addOpen} onOpenChange={(v) => { setAddOpen(v); if (!v) resetDraft(); }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-display">Adicionar impressora</DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Tipo de conexão */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Tipo de conexão</Label>
              <RadioGroup
                value={draft.conn}
                onValueChange={(v: ConnType) => setDraft({ ...draft, conn: v })}
                className="grid grid-cols-1 gap-2"
              >
                <label className={`flex items-start gap-3 rounded-lg border-2 p-3 cursor-pointer transition-colors ${draft.conn === "system" ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}>
                  <RadioGroupItem value="system" className="mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <Monitor className="h-4 w-4" /> Impressora instalada no PC
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Usa o diálogo do Windows. Funciona com qualquer impressora térmica instalada.
                    </p>
                  </div>
                </label>
                <label className={`flex items-start gap-3 rounded-lg border-2 p-3 cursor-pointer transition-colors ${draft.conn === "usb" ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}>
                  <RadioGroupItem value="usb" className="mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <Usb className="h-4 w-4" /> USB direto (Web Serial)
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Conecta direto na térmica sem driver. Requer Chrome ou Edge.
                    </p>
                  </div>
                </label>
                <label className={`flex items-start gap-3 rounded-lg border-2 p-3 cursor-pointer transition-colors ${draft.conn === "network" ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}>
                  <RadioGroupItem value="network" className="mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <Network className="h-4 w-4" /> Rede (TCP/IP — porta 9100)
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Para impressoras LAN/Wi-Fi com IP fixo. Disponível no instalador desktop.
                    </p>
                  </div>
                </label>
              </RadioGroup>
            </div>

            {/* Campos de rede */}
            {draft.conn === "system" && (
              <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-sm font-medium flex items-center gap-1.5">
                    <Monitor className="h-3.5 w-3.5" /> Impressoras instaladas no PC
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={() => printer.refreshPrinters()}
                    disabled={!printer.isElectron || printer.loadingElectron}
                  >
                    {printer.loadingElectron ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                    Atualizar
                  </Button>
                </div>

                {!printer.isElectron ? (
                  <p className="text-[11px] text-muted-foreground">
                    Abra pelo aplicativo SeuGenio.exe para listar as impressoras instaladas no Windows.
                  </p>
                ) : printer.loadingElectron ? (
                  <div className="flex items-center gap-2 rounded-md border bg-background px-2.5 py-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Procurando impressoras do Windows…
                  </div>
                ) : systemPrinters.length === 0 ? (
                  <p className="text-[11px] text-destructive">
                    Nenhuma impressora instalada foi retornada pelo Windows. Verifique se a impressora aparece em Configurações do Windows → Impressoras e scanners.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {systemPrinters.map((sysPrinter: any) => {
                      const checked = draft.deviceName === sysPrinter.name;
                      return (
                        <button
                          key={sysPrinter.name}
                          type="button"
                          className={`w-full rounded-md border px-2.5 py-2 text-left transition-colors ${checked ? "border-primary bg-primary/10" : "bg-background hover:bg-muted/50"}`}
                          onClick={() => setDraft({
                            ...draft,
                            deviceName: sysPrinter.name,
                            name: draft.name || sysPrinter.displayName || sysPrinter.name,
                          })}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold">{sysPrinter.displayName || sysPrinter.name}</span>
                            {sysPrinter.isDefault ? (
                              <span className="shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Padrão</span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{sysPrinter.name}</p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Campos de rede */}
            {draft.conn === "network" && (
              <div className="grid grid-cols-3 gap-3 rounded-lg border bg-muted/30 p-3">
                <div className="space-y-1.5 col-span-2">
                  <Label className="text-sm font-medium">IP ou hostname</Label>
                  <Input
                    placeholder="192.168.0.100"
                    value={draft.host}
                    onChange={(e) => setDraft({ ...draft, host: e.target.value })}
                    maxLength={253}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Porta</Label>
                  <Input
                    type="number"
                    min={1}
                    max={65535}
                    value={draft.port}
                    onChange={(e) => setDraft({ ...draft, port: parseInt(e.target.value) || 9100 })}
                  />
                </div>
              </div>
            )}

            {/* Lista de dispositivos USB (Web Serial) */}
            {draft.conn === "usb" && (
              <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium flex items-center gap-1.5">
                    <Usb className="h-3.5 w-3.5" /> Dispositivos detectados
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={refreshSerialPorts}
                    disabled={scanning || !webSerialSupported}
                  >
                    {scanning ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                    Atualizar
                  </Button>
                </div>

                {!webSerialSupported ? (
                  <p className="text-[11px] text-destructive">
                    Seu navegador não suporta Web Serial. Use Chrome ou Edge no desktop.
                  </p>
                ) : serialPorts.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    Nenhum dispositivo autorizado ainda. Clique em "Procurar impressora" e selecione
                    sua térmica no diálogo do Chrome.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {serialPorts.map((port, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between rounded-md border bg-background px-2.5 py-1.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="text-xs font-medium truncate">
                            {formatPort(port, idx)}
                          </span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">Autorizado</span>
                      </li>
                    ))}
                  </ul>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={requestSerialPermission}
                  disabled={!webSerialSupported}
                >
                  <Plus className="h-3.5 w-3.5" /> Procurar impressora
                </Button>
              </div>
            )}

            {/* Nome */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Nome (opcional)</Label>
              <Input
                placeholder="Ex: Impressora da Cozinha"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>

            {/* Setor + Largura */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Setor</Label>
                <Select
                  value={draft.role}
                  onValueChange={(v: Role) => setDraft({ ...draft, role: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Geral (Tudo)</SelectItem>
                    <SelectItem value="kitchen">Cozinha</SelectItem>
                    <SelectItem value="bar">Bar / Bebidas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Largura</Label>
                <Select
                  value={draft.paperWidth}
                  onValueChange={(v: "58" | "80") => setDraft({ ...draft, paperWidth: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="58">58mm</SelectItem>
                    <SelectItem value="80">80mm</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Cópias</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={draft.copies}
                  onChange={(e) =>
                    setDraft({ ...draft, copies: Math.max(1, Math.min(5, parseInt(e.target.value) || 1)) })
                  }
                />
              </div>
            </div>

            {/* Opções */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5" /> Opções de impressão
              </Label>
              <div className="rounded-lg border divide-y">
                <ToggleRow
                  label="Canhoto da cozinha"
                  checked={draft.kitchenStub}
                  onChange={(v) => setDraft({ ...draft, kitchenStub: v })}
                />
                <ToggleRow
                  label="Canhoto do motoboy"
                  checked={draft.motoboyStub}
                  onChange={(v) => setDraft({ ...draft, motoboyStub: v })}
                />
                <ToggleRow
                  label="Impressora padrão para NFC-e"
                  checked={draft.defaultNfce}
                  onChange={(v) => setDraft({ ...draft, defaultNfce: v })}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-md bg-muted/40 p-2.5 text-[11px] text-muted-foreground">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              Ao adicionar, a impressão automática será ativada para que as comandas saiam sozinhas.
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Conectar e adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <PrinterDebugPanel />
    </div>
  );
}

function ToggleRow({
  label, checked, onChange,
}: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <Label className="text-sm font-normal">{label}</Label>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function TestButton({
  status, error, onClick,
}: {
  status: "idle" | "printing" | "success" | "error";
  error?: string;
  onClick: () => void;
}) {
  if (status === "printing") {
    return (
      <Button variant="outline" size="sm" className="gap-1.5" disabled>
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Enviando…
      </Button>
    );
  }
  if (status === "success") {
    return (
      <Button variant="outline" size="sm" className="gap-1.5 border-emerald-300 text-emerald-700 bg-emerald-50" onClick={onClick}>
        <CheckCircle2 className="h-3.5 w-3.5" /> Impresso
      </Button>
    );
  }
  if (status === "error") {
    return (
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 border-destructive/40 text-destructive bg-destructive/5"
        onClick={onClick}
        title={error}
      >
        <XCircle className="h-3.5 w-3.5" /> Falhou
      </Button>
    );
  }
  return (
    <Button variant="outline" size="sm" className="gap-1.5" onClick={onClick}>
      <TestTube className="h-3.5 w-3.5" /> Testar
    </Button>
  );
}

function ConnBadge({
  isSystem, connecting, connected, testStatus,
}: {
  isSystem: boolean;
  connecting: boolean;
  connected: boolean;
  testStatus: "idle" | "printing" | "success" | "error";
}) {
  if (testStatus === "printing")
    return <Pill icon={<Loader2 className="h-3 w-3 animate-spin" />} text="Imprimindo…" tone="info" />;
  if (testStatus === "success")
    return <Pill icon={<CheckCircle2 className="h-3 w-3" />} text="Impresso" tone="success" />;
  if (testStatus === "error")
    return <Pill icon={<XCircle className="h-3 w-3" />} text="Falhou" tone="danger" />;
  if (isSystem)
    return <Pill icon={<Wifi className="h-3 w-3" />} text="Pronto" tone="success" />;
  if (connecting)
    return <Pill icon={<Loader2 className="h-3 w-3 animate-spin" />} text="Conectando…" tone="info" />;
  if (connected)
    return <Pill icon={<Wifi className="h-3 w-3" />} text="Conectado" tone="success" />;
  return <Pill icon={<WifiOff className="h-3 w-3" />} text="Desconectado" tone="muted" />;
}

function Pill({ icon, text, tone }: { icon: React.ReactNode; text: string; tone: "success" | "info" | "danger" | "muted" }) {
  const cls = {
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    info: "bg-sky-50 text-sky-700 border-sky-200",
    danger: "bg-destructive/10 text-destructive border-destructive/30",
    muted: "bg-muted text-muted-foreground border-border",
  }[tone];
  return (
    <span className={`text-[10px] font-medium inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${cls}`}>
      {icon} {text}
    </span>
  );
}

function PrinterDebugPanel() {
  const [enabled, setEnabled] = useState(isPrinterDebugEnabled());
  const [logs, setLogs] = useState<PrinterLogEntry[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => subscribePrinterLogs(setLogs), []);

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Info className="h-4 w-4" /> Modo Debug de Impressão
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Registra cada comando enviado (HTML/ESC-POS) e erros no console e aqui.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Label className="text-xs">Ativar</Label>
          <Switch
            checked={enabled}
            onCheckedChange={(v) => {
              setPrinterDebugEnabled(v);
              setEnabled(v);
            }}
          />
          <Button variant="outline" size="sm" onClick={clearPrinterLogs}>
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Limpar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhum log ainda. {enabled ? "Envie uma impressão para registrar." : "Ative o debug para registrar comandos."}
          </p>
        ) : (
          <div className="max-h-96 overflow-y-auto space-y-1 text-xs font-mono">
            {logs.map((l) => {
              const isOpen = expanded === l.id;
              const color =
                l.level === "error"
                  ? "border-destructive/40 bg-destructive/5 text-destructive"
                  : l.level === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-border bg-muted/30";
              return (
                <div key={l.id} className={`border rounded px-2 py-1.5 ${color}`}>
                  <button
                    className="w-full flex items-center justify-between gap-2 text-left"
                    onClick={() => setExpanded(isOpen ? null : l.id)}
                  >
                    <span className="truncate">
                      <span className="opacity-60">{new Date(l.timestamp).toLocaleTimeString()}</span>{" "}
                      <strong>{l.action}</strong>
                      {l.printerName ? ` → ${l.printerName}` : ""}
                      {l.format ? ` [${l.format}]` : ""}
                      {l.error ? ` — ${l.error}` : ""}
                    </span>
                    <span className="opacity-60">{isOpen ? "▾" : "▸"}</span>
                  </button>
                  {isOpen && (
                    <pre className="mt-2 whitespace-pre-wrap break-all text-[10px] opacity-80 max-h-60 overflow-auto">
{JSON.stringify({ meta: l.meta, payloadSize: l.payloadSize, payloadPreview: l.payloadPreview }, null, 2)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}