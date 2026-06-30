import { useEffect, useState, useCallback } from "react";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { useThermalPrinter } from "@/hooks/useThermalPrinter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Printer, RefreshCw, Trash2, CheckCircle2, XCircle, Clock, AlertTriangle } from "lucide-react";
import {
  getQueue,
  getHistory,
  removeJob,
  clearQueue,
  clearHistory,
  processQueue,
  type PrintJob,
  type PrintHistoryEntry,
} from "@/utils/printQueue";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export function PrintQueuePanel() {
  const { store } = useCurrentStore();
  const printer = useThermalPrinter();
  const [queue, setQueue] = useState<PrintJob[]>([]);
  const [history, setHistory] = useState<PrintHistoryEntry[]>([]);

  const refresh = useCallback(() => {
    if (!store?.id) return;
    setQueue(getQueue(store.id));
    setHistory(getHistory(store.id));
  }, [store?.id]);

  useEffect(() => {
    if (!store?.id) return;
    refresh();
    const onChange = (e: Event) => {
      if ((e as CustomEvent).detail?.storeId === store.id) refresh();
    };
    window.addEventListener("print-queue:changed", onChange);
    const interval = setInterval(refresh, 5_000);
    return () => {
      window.removeEventListener("print-queue:changed", onChange);
      clearInterval(interval);
    };
  }, [store?.id, refresh]);

  const handleRetryAll = () => {
    if (!store?.id) return;
    processQueue(store.id, printer).catch(() => {});
  };

  const succeeded = history.filter((h) => h.status === "success");
  const failed = history.filter((h) => h.status === "failed");

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Printer className="h-4 w-4" />
          Fila de Impressão
          <span
            className={`ml-2 inline-flex h-2 w-2 rounded-full ${printer.connected ? "bg-emerald-500" : "bg-red-500"}`}
            title={printer.connected ? "Impressora online" : "Impressora offline"}
          />
        </CardTitle>
        <Button variant="outline" size="sm" onClick={handleRetryAll} disabled={!printer.connected || queue.length === 0}>
          <RefreshCw className="mr-1 h-3 w-3" /> Reprocessar
        </Button>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="pending">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pending" className="gap-1">
              <Clock className="h-3 w-3" /> Pendentes <Badge variant="secondary">{queue.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="done" className="gap-1">
              <CheckCircle2 className="h-3 w-3" /> Impressos <Badge variant="secondary">{succeeded.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="errors" className="gap-1">
              <XCircle className="h-3 w-3" /> Erros <Badge variant="secondary">{failed.length}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-3">
            {queue.length === 0 ? (
              <EmptyState text="Nenhum job pendente" />
            ) : (
              <ScrollArea className="h-[280px] pr-2">
                <ul className="space-y-2">
                  {queue.map((j) => (
                    <li key={j.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                      <div className="min-w-0">
                        <div className="font-medium">
                          Pedido #{j.order.orderNumber} — {j.order.customerName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {j.attempts > 0 && (
                            <span className="mr-2 inline-flex items-center gap-1 text-amber-600">
                              <AlertTriangle className="h-3 w-3" /> {j.attempts} tentativa(s)
                            </span>
                          )}
                          Próxima: {formatDistanceToNow(j.nextAt, { addSuffix: true, locale: ptBR })}
                          {j.lastError && <span className="ml-2 text-red-600">— {j.lastError}</span>}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => store && removeJob(store.id, j.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            )}
            {queue.length > 0 && (
              <Button variant="ghost" size="sm" className="mt-2 text-xs" onClick={() => store && clearQueue(store.id)}>
                Limpar fila
              </Button>
            )}
          </TabsContent>

          <TabsContent value="done" className="mt-3">
            <HistoryList entries={succeeded} kind="success" />
            {history.length > 0 && (
              <Button variant="ghost" size="sm" className="mt-2 text-xs" onClick={() => store && clearHistory(store.id)}>
                Limpar histórico
              </Button>
            )}
          </TabsContent>

          <TabsContent value="errors" className="mt-3">
            <HistoryList entries={failed} kind="failed" />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">{text}</div>;
}

function HistoryList({ entries, kind }: { entries: PrintHistoryEntry[]; kind: "success" | "failed" }) {
  if (entries.length === 0) {
    return <EmptyState text={kind === "success" ? "Nenhum impresso ainda" : "Nenhum erro registrado"} />;
  }
  return (
    <ScrollArea className="h-[280px] pr-2">
      <ul className="space-y-2">
        {entries.map((e) => (
          <li key={e.id} className="rounded-lg border p-3 text-sm">
            <div className="flex items-center justify-between">
              <div className="font-medium">
                Pedido #{e.orderNumber} — {e.customerName}
              </div>
              <Badge variant={kind === "success" ? "default" : "destructive"}>
                {kind === "success" ? "OK" : "Falhou"}
              </Badge>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {formatDistanceToNow(e.at, { addSuffix: true, locale: ptBR })} • {e.attempts} tentativa(s)
              {e.error && <div className="mt-1 text-red-600">{e.error}</div>}
            </div>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
