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
import { Printer, Unplug, TestTube, Wifi, WifiOff, Zap, Settings2 } from "lucide-react";
import { useThermalPrinter, BAUD_RATES } from "@/hooks/useThermalPrinter";
import { useToast } from "@/hooks/use-toast";

export function PrinterStatus() {
  const printer = useThermalPrinter();
  const { toast } = useToast();

  const handleConnect = async () => {
    await printer.connect();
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

  if (!printer.isSupported) {
    return null;
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5"
        >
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
          <div className="flex items-center gap-2">
            <Printer className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Impressora Térmica</p>
              <p className="text-xs text-muted-foreground">
                {printer.connected
                  ? "Conectada via USB/Serial — imprime direto"
                  : "Nenhuma impressora conectada"}
              </p>
            </div>
          </div>

          {printer.error && (
            <p className="text-xs text-destructive bg-destructive/10 rounded-md p-2">
              {printer.error}
            </p>
          )}

          {/* Baud Rate selector — always visible */}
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

          {printer.connected ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-2.5">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-medium text-primary">
                  {printer.printerInfo?.name || "Impressora USB"}
                </span>
              </div>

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
                ✅ Já pareada! Na primeira impressão o navegador pode pedir confirmação de pareamento, depois imprime direto.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <Button
                className="w-full"
                size="sm"
                onClick={handleConnect}
                disabled={printer.connecting}
              >
                {printer.connecting ? (
                  <>
                    <div className="mr-2 h-3 w-3 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    Conectando...
                  </>
                ) : (
                  <>
                    <Printer className="mr-2 h-4 w-4" />
                    Selecionar Impressora
                  </>
                )}
              </Button>
              <p className="text-[10px] text-muted-foreground text-center">
                Ao clicar, o navegador pedirá para parear a impressora.<br />
                Depois de pareada, ela conecta sozinha nas próximas vezes e imprime direto!<br />
                Use Chrome ou Edge • Impressora USB/Serial
              </p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
