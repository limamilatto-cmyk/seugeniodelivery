import { useState, useEffect } from "react";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Store, Mail, Lock, User, AlertCircle, Gift, ArrowLeft, ChevronRight, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";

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

  // If already logged in, check for redirect and move to admin
  useEffect(() => {
    if (!authLoading && user) {
      const redirectUrl = localStorage.getItem("auth_redirect");
      if (redirectUrl) {
        localStorage.removeItem("auth_redirect");
        navigate(redirectUrl, { replace: true });
      } else {
        navigate("/admin", { replace: true });
      }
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      {/* Background Decor */}
      <div className="absolute left-1/2 top-1/2 -z-10 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 [background:radial-gradient(circle_400px_at_50%_50%,#f0fdf4,transparent)]" />
      
      <div className="w-full max-w-[440px]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[2.5rem] bg-white p-8 shadow-premium ring-1 ring-black/5 sm:p-12"
        >
          <div className="mb-10 flex flex-col items-center text-center">
            <Link to="/" className="group mb-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-soft ring-1 ring-black/5 transition-transform group-hover:scale-110">
                <img src={logoSeuGenio} alt="Seu Genio" className="h-8 w-8 object-contain" />
              </div>
              <span className="font-display text-2xl font-bold tracking-tight">
                Seu<span className="text-primary">Genio</span>
              </span>
            </Link>

            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              {isLogin ? "Bem-vindo de volta" : "Comece seu negócio"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isLogin ? "Acesse seu painel de gerenciamento" : "Crie sua conta para montar seu cardápio"}
            </p>
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={isLogin ? "login" : "signup"}
              initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isLogin ? 20 : -20 }}
              transition={{ duration: 0.3 }}
              onSubmit={handleSubmit}
              className="space-y-5"
            >
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Nome completo</Label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="fullName"
                      placeholder="Como deseja ser chamado?"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-12 rounded-xl border-black/5 bg-secondary/30 pl-11 focus:bg-white"
                    />
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Email Profissional</Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="exemplo@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 rounded-xl border-black/5 bg-secondary/30 pl-11 focus:bg-white"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Senha de Acesso</Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Sua senha secreta"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 rounded-xl border-black/5 bg-secondary/30 pl-11 focus:bg-white"
                  />
                </div>
              </div>

              {refCode && !isLogin && (
                <div className="flex items-center gap-3 rounded-xl bg-primary/5 p-4 ring-1 ring-primary/10">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Cupom Aplicado</p>
                    <p className="text-xs font-medium text-primary/80">Código: {refCode}</p>
                  </div>
                </div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-3 rounded-xl bg-destructive/5 p-4 text-xs font-medium text-destructive ring-1 ring-destructive/10"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </motion.div>
              )}

              <Button type="submit" className="h-12 w-full rounded-xl bg-primary font-bold shadow-premium transition-all hover:scale-[1.02] active:scale-[0.98]" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Processando...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {isLogin ? "Entrar agora" : "Começar Agora"}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </motion.form>
          </AnimatePresence>

          <div className="mt-8 text-center">
            <button
              onClick={() => { setIsLogin(!isLogin); setError(""); setSuccess(""); }}
              className="group text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {isLogin ? "Não tem uma conta?" : "Já possui acesso?"}
              <span className="ml-1 font-bold text-primary transition-all group-hover:underline">
                {isLogin ? "Criar conta gratuita" : "Fazer login"}
              </span>
            </button>
          </div>
        </motion.div>

        <div className="mt-8 flex justify-center gap-6">
          <Link to="/" className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-3 w-3" />
            Voltar ao site
          </Link>
          <Link to="/download" className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground">
            Baixar App
            <Sparkles className="h-3 w-3 fill-current" />
          </Link>
        </div>
      </div>
    </div>
  );
}
