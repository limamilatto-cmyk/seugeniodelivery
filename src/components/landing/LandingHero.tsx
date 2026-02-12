import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User, Mail, Phone, Lock, AlertCircle } from "lucide-react";
import { z } from "zod";
import genioHero from "@/assets/genio-hero.jpeg";

const signupSchema = z.object({
  fullName: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export function LandingHero() {
  const navigate = useNavigate();
  const { signUp, signIn, user } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  if (user) {
    navigate("/admin", { replace: true });
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const parsed = signupSchema.parse({ fullName, email, password });
      setLoading(true);
      const { error } = await signUp(parsed.email, parsed.password, parsed.fullName);
      if (error) {
        if (error.message.includes("already registered")) {
          setError("Este email já está cadastrado. Tente fazer login.");
        } else {
          setError(error.message);
        }
        return;
      }
      setSuccess("Conta criada! Verifique seu email ou faça login.");
    } catch (err) {
      if (err instanceof z.ZodError) {
        setError(err.errors[0].message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative">
      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(220,80%,25%)] via-[hsl(350,75%,45%)] to-[hsl(220,80%,20%)]" />
        <div className="absolute -right-20 top-10 h-[500px] w-[500px] rounded-full bg-[hsl(350,80%,50%)] opacity-30 blur-[120px]" />
        <div className="absolute -left-20 bottom-0 h-[300px] w-[300px] rounded-full bg-[hsl(220,80%,40%)] opacity-40 blur-[100px]" />
        {/* Sparkle dots */}
        <div className="absolute left-[10%] top-[20%] h-2 w-2 animate-pulse rounded-full bg-[hsl(45,100%,70%)]" />
        <div className="absolute right-[15%] top-[30%] h-1.5 w-1.5 animate-pulse rounded-full bg-[hsl(45,100%,80%)] delay-300" />
        <div className="absolute left-[30%] top-[60%] h-1 w-1 animate-pulse rounded-full bg-white/60 delay-700" />
        <div className="absolute right-[40%] top-[15%] h-2 w-2 animate-pulse rounded-full bg-[hsl(45,100%,65%)] delay-500" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Left: Text + Form */}
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
                Crie seu perfil{" "}
                <span className="block italic text-[hsl(45,100%,65%)]">e faça seu pedido!</span>
              </h1>
              <p className="mt-4 max-w-md text-base text-white/80">
                Cadastre-se agora para pedir seus lanches favoritos e aproveitar promoções exclusivas.
              </p>
            </div>

            {/* Registration card */}
            <div className="rounded-2xl bg-white/95 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
              <h2 className="mb-5 font-display text-xl font-bold text-[hsl(220,25%,15%)]">Cadastre-se!</h2>
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(220,15%,55%)]" />
                  <Input
                    placeholder="Nome completo"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="border-[hsl(220,20%,85%)] bg-white pl-10 text-[hsl(220,25%,15%)] placeholder:text-[hsl(220,10%,60%)]"
                  />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(220,15%,55%)]" />
                  <Input
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="border-[hsl(220,20%,85%)] bg-white pl-10 text-[hsl(220,25%,15%)] placeholder:text-[hsl(220,10%,60%)]"
                  />
                </div>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(220,15%,55%)]" />
                  <Input
                    type="tel"
                    placeholder="Celular / WhatsApp"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="border-[hsl(220,20%,85%)] bg-white pl-10 text-[hsl(220,25%,15%)] placeholder:text-[hsl(220,10%,60%)]"
                  />
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(220,15%,55%)]" />
                  <Input
                    type="password"
                    placeholder="Crie uma senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="border-[hsl(220,20%,85%)] bg-white pl-10 text-[hsl(220,25%,15%)] placeholder:text-[hsl(220,10%,60%)]"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                  </div>
                )}

                {success && (
                  <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[hsl(45,100%,55%)] py-6 text-base font-bold text-[hsl(220,70%,15%)] shadow-lg hover:bg-[hsl(45,100%,60%)] border-0"
                >
                  {loading ? "Criando..." : "Criar minha conta"}
                </Button>
              </form>

              <p className="mt-4 text-center text-sm text-[hsl(220,10%,45%)]">
                Já tem uma conta?{" "}
                <a href="/auth" className="font-semibold text-[hsl(220,70%,40%)] hover:underline">
                  Entrar
                </a>
              </p>
            </div>
          </div>

          {/* Right: Hero image */}
          <div className="relative hidden lg:block">
            <img
              src={genioHero}
              alt="Seu Gênio Delivery - Peça seus lanches favoritos"
              className="w-full max-w-lg mx-auto rounded-3xl"
              loading="eager"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
