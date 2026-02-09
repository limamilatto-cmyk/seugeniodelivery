import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";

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
      // Fetch current orders for occupied tables
      const occupiedTables = (data || []).filter((t: any) => t.current_order_id);
      if (occupiedTables.length > 0) {
        const orderIds = occupiedTables.map((t: any) => t.current_order_id);
        const { data: orders } = await supabase
          .from("store_orders")
          .select("id, order_number, customer_name, total, status, created_at")
          .in("id", orderIds);
        
        const orderMap: Record<string, TableOrder> = {};
        (orders || []).forEach((o: any) => { orderMap[o.id] = o as TableOrder; });
        setTableOrders(orderMap);
      }
    }
    setLoading(false);
  }, [store, toast]);

  useEffect(() => {
    fetchTables();
  }, [fetchTables]);

  // Realtime subscription
  useEffect(() => {
    if (!store) return;
    const channel = supabase
      .channel(`admin-tables-${store.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_tables", filter: `store_id=eq.${store.id}` },
        () => fetchTables()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [store, fetchTables]);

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
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 56, 30, 400, 400);
        ctx.fillStyle = "#000000";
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Mesas</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie suas mesas e QR codes para pedidos presenciais
          </p>
        </div>
        <div className="flex items-center gap-2">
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

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold">{tables.length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-600">{freeTables}</p>
              <p className="text-xs text-muted-foreground">Livres</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/30">
              <Users className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-orange-600">{occupiedTables}</p>
              <p className="text-xs text-muted-foreground">Ocupadas</p>
            </div>
          </CardContent>
        </Card>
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
      ) : (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {tables.map((table) => {
            const order = table.current_order_id ? tableOrders[table.current_order_id] : null;
            const isOccupied = table.status === "occupied";

            return (
              <Card
                key={table.id}
                className={`relative overflow-hidden transition-all ${
                  isOccupied
                    ? "border-orange-400 bg-orange-50 dark:bg-orange-950/20"
                    : "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20"
                }`}
              >
                <CardContent className="p-4 space-y-3">
                  {/* Table Number */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold">{table.number}</span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isOccupied
                            ? "bg-orange-200 text-orange-800 dark:bg-orange-800 dark:text-orange-200"
                            : "bg-emerald-200 text-emerald-800 dark:bg-emerald-800 dark:text-emerald-200"
                        }`}
                      >
                        {isOccupied ? "Ocupada" : "Livre"}
                      </span>
                    </div>
                  </div>

                  {/* Order info */}
                  {isOccupied && order && (
                    <div className="rounded-lg bg-background/80 p-2 text-xs space-y-0.5">
                      <p className="font-medium">Pedido #{order.order_number}</p>
                      <p className="text-muted-foreground">{order.customer_name}</p>
                      <p className="font-semibold text-primary">R$ {order.total.toFixed(2)}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs h-8"
                      onClick={() => setQrTable(table)}
                    >
                      <QrCode className="mr-1 h-3 w-3" />
                      QR
                    </Button>
                    {isOccupied ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs h-8 border-orange-300 text-orange-700 hover:bg-orange-100"
                        onClick={() => handleFreeTable(table)}
                      >
                        Liberar
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeleteTable(table)}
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
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>QR Code — Mesa {qrTable?.number}</DialogTitle>
          </DialogHeader>
          {qrTable && (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="rounded-xl border-2 border-dashed p-4 bg-white">
                <QRCodeSVG
                  id={`qr-${qrTable.id}`}
                  value={getQrUrl(qrTable)}
                  size={256}
                  level="H"
                  includeMargin
                />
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
