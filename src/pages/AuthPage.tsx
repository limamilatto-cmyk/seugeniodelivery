import { useState, useEffect } from "react";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Store, Mail, Lock, User, AlertCircle, Gift } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

const signupSchema = loginSchema.extend({
  fullName: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
});

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const refCode = searchParams.get("ref");
  const { signIn, signUp, user, loading: authLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(!refCode && searchParams.get("tab") !== "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  // If already logged in, redirect
  useEffect(() => {
    if (!authLoading && user) {
      navigate("/admin", { replace: true });
    }
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (isLogin) {
        const parsed = loginSchema.parse({ email, password });
        setLoading(true);
        const { error } = await signIn(parsed.email, parsed.password);
        if (error) {
          if (error.message.includes("Invalid login")) {
            setError("Email ou senha incorretos.");
          } else {
            setError(error.message);
          }
          return;
        }
        navigate("/admin", { replace: true });
      } else {
        const parsed = signupSchema.parse({ email, password, fullName });
        setLoading(true);
        
        // Use supabase directly to get user data for referral tracking
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: parsed.email,
          password: parsed.password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { full_name: parsed.fullName },
          },
        });
        
        if (signUpError) {
          if (signUpError.message.includes("already registered")) {
            setError("Este email já está cadastrado. Tente fazer login.");
          } else {
            setError(signUpError.message);
          }
          return;
        }

        // If there's a referral code and signup succeeded, create the referral
        if (refCode && signUpData?.user) {
          try {
            const { data: affiliateData } = await supabase
              .from("affiliates")
              .select("id")
              .eq("referral_code", refCode)
              .maybeSingle();

            if (affiliateData) {
              await supabase.from("referrals").insert({
                affiliate_id: affiliateData.id,
                referred_user_id: signUpData.user.id,
                status: "approved",
                commission_amount: 150,
              });

              // Update affiliate totals
              const { data: currentAffiliate } = await supabase
                .from("affiliates")
                .select("total_referrals, total_earnings")
                .eq("id", affiliateData.id)
                .single();

              if (currentAffiliate) {
                await supabase
                  .from("affiliates")
                  .update({
                    total_referrals: currentAffiliate.total_referrals + 1,
                    total_earnings: currentAffiliate.total_earnings + 150,
                  })
                  .eq("id", affiliateData.id);
              }
            }
          } catch {
            // Silently fail referral tracking
          }
        }

        setSuccess("Conta criada! Verifique seu email ou faça login.");
        setIsLogin(true);
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        setError(err.errors[0].message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <Link
        to="/"
        className="mb-6 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        ← Voltar ao site
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <img src={logoSeuGenio} alt="Seu Gênio" className="mx-auto h-16 w-auto" />
          <CardTitle className="font-display text-2xl">
            {isLogin ? "Entrar no Painel" : "Criar Conta"}
          </CardTitle>
          <CardDescription>
            {isLogin
              ? "Acesse seu painel de gerenciamento"
              : "Crie sua conta para montar seu cardápio"}
          </CardDescription>
          {refCode && !isLogin && (
            <div className="flex items-center justify-center gap-2 rounded-lg bg-accent/10 p-2 text-xs font-medium text-accent">
              <Gift className="h-3.5 w-3.5" />
              Indicação: {refCode}
            </div>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Nome completo</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="fullName"
                    placeholder="Seu nome"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-lg bg-success/10 p-3 text-sm text-success">
                {success}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Carregando..." : isLogin ? "Entrar" : "Criar Conta"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            {isLogin ? (
              <p className="text-muted-foreground">
                Não tem conta?{" "}
                <button
                  onClick={() => { setIsLogin(false); setError(""); setSuccess(""); }}
                  className="font-medium text-primary hover:underline"
                >
                  Criar conta
                </button>
              </p>
            ) : (
              <p className="text-muted-foreground">
                Já tem conta?{" "}
                <button
                  onClick={() => { setIsLogin(true); setError(""); setSuccess(""); }}
                  className="font-medium text-primary hover:underline"
                >
                  Fazer login
                </button>
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
