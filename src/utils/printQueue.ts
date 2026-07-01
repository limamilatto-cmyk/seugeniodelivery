import type { OrderToPrint } from "@/hooks/useThermalPrinter";

/**
 * Persistent print queue (localStorage) with auto-retry.
 *
 * - Jobs survive page reloads / browser restarts.
 * - Retries on failure (exponential backoff up to MAX_ATTEMPTS).
 * - When the printer is offline, jobs stay queued and are reprocessed
 *   automatically as soon as it reconnects (or every TICK_MS).
 */

export interface PrintJob {
  id: string;
  storeId: string;
  order: OrderToPrint;
  attempts: number;
  nextAt: number; // epoch ms
  createdAt: number;
  lastError?: string;
}

const KEY = (storeId: string) => `print_queue_${storeId}`;
const HIST_KEY = (storeId: string) => `print_queue_history_${storeId}`;
const DAY_KEY = (storeId: string) => `print_queue_day_${storeId}`;
const MAX_ATTEMPTS = 10;
const TICK_MS = 15_000;

/** Zera fila e histórico automaticamente a cada novo dia (00:00 local). */
function resetIfNewDay(storeId: string) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const last = localStorage.getItem(DAY_KEY(storeId));
    if (last !== today) {
      localStorage.setItem(DAY_KEY(storeId), today);
      localStorage.setItem(KEY(storeId), "[]");
      localStorage.setItem(HIST_KEY(storeId), "[]");
      window.dispatchEvent(new CustomEvent("print-queue:changed", { detail: { storeId } }));
    }
  } catch {}
}
export interface PrintHistoryEntry {
  id: string;
  orderNumber: number;
  customerName: string;
  status: "success" | "failed";
  attempts: number;
  error?: string;
  at: number;
}

function readHistory(storeId: string): PrintHistoryEntry[] {
  try {
    resetIfNewDay(storeId);
    return JSON.parse(localStorage.getItem(HIST_KEY(storeId)) || "[]");
  } catch {
    return [];
  }
}

function pushHistory(storeId: string, entry: PrintHistoryEntry) {
  const hist = [entry, ...readHistory(storeId)].slice(0, 50);
  localStorage.setItem(HIST_KEY(storeId), JSON.stringify(hist));
  window.dispatchEvent(new CustomEvent("print-queue:changed", { detail: { storeId } }));
}

export function getHistory(storeId: string): PrintHistoryEntry[] {
  return readHistory(storeId);
}

export function clearHistory(storeId: string) {
  localStorage.setItem(HIST_KEY(storeId), "[]");
  window.dispatchEvent(new CustomEvent("print-queue:changed", { detail: { storeId } }));
}


type Printer = {
  connected: boolean;
  printOrder: (o: OrderToPrint) => Promise<boolean>;
};

function read(storeId: string): PrintJob[] {
  try {
    resetIfNewDay(storeId);
    return JSON.parse(localStorage.getItem(KEY(storeId)) || "[]");
  } catch {
    return [];
  }
}

function write(storeId: string, jobs: PrintJob[]) {
  localStorage.setItem(KEY(storeId), JSON.stringify(jobs));
  window.dispatchEvent(new CustomEvent("print-queue:changed", { detail: { storeId } }));
}

export function enqueuePrintJob(storeId: string, order: OrderToPrint): PrintJob {
  const jobs = read(storeId);
  const job: PrintJob = {
    id: `${order.orderNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    storeId,
    order,
    attempts: 0,
    nextAt: Date.now(),
    createdAt: Date.now(),
  };
  jobs.push(job);
  write(storeId, jobs);
  return job;
}

export function getQueue(storeId: string): PrintJob[] {
  return read(storeId);
}

export function removeJob(storeId: string, jobId: string) {
  write(storeId, read(storeId).filter((j) => j.id !== jobId));
}

export function clearQueue(storeId: string) {
  write(storeId, []);
}

let processing = false;

export async function processQueue(storeId: string, printer: Printer): Promise<void> {
  if (processing) return;
  processing = true;
  try {
    if (!printer.connected) return;
    const now = Date.now();
    const jobs = read(storeId);
    const remaining: PrintJob[] = [];

    for (const job of jobs) {
      if (job.nextAt > now) {
        remaining.push(job);
        continue;
      }
      try {
        const ok = await printer.printOrder(job.order);
        if (ok) {
          pushHistory(storeId, {
            id: job.id,
            orderNumber: job.order.orderNumber,
            customerName: job.order.customerName,
            status: "success",
            attempts: job.attempts + 1,
            at: Date.now(),
          });
          continue;
        }
        throw new Error("printOrder returned false");
      } catch (err: any) {
        const attempts = job.attempts + 1;
        if (attempts >= MAX_ATTEMPTS) {
          pushHistory(storeId, {
            id: job.id,
            orderNumber: job.order.orderNumber,
            customerName: job.order.customerName,
            status: "failed",
            attempts,
            error: err?.message || String(err),
            at: Date.now(),
          });
          continue;
        }
        const backoff = Math.min(5 * 60_000, 5_000 * 2 ** attempts); // up to 5min
        remaining.push({
          ...job,
          attempts,
          nextAt: Date.now() + backoff,
          lastError: err?.message || String(err),
        });
      }
    }
    write(storeId, remaining);
  } finally {
    processing = false;
  }
}

/**
 * Starts a poller that drains the queue while the page is open.
 * Returns an unsubscribe function.
 */
export function startQueueWorker(storeId: string, getPrinter: () => Printer): () => void {
  const tick = () => {
    resetIfNewDay(storeId);
    processQueue(storeId, getPrinter()).catch(() => {});
  };
  const interval = setInterval(tick, TICK_MS);
  const onOnline = () => tick();
  const onChange = (e: Event) => {
    if ((e as CustomEvent).detail?.storeId === storeId) tick();
  };
  window.addEventListener("online", onOnline);
  window.addEventListener("print-queue:changed", onChange);
  tick();
  return () => {
    clearInterval(interval);
    window.removeEventListener("online", onOnline);
    window.removeEventListener("print-queue:changed", onChange);
  };
}
