import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Store,
  Search,
  ExternalLink,
  Settings,
  ShoppingBag,
  Users,
  Eye,
  EyeOff,
  Trash2,
  Ban,
  CheckCircle,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface StoreRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  phone: string | null;
  address: string | null;
  is_active: boolean;
  delivery_active: boolean;
  pickup_active: boolean;
  created_at: string;
  owner_id: string;
  logo_url: string | null;
}

interface StoreStats {
  store_id: string;
  products_count: number;
  orders_count: number;
}

export default function SuperAdminPage() {
  const navigate = useNavigate();
  const [stores, setStores] = useState<StoreRow[]>([]);
  const [stats, setStats] = useState<Record<string, StoreStats>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    setLoading(true);

    const { data: storesData, error } = await supabase
      .from("stores")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching stores:", error);
      setLoading(false);
      return;
    }

    setStores(storesData || []);

    // Fetch stats for each store
    if (storesData && storesData.length > 0) {
      const statsMap: Record<string, StoreStats> = {};

      for (const store of storesData) {
        const [productsRes, ordersRes] = await Promise.all([
          supabase
            .from("store_products")
            .select("id", { count: "exact", head: true })
            .eq("store_id", store.id),
          supabase
            .from("store_orders")
            .select("id", { count: "exact", head: true })
            .eq("store_id", store.id),
        ]);

        statsMap[store.id] = {
          store_id: store.id,
          products_count: productsRes.count || 0,
          orders_count: ordersRes.count || 0,
        };
      }

      setStats(statsMap);
    }

    setLoading(false);
  };

  const handleManageStore = (storeId: string) => {
    localStorage.setItem("admin_store_override", storeId);
    navigate("/admin");
    // Force page reload to pick up the override
    window.location.reload();
  };

  const handleViewStore = (slug: string) => {
    window.open(`/${slug}`, "_blank");
  };

  const toggleStoreActive = async (storeId: string, currentActive: boolean) => {
    const { error } = await supabase
      .from("stores")
      .update({ is_active: !currentActive })
      .eq("id", storeId);

    if (!error) {
      setStores((prev) =>
        prev.map((s) => (s.id === storeId ? { ...s, is_active: !currentActive } : s))
      );
    }
  };

  const handleDeleteStore = async (storeId: string, storeName: string) => {
    // Delete related data first, then the store
    const { error: productsError } = await supabase
      .from("store_products")
      .delete()
      .eq("store_id", storeId);

    if (productsError) {
      toast({ title: "Erro ao apagar produtos da loja", variant: "destructive" });
      return;
    }

    const { error: categoriesError } = await supabase
      .from("store_categories")
      .delete()
      .eq("store_id", storeId);

    if (categoriesError) {
      toast({ title: "Erro ao apagar categorias da loja", variant: "destructive" });
      return;
    }

    const { error: ordersError } = await supabase
      .from("store_orders")
      .delete()
      .eq("store_id", storeId);

    if (ordersError) {
      toast({ title: "Erro ao apagar pedidos da loja", variant: "destructive" });
      return;
    }

    const { error: zonesError } = await supabase
      .from("store_delivery_zones")
      .delete()
      .eq("store_id", storeId);

    if (zonesError) {
      toast({ title: "Erro ao apagar zonas de entrega", variant: "destructive" });
      return;
    }

    const { error } = await supabase
      .from("stores")
      .delete()
      .eq("id", storeId);

    if (error) {
      toast({ title: "Erro ao apagar loja", variant: "destructive" });
    } else {
      toast({ title: `Loja "${storeName}" apagada com sucesso` });
      setStores((prev) => prev.filter((s) => s.id !== storeId));
      const newStats = { ...stats };
      delete newStats[storeId];
      setStats(newStats);
    }
  };

  const filteredStores = stores.filter(
    (store) =>
      store.name.toLowerCase().includes(search.toLowerCase()) ||
      store.slug.toLowerCase().includes(search.toLowerCase()) ||
      (store.phone && store.phone.includes(search))
  );

  const totalStores = stores.length;
  const activeStores = stores.filter((s) => s.is_active).length;
  const totalProducts = Object.values(stats).reduce((sum, s) => sum + s.products_count, 0);
  const totalOrders = Object.values(stats).reduce((sum, s) => sum + s.orders_count, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Painel Super Admin</h1>
        <p className="text-muted-foreground">Gerencie todas as lojas do sistema</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Lojas
            </CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{totalStores}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-primary">{activeStores}</span> ativas
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lojas Ativas
            </CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{activeStores}</div>
            <p className="text-xs text-muted-foreground">
              de {totalStores} total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Produtos no Sistema
            </CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{totalProducts}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pedidos Totais
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{totalOrders}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search + Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="font-display">Todas as Lojas</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, slug ou telefone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filteredStores.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Store className="h-12 w-12 text-muted-foreground/30" />
              <p className="mt-4 text-lg font-medium text-muted-foreground">
                Nenhuma loja encontrada
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Loja</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">Produtos</TableHead>
                    <TableHead className="text-center">Pedidos</TableHead>
                    <TableHead>Criada em</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStores.map((store) => (
                    <TableRow key={store.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            {store.logo_url ? (
                              <img
                                src={store.logo_url}
                                alt={store.name}
                                className="h-10 w-10 rounded-lg object-cover"
                              />
                            ) : (
                              <Store className="h-5 w-5 text-primary" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{store.name}</p>
                            {store.phone && (
                              <p className="text-xs text-muted-foreground">{store.phone}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="rounded bg-muted px-2 py-1 text-xs">/{store.slug}</code>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={store.is_active ? "default" : "secondary"}>
                          {store.is_active ? "Ativa" : "Inativa"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {stats[store.id]?.products_count ?? "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        {stats[store.id]?.orders_count ?? "—"}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(store.created_at), "dd/MM/yyyy")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleViewStore(store.slug)}
                            title="Ver cardápio"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleStoreActive(store.id, store.is_active)}
                            title={store.is_active ? "Bloquear loja" : "Desbloquear loja"}
                          >
                            {store.is_active ? (
                              <Ban className="h-4 w-4" />
                            ) : (
                              <CheckCircle className="h-4 w-4 text-primary" />
                            )}
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Apagar loja"
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Apagar loja "{store.name}"?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Esta ação é irreversível. Todos os produtos, categorias, pedidos e zonas de entrega da loja serão apagados permanentemente.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteStore(store.id, store.name)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Apagar
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleManageStore(store.id)}
                          >
                            <Settings className="mr-1 h-4 w-4" />
                            Gerenciar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
