import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Store, Gift, Users, DollarSign, Copy, Check, ArrowLeft, Link2, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Affiliate {
  id: string;
  referral_code: string;
  total_referrals: number;
  total_earnings: number;
  commission_rate: number;
  is_active: boolean;
}

interface Referral {
  id: string;
  referred_user_id: string;
  status: string;
  commission_amount: number;
  paid: boolean;
  created_at: string;
}

export default function AffiliatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [affiliate, setAffiliate] = useState<Affiliate | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetchAffiliate();
  }, [user]);

  const fetchAffiliate = async () => {
    if (!user) return;
    setLoading(true);

    const { data } = await supabase
      .from("affiliates")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (data) {
      setAffiliate(data as Affiliate);

      const { data: refs } = await supabase
        .from("referrals")
        .select("*")
        .eq("affiliate_id", data.id)
        .order("created_at", { ascending: false });

      setReferrals((refs || []) as Referral[]);
    }

    setLoading(false);
  };

  const generateCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const becomeAffiliate = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }

    setCreating(true);
    const code = generateCode();

    const { error } = await supabase.from("affiliates").insert({
      user_id: user.id,
      referral_code: code,
    });

    if (error) {
      if (error.message.includes("duplicate")) {
        toast.error("Você já é um afiliado!");
      } else {
        toast.error("Erro ao criar perfil de afiliado.");
      }
      setCreating(false);
      return;
    }

    toast.success("Parabéns! Agora você é um afiliado!");
    await fetchAffiliate();
    setCreating(false);
  };

  const referralLink = affiliate
    ? `${window.location.origin}/auth?ref=${affiliate.referral_code}`
    : "";

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success("Link copiado!");
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 gap-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
          <Gift className="h-8 w-8 text-accent" />
        </div>
        <h1 className="font-display text-2xl font-bold text-foreground">Programa de Afiliados</h1>
        <p className="text-center text-muted-foreground max-w-sm">
          Faça login ou crie sua conta para se tornar um afiliado e começar a ganhar comissões.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link to="/">← Voltar</Link>
          </Button>
          <Button asChild>
            <Link to="/auth">Entrar / Criar Conta</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Logged in but not affiliate yet
  if (!affiliate) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 gap-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
          <Gift className="h-8 w-8 text-accent" />
        </div>
        <h1 className="font-display text-2xl font-bold text-foreground">Programa de Afiliados</h1>
        <p className="text-center text-muted-foreground max-w-sm">
          Indique o DeliveryJoy e ganhe 10% de comissão por cada novo cadastro. Clique abaixo para ativar.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link to="/">← Voltar</Link>
          </Button>
          <Button onClick={becomeAffiliate} disabled={creating}>
            {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Gift className="mr-2 h-4 w-4" />}
            Tornar-me Afiliado
          </Button>
        </div>
      </div>
    );
  }

  // Affiliate dashboard
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-4 px-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-accent" />
            <span className="font-display text-lg font-bold">Painel do Afiliado</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{affiliate.total_referrals}</p>
                <p className="text-xs text-muted-foreground">Indicações</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
                <DollarSign className="h-6 w-6 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">R$ {affiliate.total_earnings.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Ganhos Totais</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Link2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{affiliate.commission_rate}%</p>
                <p className="text-xs text-muted-foreground">Comissão</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Referral link */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Seu Link de Indicação</CardTitle>
            <CardDescription>Compartilhe este link para ganhar comissões</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input value={referralLink} readOnly className="font-mono text-sm" />
              <Button variant="outline" onClick={copyLink} className="shrink-0">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Código: <span className="font-mono font-bold text-foreground">{affiliate.referral_code}</span>
            </p>
          </CardContent>
        </Card>

        {/* Referrals list */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Indicações Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {referrals.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nenhuma indicação ainda. Compartilhe seu link para começar a ganhar!
              </p>
            ) : (
              <div className="space-y-3">
                {referrals.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                        <Users className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          Indicação #{r.id.slice(0, 8)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        R$ {r.commission_amount.toFixed(2)}
                      </span>
                      <Badge variant={r.status === "approved" ? "default" : "secondary"}>
                        {r.status === "approved" ? "Aprovado" : r.status === "pending" ? "Pendente" : r.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
