import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Gift, Users, DollarSign, Copy, Check, ArrowLeft, Link2, Loader2,
  Mail, Lock, User, AlertCircle, LogOut, Share2, TrendingUp, Calendar,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

const signupSchema = loginSchema.extend({
  fullName: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
});

interface Affiliate {
  id: string;
  referral_code: string;
  total_referrals: number;
  total_earnings: number;
  commission_rate: number;
  is_active: boolean;
  created_at: string;
}

interface Referral {
  id: string;
  referred_user_id: string;
  status: string;
  commission_amount: number;
  paid: boolean;
  created_at: string;
  referred_name?: string;
}

export default function AffiliatePage() {
  const { user, signIn, signUp, signOut } = useAuth();
  const [affiliate, setAffiliate] = useState<Affiliate | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);

  // Auth form state
  const [authTab, setAuthTab] = useState<string>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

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

      // Fetch referred user names
      const referralsList = (refs || []) as Referral[];
      if (referralsList.length > 0) {
        const userIds = referralsList.map((r) => r.referred_user_id);
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", userIds);

        const nameMap: Record<string, string> = {};
        profilesData?.forEach((p) => {
          nameMap[p.user_id] = p.full_name || "Sem nome";
        });

        referralsList.forEach((r) => {
          r.referred_name = nameMap[r.referred_user_id];
        });
      }

      setReferrals(referralsList);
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
    if (!user) return;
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

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    try {
      if (authTab === "login") {
        const parsed = loginSchema.parse({ email, password });
        setAuthLoading(true);
        const { error } = await signIn(parsed.email, parsed.password);
        if (error) {
          setAuthError(error.message.includes("Invalid login") ? "Email ou senha incorretos." : error.message);
          return;
        }
      } else {
        const parsed = signupSchema.parse({ email, password, fullName });
        setAuthLoading(true);
        const { error } = await signUp(parsed.email, parsed.password, parsed.fullName);
        if (error) {
          setAuthError(error.message.includes("already registered") ? "Email já cadastrado. Faça login." : error.message);
          return;
        }
        setAuthSuccess("Conta criada! Verifique seu email ou faça login.");
        setAuthTab("login");
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        setAuthError(err.errors[0].message);
      }
    } finally {
      setAuthLoading(false);
    }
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

  const shareLink = () => {
    if (navigator.share) {
      navigator.share({
        title: "Seu Genio - Programa de Afiliados",
        text: "Crie seu cardápio digital com o Seu Genio! Use meu link:",
        url: referralLink,
      }).catch(() => {});
    } else {
      copyLink();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ===== NOT LOGGED IN: Show auth forms =====
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-accent/5 via-background to-primary/5 px-4 py-12">
        <Link
          to="/"
          className="mb-6 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Voltar ao site
        </Link>

        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
          <Gift className="h-8 w-8 text-accent" />
        </div>
        <h1 className="font-display text-3xl font-bold text-foreground mb-2">Programa de Afiliados</h1>
        <p className="text-center text-muted-foreground max-w-md mb-8">
          Indique o Seu Genio e ganhe <span className="font-bold text-accent">R$150,00 de comissão</span> por cada indicação validada.
        </p>

        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <Tabs value={authTab} onValueChange={setAuthTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="signup">Cadastrar</TabsTrigger>
              </TabsList>

              <form onSubmit={handleAuth} className="mt-6 space-y-4">
                <TabsContent value="signup" className="mt-0 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="aff-name">Nome completo</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="aff-name"
                        placeholder="Seu nome"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </TabsContent>

                <div className="space-y-2">
                  <Label htmlFor="aff-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="aff-email"
                      type="email"
                      placeholder="seu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="aff-pass">Senha</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="aff-pass"
                      type="password"
                      placeholder="••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {authError && (
                  <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {authError}
                  </div>
                )}

                {authSuccess && (
                  <div className="rounded-lg bg-success/10 p-3 text-sm text-success">
                    {authSuccess}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={authLoading}>
                  {authLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : authTab === "login" ? (
                    "Entrar"
                  ) : (
                    "Criar Conta de Afiliado"
                  )}
                </Button>
              </form>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ===== LOGGED IN BUT NOT AFFILIATE: Activate =====
  if (!affiliate) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-accent/5 via-background to-primary/5 px-4 gap-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
          <Gift className="h-8 w-8 text-accent" />
        </div>
        <h1 className="font-display text-2xl font-bold text-foreground">Ativar Conta de Afiliado</h1>
        <p className="text-center text-muted-foreground max-w-sm">
          Olá! Clique abaixo para ativar seu perfil de afiliado e começar a ganhar comissões de 10%.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link to="/">← Voltar</Link>
          </Button>
          <Button onClick={becomeAffiliate} disabled={creating} size="lg">
            {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Gift className="mr-2 h-4 w-4" />}
            Ativar Agora
          </Button>
        </div>
        <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => signOut()}>
          <LogOut className="mr-2 h-3.5 w-3.5" /> Sair da conta
        </Button>
      </div>
    );
  }

  // ===== AFFILIATE DASHBOARD =====
  const pendingReferrals = referrals.filter((r) => r.status === "pending").length;
  const approvedReferrals = referrals.filter((r) => r.status === "approved").length;
  const totalPending = referrals.filter((r) => !r.paid).reduce((s, r) => s + r.commission_amount, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-accent/5 via-background to-primary/5">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild>
              <Link to="/"><ArrowLeft className="h-5 w-5" /></Link>
            </Button>
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-accent" />
              <span className="font-display text-lg font-bold">Painel do Afiliado</span>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => signOut()}>
            <LogOut className="mr-2 h-3.5 w-3.5" /> Sair
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        {/* Welcome */}
        <div className="rounded-2xl border bg-card p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Bem-vindo de volta!</p>
              <h2 className="font-display text-xl font-bold text-foreground">
                Código: <span className="text-accent">{affiliate.referral_code}</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Afiliado desde {new Date(affiliate.created_at).toLocaleDateString("pt-BR")}
              </p>
            </div>
            <Badge variant={affiliate.is_active ? "default" : "secondary"} className="text-sm px-3 py-1">
              {affiliate.is_active ? "✅ Ativo" : "Inativo"}
            </Badge>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 shrink-0">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold font-display text-foreground">{affiliate.total_referrals}</p>
                <p className="text-[11px] text-muted-foreground">Indicações</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 shrink-0">
                <DollarSign className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold font-display text-foreground">R$ {affiliate.total_earnings.toFixed(2)}</p>
                <p className="text-[11px] text-muted-foreground">Ganhos Totais</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/10 shrink-0">
                <TrendingUp className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold font-display text-foreground">R$ {totalPending.toFixed(2)}</p>
                <p className="text-[11px] text-muted-foreground">A Receber</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 shrink-0">
                <Link2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold font-display text-foreground">R$150,00</p>
                <p className="text-[11px] text-muted-foreground">Comissão</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* WhatsApp payment request */}
        {totalPending > 0 && (
          <Button
            className="w-full gap-2 text-white font-semibold py-6 text-base"
            style={{ backgroundColor: "#25D366" }}
            onClick={() => {
              const unpaidReferrals = referrals.filter((r) => !r.paid && r.status === "approved");
              const referralDetails = unpaidReferrals
                .map((r) => `• ${r.referred_name || "Indicação"} - R$ ${r.commission_amount.toFixed(2)} (${new Date(r.created_at).toLocaleDateString("pt-BR")})`)
                .join("\n");
              const message = `Olá! Sou afiliado e gostaria de solicitar o pagamento da minha comissão.\n\n` +
                `📋 *Dados do Afiliado:*\n` +
                `Nome: ${user?.user_metadata?.full_name || "—"}\n` +
                `Código: ${affiliate.referral_code}\n` +
                `Email: ${user?.email || "—"}\n\n` +
                `💰 *Indicações pendentes de pagamento:*\n${referralDetails}\n\n` +
                `*Total a receber: R$ ${totalPending.toFixed(2)}*`;
              window.open(`https://wa.me/5521995489601?text=${encodeURIComponent(message)}`, "_blank");
            }}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Solicitar Pagamento via WhatsApp
          </Button>
        )}

        {/* Referral link */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Link2 className="h-4 w-4 text-primary" /> Seu Link de Indicação
            </CardTitle>
            <CardDescription>Compartilhe este link para ganhar comissões a cada novo cadastro</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input value={referralLink} readOnly className="font-mono text-sm bg-muted/50" />
              <Button variant="outline" onClick={copyLink} className="shrink-0">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button onClick={shareLink} className="shrink-0">
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* How it works */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Como funciona?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground shrink-0">1</div>
                <div>
                  <p className="text-sm font-medium text-foreground">Compartilhe seu link</p>
                  <p className="text-xs text-muted-foreground">Envie para amigos, redes sociais, grupos</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground shrink-0">2</div>
                <div>
                  <p className="text-sm font-medium text-foreground">Alguém se cadastra</p>
                  <p className="text-xs text-muted-foreground">O cadastro fica vinculado a você automaticamente</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground shrink-0">3</div>
                <div>
                  <p className="text-sm font-medium text-foreground">Receba comissão</p>
                  <p className="text-xs text-muted-foreground">R$150,00 por indicação validada</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referrals list */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" /> Indicações Recentes
              </CardTitle>
              <div className="flex gap-2">
                {pendingReferrals > 0 && (
                  <Badge variant="secondary">{pendingReferrals} pendente{pendingReferrals > 1 ? "s" : ""}</Badge>
                )}
                {approvedReferrals > 0 && (
                  <Badge>{approvedReferrals} aprovada{approvedReferrals > 1 ? "s" : ""}</Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {referrals.length === 0 ? (
              <div className="py-8 text-center">
                <Users className="mx-auto h-10 w-10 text-muted-foreground/30" />
                <p className="mt-3 text-sm text-muted-foreground">
                  Nenhuma indicação ainda. Compartilhe seu link para começar a ganhar!
                </p>
              </div>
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
                          {r.referred_name || `Indicação #${r.id.slice(0, 8)}`}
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
                      {r.paid ? (
                        <Badge variant="outline" className="border-primary text-primary text-[10px]">✅ Pago</Badge>
                      ) : r.status === "approved" ? (
                        <Badge variant="outline" className="text-muted-foreground text-[10px]">💰 Aguardando pgto</Badge>
                      ) : null}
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
