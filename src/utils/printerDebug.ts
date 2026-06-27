// Printer debug logger — registra comandos de impressão (HTML/ESC-POS) e erros.
// Persistido em localStorage e observável via subscribe().

export type PrinterLogLevel = "info" | "success" | "error";

export interface PrinterLogEntry {
  id: string;
  timestamp: string;
  level: PrinterLogLevel;
  action: string; // ex: "printOrder", "printTest", "printHTML"
  printerName?: string;
  format?: "html" | "escpos" | "raw";
  payloadPreview?: string; // truncado
  payloadSize?: number;
  error?: string;
  meta?: Record<string, any>;
}

const STORAGE_KEY = "printer_debug_logs";
const ENABLED_KEY = "printer_debug_enabled";
const MAX_LOGS = 100;
const PREVIEW_LEN = 600;

type Listener = (logs: PrinterLogEntry[]) => void;
const listeners = new Set<Listener>();

function read(): PrinterLogEntry[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function write(logs: PrinterLogEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs.slice(0, MAX_LOGS)));
  } catch {}
  listeners.forEach((l) => l(logs));
}

export function isPrinterDebugEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) === "1";
}

export function setPrinterDebugEnabled(enabled: boolean) {
  localStorage.setItem(ENABLED_KEY, enabled ? "1" : "0");
}

export function getPrinterLogs(): PrinterLogEntry[] {
  return read();
}

export function clearPrinterLogs() {
  write([]);
}

export function subscribePrinterLogs(fn: Listener): () => void {
  listeners.add(fn);
  fn(read());
  return () => {
    listeners.delete(fn);
  };
}

export function printerLog(entry: Omit<PrinterLogEntry, "id" | "timestamp">) {
  if (!isPrinterDebugEnabled() && entry.level !== "error") return;

  const full: PrinterLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    ...entry,
    payloadPreview: entry.payloadPreview
      ? entry.payloadPreview.slice(0, PREVIEW_LEN)
      : undefined,
  };

  const tag = `[Printer:${entry.action}]`;
  if (entry.level === "error") {
    // eslint-disable-next-line no-console
    console.error(tag, entry.error || "", full);
  } else {
    // eslint-disable-next-line no-console
    console.log(tag, full);
  }

  write([full, ...read()]);
}