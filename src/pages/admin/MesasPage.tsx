import React, { useState, useEffect, useCallback, useMemo, createElement } from "react";
import { createRoot } from "react-dom/client";
import { useOutletContext } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CreditCard as CreditCardIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Plus,
  QrCode,
  Trash2,
  Users,
  CheckCircle,
  RefreshCw,
  Download,
  Search,
  Clock,
  UtensilsCrossed,
  ArrowRightLeft,
  Receipt,
  Filter,
  FileDown,
  Palette,
  Bell,
  BellOff,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { jsPDF } from "jspdf";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import { playOrderNotificationSound } from "@/utils/notificationSound";

interface StoreTable {
  id: string;
  number: number;
  name: string | null;
  status: string;
  current_order_id: string | null;
  created_at: string;
}

interface TableOrder {
  id: string;
  order_number: number;
  customer_name: string;
  total: number;
  status: string;
  created_at: string;
  items: any[];
}

interface TableCall {
  id: string;
  table_id: string;
  table_number: number;
  status: string;
  type: string;
  created_at: string;
}

export default function MesasPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const [tables, setTables] = useState<StoreTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTableCount, setNewTableCount] = useState(1);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [qrTable, setQrTable] = useState<StoreTable | null>(null);
  const [tableOrders, setTableOrders] = useState<Record<string, TableOrder>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "free" | "occupied">("all");
  const [transferFrom, setTransferFrom] = useState<StoreTable | null>(null);
  const [qrFgColor, setQrFgColor] = useState(() => localStorage.getItem("qr-fg-color") || "#1a3a6b");
  const [qrBgColor, setQrBgColor] = useState(() => localStorage.getItem("qr-bg-color") || "#ffffff");
  const [tableCalls, setTableCalls] = useState<TableCall[]>([]);
  const [callWaiterEnabled, setCallWaiterEnabled] = useState(true);
  const [callPaymentEnabled, setCallPaymentEnabled] = useState(true);

  useEffect(() => {
    if (store) {
      setCallWaiterEnabled((store as any).table_call_waiter ?? true);
      setCallPaymentEnabled((store as any).table_call_payment ?? true);
    }
  }, [store]);

  const baseUrl = window.location.origin;

  const fetchTables = useCallback(async () => {
    if (!store) return;
    const { data, error } = await supabase
      .from("store_tables")
      .select("*")
      .eq("store_id", store.id)
      .order("number");

    if (error) {
      toast({ title: "Erro ao carregar mesas", description: error.message, variant: "destructive" });
    } else {
      setTables((data || []) as StoreTable[]);
      const occupiedTables = (data || []).filter((t: any) => t.current_order_id);
      if (occupiedTables.length > 0) {
        const orderIds = occupiedTables.map((t: any) => t.current_order_id);
        const { data: orders } = await supabase
          .from("store_orders")
          .select("id, order_number, customer_name, total, status, created_at, items")
          .in("id", orderIds);

        const orderMap: Record<string, TableOrder> = {};
        (orders || []).forEach((o: any) => { orderMap[o.id] = o as TableOrder; });
        setTableOrders(orderMap);
      }
    }
    setLoading(false);
  }, [store, toast]);

  useEffect(() => { fetchTables(); }, [fetchTables]);

  // Fetch pending waiter calls
  const fetchCalls = useCallback(async () => {
    if (!store) return;
    const { data } = await supabase
      .from("table_calls" as any)
      .select("*")
      .eq("store_id", store.id)
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    setTableCalls((data || []) as unknown as TableCall[]);
  }, [store]);

  useEffect(() => { fetchCalls(); }, [fetchCalls]);

  const handleDismissCall = async (callId: string) => {
    await supabase.from("table_calls" as any).update({ status: "answered" }).eq("id", callId);
    setTableCalls((prev) => prev.filter((c) => c.id !== callId));
  };

  const handleDismissAllCalls = async () => {
    if (tableCalls.length === 0) return;
    const ids = tableCalls.map((c) => c.id);
    await supabase.from("table_calls" as any).update({ status: "answered" }).in("id", ids);
    setTableCalls([]);
  };

  // Realtime — table status changes + waiter calls
  useEffect(() => {
    if (!store) return;
    const channel = supabase
      .channel(`admin-tables-${store.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "store_tables", filter: `store_id=eq.${store.id}` }, (payload) => {
        const updated = payload.new as any;
        const old = payload.old as any;
        if (old.status === "free" && updated.status === "occupied") {
          playOrderNotificationSound();
          toast({ title: "🔔 Novo pedido na mesa!", description: `Mesa ${updated.number} recebeu um pedido.` });
        }
        fetchTables();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "store_tables", filter: `store_id=eq.${store.id}` }, () => fetchTables())
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "store_tables", filter: `store_id=eq.${store.id}` }, () => fetchTables())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "table_calls", filter: `store_id=eq.${store.id}` }, (payload) => {
        const call = payload.new as any;
        playOrderNotificationSound();
        const isPayment = call.type === "payment";
        toast({
          title: isPayment ? "💳 Pagamento solicitado!" : "🔔 Garçom chamado!",
          description: `Mesa ${call.table_number} ${isPayment ? "quer pagar no cartão." : "está chamando o garçom."}`,
        });
        fetchCalls();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "table_calls", filter: `store_id=eq.${store.id}` }, () => {
        fetchCalls();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [store, fetchTables, fetchCalls, toast]);

  const handleAddTables = async () => {
    if (!store || newTableCount < 1) return;
    const maxNumber = tables.length > 0 ? Math.max(...tables.map((t) => t.number)) : 0;
    const newTables = Array.from({ length: newTableCount }, (_, i) => ({
      store_id: store.id,
      number: maxNumber + i + 1,
      name: `Mesa ${maxNumber + i + 1}`,
      status: "free",
    }));
    const { error } = await supabase.from("store_tables").insert(newTables);
    if (error) {
      toast({ title: "Erro ao criar mesas", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `${newTableCount} mesa(s) criada(s)!` });
      setShowAddDialog(false);
      setNewTableCount(1);
      fetchTables();
    }
  };

  const handleDeleteTable = async (table: StoreTable) => {
    if (table.status === "occupied") {
      toast({ title: "Mesa ocupada", description: "Não é possível excluir uma mesa ocupada.", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("store_tables").delete().eq("id", table.id);
    if (error) {
      toast({ title: "Erro ao excluir mesa", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `Mesa ${table.number} excluída` });
      fetchTables();
    }
  };

  const handleFreeTable = async (table: StoreTable) => {
    const { error } = await supabase
      .from("store_tables")
      .update({ status: "free", current_order_id: null })
      .eq("id", table.id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `Mesa ${table.number} liberada!` });
      fetchTables();
    }
  };

  const handleTransferTable = async (targetTable: StoreTable) => {
    if (!transferFrom || !transferFrom.current_order_id) return;
    if (targetTable.status === "occupied") {
      toast({ title: "Mesa destino ocupada", description: "Escolha uma mesa livre.", variant: "destructive" });
      return;
    }

    // Move order to target table
    const { error: orderError } = await supabase
      .from("store_orders")
      .update({ table_id: targetTable.id })
      .eq("id", transferFrom.current_order_id);

    if (orderError) {
      toast({ title: "Erro ao transferir", description: orderError.message, variant: "destructive" });
      return;
    }

    // Update table statuses
    await supabase.from("store_tables").update({ status: "occupied", current_order_id: transferFrom.current_order_id }).eq("id", targetTable.id);
    await supabase.from("store_tables").update({ status: "free", current_order_id: null }).eq("id", transferFrom.id);

    toast({ title: `Mesa ${transferFrom.number} → Mesa ${targetTable.number}`, description: "Pedido transferido com sucesso!" });
    setTransferFrom(null);
    fetchTables();
  };

  const getQrUrl = (table: StoreTable) =>
    `${baseUrl}/${store.slug}?mesa=${table.number}&table_id=${table.id}`;

  const handleDownloadQR = (table: StoreTable) => {
    const svg = document.getElementById(`qr-${table.id}`);
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => {
      canvas.width = 512;
      canvas.height = 612;
      if (ctx) {
        ctx.fillStyle = qrBgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 56, 30, 400, 400);
        ctx.fillStyle = qrFgColor;
        ctx.font = "bold 32px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Mesa ${table.number}`, canvas.width / 2, 480);
        ctx.font = "18px sans-serif";
        ctx.fillStyle = "#666666";
        ctx.fillText(store.name, canvas.width / 2, 520);
        ctx.fillText("Escaneie para fazer seu pedido", canvas.width / 2, 555);
      }
      const link = document.createElement("a");
      link.download = `mesa-${table.number}-qrcode.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const getElapsedTime = (createdAt: string) => {
    const diff = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}min`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h${mins % 60}min`;
  };

  const handleDownloadAllQR = async () => {
    if (tables.length === 0) return;
    toast({ title: "Gerando PDF...", description: "Aguarde enquanto os QR codes são processados." });

    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = 210;
    const pageH = 297;
    const cols = 2;
    const rows = 3;
    const cellW = pageW / cols;
    const cellH = pageH / rows;
    const qrSize = 55;

    for (let i = 0; i < tables.length; i++) {
      const table = tables[i];
      const col = i % (cols * rows) % cols;
      const row = Math.floor((i % (cols * rows)) / cols);

      if (i > 0 && i % (cols * rows) === 0) pdf.addPage();

      const cx = col * cellW + cellW / 2;
      const cy = row * cellH + cellH / 2;

      // Border
      pdf.setDrawColor(200);
      pdf.setLineDashPattern([2, 2], 0);
      pdf.rect(col * cellW + 5, row * cellH + 5, cellW - 10, cellH - 10);

      // QR — render offscreen SVG to canvas
      const url = getQrUrl(table);
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");

      // Create temp QR SVG
      const svgNS = "http://www.w3.org/2000/svg";
      const container = document.createElement("div");
      container.style.position = "absolute";
      container.style.left = "-9999px";
      document.body.appendChild(container);

      // Use existing hidden QR or generate inline
      const tempId = `qr-pdf-${table.id}`;
      const existing = document.getElementById(`qr-${table.id}`);
      let svgEl: SVGElement;

      if (existing) {
        svgEl = existing as unknown as SVGElement;
      } else {
        // Render a temporary QRCodeSVG
        const { QRCodeSVG: QR } = await import("qrcode.react");
        const wrapper = document.createElement("div");
        container.appendChild(wrapper);
        const root = createRoot(wrapper);
        root.render(createElement(QR, { id: tempId, value: url, size: 400, level: "H", includeMargin: true }));
        await new Promise((r) => setTimeout(r, 100));
        svgEl = document.getElementById(tempId) as unknown as SVGElement;
      }

      if (svgEl) {
        const svgData = new XMLSerializer().serializeToString(svgEl);
        const img = new Image();
        await new Promise<void>((resolve) => {
          img.onload = () => {
            if (ctx) {
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, 512, 512);
              ctx.drawImage(img, 0, 0, 512, 512);
            }
            resolve();
          };
          img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
        });

        const imgData = canvas.toDataURL("image/png");
        pdf.addImage(imgData, "PNG", cx - qrSize / 2, cy - qrSize / 2 - 10, qrSize, qrSize);
      }

      document.body.removeChild(container);

      // Table number
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(22);
      pdf.setTextColor(0);
      pdf.text(`Mesa ${table.number}`, cx, cy + qrSize / 2 + 2, { align: "center" });

      // Store name
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      pdf.setTextColor(100);
      pdf.text(store.name, cx, cy + qrSize / 2 + 10, { align: "center" });

      // Instruction
      pdf.setFontSize(9);
      pdf.text("Escaneie para fazer seu pedido", cx, cy + qrSize / 2 + 16, { align: "center" });
    }

    pdf.save(`mesas-qrcodes-${store.slug}.pdf`);
    toast({ title: "PDF gerado!", description: `${tables.length} QR codes exportados.` });
  };

  // Filtered tables
  const filteredTables = useMemo(() => {
    let result = tables;
    if (statusFilter !== "all") {
      result = result.filter((t) => t.status === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      result = result.filter((t) => String(t.number).includes(q) || (t.name || "").toLowerCase().includes(q.toLowerCase()));
    }
    return result;
  }, [tables, statusFilter, searchQuery]);

  const freeTables = tables.filter((t) => t.status === "free").length;
  const occupiedTables = tables.filter((t) => t.status === "occupied").length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Mesas</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie suas mesas e QR codes para pedidos presenciais
          </p>
        </div>
        <div className="flex items-center gap-2">
          {tables.length > 0 && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleDownloadAllQR}>
              <FileDown className="h-4 w-4" />
              <span className="hidden sm:inline">Baixar todos QR</span>
            </Button>
          )}
          <Button variant="outline" size="icon" onClick={fetchTables}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Mesas
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Adicionar Mesas</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Quantas mesas deseja criar?</Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={newTableCount}
                    onChange={(e) => setNewTableCount(Math.max(1, parseInt(e.target.value) || 1))}
                  />
                </div>
                <Button className="w-full" onClick={handleAddTables}>
                  Criar {newTableCount} mesa(s)
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Call toggles */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-card p-4">
        <span className="text-sm font-medium text-muted-foreground">Botões visíveis para o cliente:</span>
        <div className="flex items-center gap-2">
          <Switch
            checked={callWaiterEnabled}
            onCheckedChange={async (checked) => {
              if (!store) return;
              setCallWaiterEnabled(checked);
              await supabase.from("stores").update({ table_call_waiter: checked } as any).eq("id", store.id);
              toast({ title: checked ? "Chamar Garçom ativado" : "Chamar Garçom desativado" });
            }}
          />
          <span className="text-sm">🔔 Chamar Garçom</span>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            checked={callPaymentEnabled}
            onCheckedChange={async (checked) => {
              if (!store) return;
              setCallPaymentEnabled(checked);
              await supabase.from("stores").update({ table_call_payment: checked } as any).eq("id", store.id);
              toast({ title: checked ? "Pagar no Cartão ativado" : "Pagar no Cartão desativado" });
            }}
          />
          <span className="text-sm">💳 Pagar no Cartão</span>
        </div>
      </div>

      {/* Como funciona - visual guide */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b bg-muted/30">
          <h3 className="text-sm font-bold flex items-center gap-2">📋 Como funciona para o cliente na mesa</h3>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="flex flex-col items-center text-center gap-2 p-3 rounded-lg bg-muted/20">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-2xl">📱</div>
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">1</div>
              <p className="text-xs font-semibold">Escaneia o QR Code</p>
              <p className="text-[10px] text-muted-foreground">O cliente aponta a câmera para o QR code impresso na mesa</p>
            </div>
            <div className="flex flex-col items-center text-center gap-2 p-3 rounded-lg bg-muted/20">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-2xl">🍽️</div>
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">2</div>
              <p className="text-xs font-semibold">Abre o Cardápio Digital</p>
              <p className="text-[10px] text-muted-foreground">O cardápio abre no celular com todos os produtos e preços</p>
            </div>
            <div className="flex flex-col items-center text-center gap-2 p-3 rounded-lg bg-warning/10">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/20 text-2xl">🔔</div>
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-warning text-warning-foreground text-xs font-bold">3</div>
              <p className="text-xs font-semibold">Chama o Garçom</p>
              <p className="text-[10px] text-muted-foreground">Botão flutuante no cardápio — você recebe a notificação aqui</p>
            </div>
            <div className="flex flex-col items-center text-center gap-2 p-3 rounded-lg bg-primary/5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20 text-2xl">💳</div>
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">4</div>
              <p className="text-xs font-semibold">Pede a Conta</p>
              <p className="text-[10px] text-muted-foreground">Solicita pagamento no cartão — você leva a maquininha</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card
          className={`cursor-pointer transition-all ${statusFilter === "all" ? "ring-2 ring-primary" : ""}`}
          onClick={() => setStatusFilter("all")}
        >
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <UtensilsCrossed className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold">{tables.length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-all ${statusFilter === "free" ? "ring-2 ring-success" : ""}`}
          onClick={() => setStatusFilter(statusFilter === "free" ? "all" : "free")}
        >
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
              <CheckCircle className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-success">{freeTables}</p>
              <p className="text-xs text-muted-foreground">Livres</p>
            </div>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-all ${statusFilter === "occupied" ? "ring-2 ring-warning" : ""}`}
          onClick={() => setStatusFilter(statusFilter === "occupied" ? "all" : "occupied")}
        >
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
              <Users className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-warning">{occupiedTables}</p>
              <p className="text-xs text-muted-foreground">Ocupadas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transfer mode banner */}
      {transferFrom && (
        <div className="flex items-center gap-3 rounded-lg border border-primary bg-primary/5 px-4 py-3">
          <ArrowRightLeft className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium">
            Transferindo <strong>Mesa {transferFrom.number}</strong> — clique na mesa de destino
          </span>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setTransferFrom(null)}>
            Cancelar
          </Button>
        </div>
      )}

      {/* Waiter & Payment calls */}
      {tableCalls.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-warning animate-bounce" />
              <span className="text-sm font-bold text-warning">
                {tableCalls.length} {tableCalls.length === 1 ? "chamada" : "chamadas"} pendente{tableCalls.length > 1 ? "s" : ""}
              </span>
            </div>
            {tableCalls.length > 1 && (
              <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={handleDismissAllCalls}>
                <BellOff className="h-3.5 w-3.5" />
                Dispensar todas
              </Button>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {tableCalls.map((call) => {
              const isPayment = call.type === "payment";
              return (
                <div
                  key={call.id}
                  className={`flex items-center justify-between rounded-lg border px-4 py-3 animate-pulse ${
                    isPayment ? "border-primary/50 bg-primary/10" : "border-warning/50 bg-warning/10"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-display text-lg font-bold ${
                      isPayment ? "bg-primary/20 text-primary" : "bg-warning/20 text-warning"
                    }`}>
                      {isPayment ? "💳" : call.table_number}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Mesa {call.table_number}</p>
                      <p className="text-xs text-muted-foreground">
                        {isPayment ? "💳 Pagamento no cartão" : "🔔 Garçom"} • <Clock className="inline h-3 w-3 mr-0.5" />
                        {getElapsedTime(call.created_at)}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className={`text-xs ${isPayment ? "border-primary/40 text-primary hover:bg-primary/20" : "border-warning/40 text-warning hover:bg-warning/20"}`}
                    onClick={() => handleDismissCall(call.id)}
                  >
                    <BellOff className="mr-1 h-3 w-3" />
                    Atender
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar mesa por número..."
          className="pl-9 h-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Tables Grid */}
      {tables.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
          <QrCode className="h-12 w-12 text-muted-foreground/50 mb-3" />
          <h3 className="text-lg font-semibold">Nenhuma mesa cadastrada</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Crie mesas para gerar QR codes e receber pedidos presenciais.
          </p>
        </div>
      ) : filteredTables.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border-2 border-dashed py-12 text-sm text-muted-foreground">
          Nenhuma mesa encontrada com esse filtro.
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredTables.map((table) => {
            const order = table.current_order_id ? tableOrders[table.current_order_id] : null;
            const isOccupied = table.status === "occupied";
            const isTransferTarget = transferFrom && !isOccupied && transferFrom.id !== table.id;
            const pendingCall = tableCalls.find((c) => c.table_id === table.id);

            return (
              <Card
                key={table.id}
                onClick={() => {
                  if (transferFrom && isTransferTarget) handleTransferTable(table);
                }}
                className={`relative overflow-hidden transition-all hover:shadow-md ${
                  pendingCall
                    ? "border-destructive/60 bg-destructive/5 ring-2 ring-destructive/40"
                    : isOccupied
                      ? "border-warning/50 bg-warning/5"
                      : "border-success/30 bg-success/5"
                } ${isTransferTarget ? "ring-2 ring-primary ring-offset-2 cursor-pointer animate-pulse" : ""}`}
              >
                {/* Call indicator */}
                {pendingCall && (
                  <div className={`absolute top-0 left-0 right-0 text-[10px] font-semibold text-center py-1 flex items-center justify-center gap-1 animate-pulse ${
                    pendingCall.type === "payment" ? "bg-primary/90 text-primary-foreground" : "bg-destructive/90 text-destructive-foreground"
                  }`}>
                    {pendingCall.type === "payment" ? (
                      <><CreditCardIcon className="h-3 w-3" /> Pagamento cartão • {getElapsedTime(pendingCall.created_at)}</>
                    ) : (
                      <><Bell className="h-3 w-3" /> Garçom chamado • {getElapsedTime(pendingCall.created_at)}</>
                    )}
                  </div>
                )}
                <CardContent className={`p-4 space-y-3 ${pendingCall ? "pt-8" : ""}`}>
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-display text-lg font-bold ${
                        pendingCall ? "bg-destructive/15 text-destructive" : isOccupied ? "bg-warning/15 text-warning" : "bg-success/15 text-success"
                      }`}>
                        {table.number}
                      </div>
                    </div>
                    {pendingCall ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-[10px] h-6 px-2 border-destructive/40 text-destructive hover:bg-destructive/10"
                        onClick={(e) => { e.stopPropagation(); handleDismissCall(pendingCall.id); }}
                      >
                        <BellOff className="mr-1 h-3 w-3" />
                        Atender
                      </Button>
                    ) : (
                      <Badge variant="outline" className={`text-[10px] ${
                        isOccupied
                          ? "border-warning/40 text-warning bg-warning/10"
                          : "border-success/40 text-success bg-success/10"
                      }`}>
                        {isOccupied ? "Ocupada" : "Livre"}
                      </Badge>
                    )}
                  </div>

                  {/* Order details */}
                  {isOccupied && order && (
                    <div className="rounded-lg border bg-card p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold font-display">#{order.order_number}</span>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {getElapsedTime(order.created_at)}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{order.customer_name}</p>
                      {Array.isArray(order.items) && order.items.length > 0 && (
                        <div className="text-[10px] text-muted-foreground truncate">
                          {order.items.slice(0, 3).map((i: any) => `${i.qty}× ${i.name}`).join(", ")}
                          {order.items.length > 3 && ` +${order.items.length - 3}`}
                        </div>
                      )}
                      <div className="flex items-center gap-1 pt-1 border-t">
                        <Receipt className="h-3 w-3 text-primary" />
                        <span className="text-sm font-display font-bold text-primary">
                          R$ {order.total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="outline" size="sm" className="flex-1 text-xs h-8" onClick={(e) => { e.stopPropagation(); setQrTable(table); }}>
                      <QrCode className="mr-1 h-3 w-3" />
                      QR
                    </Button>
                    {isOccupied ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-8"
                          title="Transferir mesa"
                          onClick={(e) => { e.stopPropagation(); setTransferFrom(table); }}
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 text-xs h-8 border-warning/40 text-warning hover:bg-warning/10"
                          onClick={(e) => { e.stopPropagation(); handleFreeTable(table); }}
                        >
                          Liberar
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs text-destructive hover:bg-destructive/10"
                        onClick={(e) => { e.stopPropagation(); handleDeleteTable(table); }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* QR Code Dialog */}
      <Dialog open={!!qrTable} onOpenChange={(open) => !open && setQrTable(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>QR Code — Mesa {qrTable?.number}</DialogTitle>
          </DialogHeader>
          {qrTable && (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="rounded-xl border-2 border-dashed p-4" style={{ backgroundColor: qrBgColor }}>
                <QRCodeSVG
                  id={`qr-${qrTable.id}`}
                  value={getQrUrl(qrTable)}
                  size={256}
                  level="H"
                  includeMargin
                  fgColor={qrFgColor}
                  bgColor={qrBgColor}
                  imageSettings={store.logo_url ? {
                    src: store.logo_url,
                    height: 48,
                    width: 48,
                    excavate: true,
                  } : undefined}
                />
              </div>

              {/* Color customization */}
              <div className="w-full rounded-lg border bg-muted/30 p-3 space-y-3">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Palette className="h-4 w-4 text-primary" />
                  Personalizar cores
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">Cor do QR</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={qrFgColor}
                        onChange={(e) => { setQrFgColor(e.target.value); localStorage.setItem("qr-fg-color", e.target.value); }}
                        className="h-8 w-8 rounded border cursor-pointer"
                      />
                      <Input
                        value={qrFgColor}
                        onChange={(e) => { setQrFgColor(e.target.value); localStorage.setItem("qr-fg-color", e.target.value); }}
                        className="h-8 text-xs font-mono flex-1"
                      />
                    </div>
                  </div>
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">Fundo</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={qrBgColor}
                        onChange={(e) => { setQrBgColor(e.target.value); localStorage.setItem("qr-bg-color", e.target.value); }}
                        className="h-8 w-8 rounded border cursor-pointer"
                      />
                      <Input
                        value={qrBgColor}
                        onChange={(e) => { setQrBgColor(e.target.value); localStorage.setItem("qr-bg-color", e.target.value); }}
                        className="h-8 text-xs font-mono flex-1"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {[
                    { fg: "#1a3a6b", bg: "#ffffff", label: "Azul Marinho" },
                    { fg: "#000000", bg: "#ffffff", label: "Clássico" },
                    { fg: "#dc2626", bg: "#ffffff", label: "Vermelho" },
                    { fg: "#1a3a6b", bg: "#fef3c7", label: "Dourado" },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      title={preset.label}
                      onClick={() => {
                        setQrFgColor(preset.fg);
                        setQrBgColor(preset.bg);
                        localStorage.setItem("qr-fg-color", preset.fg);
                        localStorage.setItem("qr-bg-color", preset.bg);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all hover:scale-110"
                      style={{ backgroundColor: preset.bg, borderColor: preset.fg }}
                    >
                      <div className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.fg }} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-center space-y-1">
                <p className="text-sm font-medium">Mesa {qrTable.number}</p>
                <p className="text-xs text-muted-foreground break-all max-w-[280px]">
                  {getQrUrl(qrTable)}
                </p>
              </div>
              <Button className="w-full" onClick={() => handleDownloadQR(qrTable)}>
                <Download className="mr-2 h-4 w-4" />
                Baixar QR Code
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
