import { useEffect, useState } from "react";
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
  Search,
  Users,
  DollarSign,
  CheckCircle,
  Clock,
  Banknote,
  Link2,
  UserCheck,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AffiliateRow {
  id: string;
  user_id: string;
  referral_code: string;
  is_active: boolean;
  commission_rate: number;
  total_earnings: number;
  total_referrals: number;
  created_at: string;
  profile_name?: string;
}

interface ReferralRow {
  id: string;
  affiliate_id: string;
  referred_user_id: string;
  referred_store_id: string | null;
  status: string;
  commission_amount: number;
  paid: boolean;
  created_at: string;
  affiliate_code?: string;
  affiliate_name?: string;
  referred_name?: string;
}

export default function SuperAdminAffiliatesPage() {
  const [affiliates, setAffiliates] = useState<AffiliateRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const [affiliatesRes, referralsRes, profilesRes] = await Promise.all([
      supabase.from("affiliates").select("*").order("created_at", { ascending: false }),
      supabase.from("referrals").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("user_id, full_name"),
    ]);

    const profileMap: Record<string, string> = {};
    if (profilesRes.data) {
      profilesRes.data.forEach((p) => {
        profileMap[p.user_id] = p.full_name || "Sem nome";
      });
    }
    setProfiles(profileMap);

    if (affiliatesRes.data) {
      setAffiliates(
        affiliatesRes.data.map((a) => ({
          ...a,
          profile_name: profileMap[a.user_id],
        }))
      );
    }

    if (referralsRes.data && affiliatesRes.data) {
      const affiliateMap: Record<string, { code: string; user_id: string }> = {};
      affiliatesRes.data.forEach((a) => {
        affiliateMap[a.id] = { code: a.referral_code, user_id: a.user_id };
      });

      setReferrals(
        referralsRes.data.map((r) => ({
          ...r,
          affiliate_code: affiliateMap[r.affiliate_id]?.code,
          affiliate_name: profileMap[affiliateMap[r.affiliate_id]?.user_id],
          referred_name: profileMap[r.referred_user_id],
        }))
      );
    }

    setLoading(false);
  };

  const approveReferral = async (referralId: string, affiliateId: string, commissionAmount: number) => {
    const { error } = await supabase
      .from("referrals")
      .update({ status: "approved" })
      .eq("id", referralId);

    if (error) {
      toast({ title: "Erro ao aprovar indicação", variant: "destructive" });
      return;
    }

    // Update affiliate totals
    const affiliate = affiliates.find((a) => a.id === affiliateId);
    if (affiliate) {
      await supabase
        .from("affiliates")
        .update({
          total_referrals: affiliate.total_referrals + 1,
          total_earnings: affiliate.total_earnings + commissionAmount,
        })
        .eq("id", affiliateId);
    }

    toast({ title: "Indicação aprovada!" });
    fetchData();
  };

  const markAsPaid = async (referralId: string) => {
    const { error } = await supabase
      .from("referrals")
      .update({ paid: true })
      .eq("id", referralId);

    if (error) {
      toast({ title: "Erro ao marcar pagamento", variant: "destructive" });
      return;
    }

    toast({ title: "Pagamento marcado!" });
    setReferrals((prev) =>
      prev.map((r) => (r.id === referralId ? { ...r, paid: true } : r))
    );
  };

  const toggleAffiliateActive = async (id: string, currentActive: boolean) => {
    const { error } = await supabase
      .from("affiliates")
      .update({ is_active: !currentActive })
      .eq("id", id);

    if (!error) {
      setAffiliates((prev) =>
        prev.map((a) => (a.id === id ? { ...a, is_active: !currentActive } : a))
      );
      toast({ title: currentActive ? "Afiliado desativado" : "Afiliado ativado" });
    }
  };

  const filteredAffiliates = affiliates.filter(
    (a) =>
      (a.profile_name && a.profile_name.toLowerCase().includes(search.toLowerCase())) ||
      a.referral_code.toLowerCase().includes(search.toLowerCase())
  );

  const totalAffiliates = affiliates.length;
  const activeAffiliates = affiliates.filter((a) => a.is_active).length;
  const pendingReferrals = referrals.filter((r) => r.status === "pending").length;
  const unpaidAmount = referrals
    .filter((r) => r.status === "approved" && !r.paid)
    .reduce((sum, r) => sum + r.commission_amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Gestão de Afiliados</h1>
        <p className="text-muted-foreground">Gerencie afiliados, indicações e pagamentos</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Afiliados</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{totalAffiliates}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-primary">{activeAffiliates}</span> ativos
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Indicações Pendentes</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{pendingReferrals}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Indicações</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">{referrals.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">A Pagar</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-display">
              R$ {unpaidAmount.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="affiliates">
        <TabsList>
          <TabsTrigger value="affiliates">Afiliados</TabsTrigger>
          <TabsTrigger value="referrals">
            Indicações
            {pendingReferrals > 0 && (
              <Badge variant="destructive" className="ml-2 h-5 min-w-5 rounded-full px-1.5 text-[10px]">
                {pendingReferrals}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="affiliates" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="font-display">Todos os Afiliados</CardTitle>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome ou código..."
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
              ) : filteredAffiliates.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="h-12 w-12 text-muted-foreground/30" />
                  <p className="mt-4 text-lg font-medium text-muted-foreground">Nenhum afiliado encontrado</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Afiliado</TableHead>
                        <TableHead>Código</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-center">Comissão</TableHead>
                        <TableHead className="text-center">Indicações</TableHead>
                        <TableHead className="text-right">Ganhos</TableHead>
                        <TableHead>Desde</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAffiliates.map((affiliate) => (
                        <TableRow key={affiliate.id}>
                          <TableCell className="font-medium">
                            {affiliate.profile_name || "Sem nome"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Link2 className="h-3 w-3 text-muted-foreground" />
                              <code className="rounded bg-muted px-2 py-1 text-xs">
                                {affiliate.referral_code}
                              </code>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={affiliate.is_active ? "default" : "secondary"}>
                              {affiliate.is_active ? "Ativo" : "Inativo"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">{affiliate.commission_rate}%</TableCell>
                          <TableCell className="text-center">{affiliate.total_referrals}</TableCell>
                          <TableCell className="text-right font-medium">
                            R$ {affiliate.total_earnings.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {format(new Date(affiliate.created_at), "dd/MM/yyyy")}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleAffiliateActive(affiliate.id, affiliate.is_active)}
                            >
                              {affiliate.is_active ? "Desativar" : "Ativar"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="referrals" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-display">Todas as Indicações</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : referrals.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <UserCheck className="h-12 w-12 text-muted-foreground/30" />
                  <p className="mt-4 text-lg font-medium text-muted-foreground">Nenhuma indicação encontrada</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Afiliado</TableHead>
                        <TableHead>Indicado</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Comissão</TableHead>
                        <TableHead className="text-center">Pago</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {referrals.map((referral) => (
                        <TableRow key={referral.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{referral.affiliate_name || "—"}</p>
                              <p className="text-xs text-muted-foreground">{referral.affiliate_code}</p>
                            </div>
                          </TableCell>
                          <TableCell>{referral.referred_name || referral.referred_user_id.slice(0, 8) + "..."}</TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant={referral.status === "approved" ? "default" : "secondary"}
                            >
                              {referral.status === "approved" ? "Aprovado" : "Pendente"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            R$ {referral.commission_amount.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-center">
                            {referral.paid ? (
                              <Badge variant="outline" className="border-primary text-primary">
                                <CheckCircle className="mr-1 h-3 w-3" /> Pago
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-muted-foreground">
                                <Clock className="mr-1 h-3 w-3" /> Pendente
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {format(new Date(referral.created_at), "dd/MM/yyyy")}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              {referral.status === "pending" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    approveReferral(referral.id, referral.affiliate_id, referral.commission_amount)
                                  }
                                >
                                  <CheckCircle className="mr-1 h-3 w-3" />
                                  Aprovar
                                </Button>
                              )}
                              {referral.status === "approved" && !referral.paid && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => markAsPaid(referral.id)}
                                >
                                  <Banknote className="mr-1 h-3 w-3" />
                                  Pagar
                                </Button>
                              )}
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
