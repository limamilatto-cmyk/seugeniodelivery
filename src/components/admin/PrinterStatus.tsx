import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Printer, Unplug, TestTube, Wifi, WifiOff, Zap, Settings2, Plus, RefreshCw, Check } from "lucide-react";
import { useThermalPrinter, BAUD_RATES, type PrinterInfo } from "@/hooks/useThermalPrinter";
import { useToast } from "@/hooks/use-toast";

export function PrinterStatus() {
  const printer = useThermalPrinter();
  const { toast } = useToast();

  const handleConnect = async () => {
    await printer.connect();
    // Refresh list after pairing a new device
    await printer.refreshPairedPorts();
  };

  const handleDisconnect = async () => {
    await printer.disconnect();
  };

  const handleTestPrint = async () => {
    const success = await printer.printTest();
    if (success) {
      toast({ title: "Página de teste enviada!" });
    } else {
      toast({ title: "Erro ao imprimir teste", variant: "destructive" });
    }
  };

  const handleSelectPairedPort = async (portInfo: PrinterInfo) => {
    await printer.connectToPairedPort(portInfo);
  };

  if (!printer.isSupported) {
    return null;
  }

  const isCurrentPrinter = (p: PrinterInfo) =>
    printer.connected &&
    printer.printerInfo?.vendorId === p.vendorId &&
    printer.printerInfo?.productId === p.productId;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5">
          <Printer className="h-4 w-4" />
          {printer.connected ? (
            <Badge variant="outline" className="h-5 gap-1 border-green-500/30 text-green-600 text-[10px] px-1.5">
              <Wifi className="h-2.5 w-2.5" />
              Conectada
            </Badge>
          ) : (
            <Badge variant="outline" className="h-5 gap-1 border-red-500/30 text-red-600 text-[10px] px-1.5">
              <WifiOff className="h-2.5 w-2.5" />
              Desconectada
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-center gap-2">
            <Printer className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1">
              <p className="text-sm font-medium">Impressora Térmica</p>
              <p className="text-xs text-muted-foreground">
                {printer.connected
                  ? `Conectada: ${printer.printerInfo?.name || "USB"}`
                  : "Selecione uma impressora abaixo"}
              </p>
            </div>
          </div>

          {printer.error && (
            <p className="text-xs text-destructive bg-destructive/10 rounded-md p-2">
              {printer.error}
            </p>
          )}

          {/* Impressoras pareadas */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-muted-foreground">Impressoras disponíveis</Label>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => printer.refreshPairedPorts()}
                title="Atualizar lista"
              >
                <RefreshCw className="h-3 w-3" />
              </Button>
            </div>

            {printer.pairedPorts.length > 0 ? (
              <div className="space-y-1">
                {printer.pairedPorts.map((p, i) => (
                  <button
                    key={`${p.vendorId}-${p.productId}-${i}`}
                    onClick={() => handleSelectPairedPort(p)}
                    disabled={printer.connecting || isCurrentPrinter(p)}
                    className={`w-full flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors hover:bg-accent disabled:opacity-60 ${
                      isCurrentPrinter(p)
                        ? "border-primary/30 bg-primary/5"
                        : "border-border"
                    }`}
                  >
                    <Printer className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="flex-1 truncate font-medium">{p.name}</span>
                    {isCurrentPrinter(p) && (
                      <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-muted-foreground text-center py-2">
                Nenhuma impressora pareada ainda.
              </p>
            )}

            {/* Parear nova impressora */}
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-1.5"
              onClick={handleConnect}
              disabled={printer.connecting}
            >
              {printer.connecting ? (
                <>
                  <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  Conectando...
                </>
              ) : (
                <>
                  <Plus className="h-3 w-3" />
                  Parear nova impressora
                </>
              )}
            </Button>
          </div>

          {/* Baud Rate */}
          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <div className="flex items-center gap-2">
              <Settings2 className="h-3.5 w-3.5 text-muted-foreground" />
              <Label className="text-xs">Baud Rate</Label>
            </div>
            <Select
              value={String(printer.baudRate)}
              onValueChange={(val) => printer.changeBaudRate(Number(val))}
            >
              <SelectTrigger className="w-[110px] h-7 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BAUD_RATES.map((rate) => (
                  <SelectItem key={rate} value={String(rate)}>
                    {rate.toLocaleString()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Opções quando conectado */}
          {printer.connected && (
            <div className="space-y-3">
              {/* Auto-print toggle */}
              <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                <div className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-muted-foreground" />
                  <Label htmlFor="auto-print" className="text-xs cursor-pointer">
                    Imprimir automaticamente
                  </Label>
                </div>
                <Switch
                  id="auto-print"
                  checked={printer.autoPrint}
                  onCheckedChange={printer.toggleAutoPrint}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  onClick={handleTestPrint}
                >
                  <TestTube className="mr-1 h-3 w-3" />
                  Teste
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs text-destructive hover:text-destructive"
                  onClick={handleDisconnect}
                >
                  <Unplug className="mr-1 h-3 w-3" />
                  Desconectar
                </Button>
              </div>

              <p className="text-[10px] text-muted-foreground text-center">
                ✅ Impressora salva! Ao abrir o sistema, ela reconecta automaticamente.
              </p>
            </div>
          )}

          {!printer.connected && (
            <p className="text-[10px] text-muted-foreground text-center">
              Selecione uma impressora da lista ou pareie uma nova.<br />
              A impressora selecionada será salva e reconectará automaticamente.<br />
              Use Chrome ou Edge • Impressora USB/Serial
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
