import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, CheckCircle2, Star } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import heroDevices from "@/assets/landing-hero-real.jpg";

const TYPE_WORDS = [
  "Venda mais com o Gestor Inteligente",
  "Venda mais com o PDV Completo",
  "Venda mais com o Delivery Turbinado",
  "Venda mais com o Cardápio Digital",
];

function useTypewriter(words: string[], typeMs = 90, deleteMs = 50, pauseMs = 1500) {
  const [text, setText] = useState("");
  const [i, setI] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = words[i % words.length];
    if (!deleting && text === current) {
      const t = setTimeout(() => setDeleting(true), pauseMs);
      return () => clearTimeout(t);
    }
    if (deleting && text === "") {
      setDeleting(false);
      setI((p) => (p + 1) % words.length);
      return;
    }
    const t = setTimeout(() => {
      setText(deleting ? current.slice(0, text.length - 1) : current.slice(0, text.length + 1));
    }, deleting ? deleteMs : typeMs);
    return () => clearTimeout(t);
  }, [text, deleting, i, words, typeMs, deleteMs, pauseMs]);

  return text;
}

export function LandingHero() {
  const typed = useTypewriter(TYPE_WORDS);
  return (
    <section className="relative overflow-hidden bg-background pt-24 lg:pt-32">
      {/* Abstract Background Elements */}
      <div className="absolute left-1/2 top-0 -z-10 h-[1000px] w-[1000px] -translate-x-1/2 -translate-y-1/2 [background:radial-gradient(circle_400px_at_50%_50%,#f0f9ff,transparent)]" />
      <div className="absolute right-0 top-0 -z-10 h-[600px] w-[600px] translate-x-1/4 translate-y-[-20%] [background:radial-gradient(circle_300px_at_50%_50%,#f0fdf4,transparent)]" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-24">
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col items-center text-center lg:items-start lg:text-left"
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-6 flex items-center gap-2 rounded-full bg-primary/5 px-4 py-1.5 ring-1 ring-inset ring-primary/10"
            >
              <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Sistema PDV Nº1 em Performance</span>
            </motion.div>

            <h1 className="font-display text-5xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              <span className="relative inline-block min-h-[1.1em]">
                <span className="relative z-10 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  {typed}
                </span>
                <span className="ml-1 inline-block h-[0.9em] w-[3px] -mb-1 bg-primary animate-pulse align-middle" />
              </span>
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
              A plataforma completa para gerenciar pedidos, mesas, estoque e entregas. Tudo em um só lugar, com a velocidade que seu negócio precisa.
            </p>

            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row lg:justify-start">
              <Button size="lg" className="h-14 rounded-2xl px-8 text-base font-bold shadow-premium transition-all hover:scale-105 active:scale-95" asChild>
                <Link to="/auth?tab=signup" className="flex items-center gap-2">
                  Começar Gratuitamente
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" className="h-14 rounded-2xl border-2 px-8 text-base font-bold transition-all hover:bg-secondary">
                <Play className="mr-2 h-4 w-4 fill-primary text-primary" />
                Ver Demonstração
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap justify-center gap-6 lg:justify-start">
              {[
                { icon: CheckCircle2, text: "Sem taxas de instalação" },
                { icon: Star, text: "Suporte 24/7 Premium" }
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <item.icon className="h-5 w-5 text-primary" />
                  {item.text}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="relative lg:ml-auto"
          >
            <div className="relative">
              {/* Glow effects */}
              <div className="absolute -inset-10 -z-10 rounded-[3rem] bg-primary/10 blur-[80px]" />
              <div className="absolute -right-20 -top-20 -z-10 h-64 w-64 rounded-full bg-blue-400/10 blur-[100px]" />
              
              {/* Main Image Container */}
              <div className="relative overflow-hidden rounded-[2.5rem] bg-white p-4 shadow-premium ring-1 ring-black/5 transition-transform hover:scale-[1.02]">
                <img
                  src={heroDevices}
                  alt="Dashboard Seu Genio"
                  className="rounded-[1.5rem] shadow-2xl"
                  loading="eager"
                />
                
                {/* Floating elements */}
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -right-8 top-1/4 hidden flex-col gap-3 rounded-2xl bg-white p-4 shadow-premium ring-1 ring-black/5 sm:flex"
                >
                  <div className="h-2 w-12 rounded-full bg-secondary" />
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-emerald-100 p-1.5 text-emerald-600">
                      <CheckCircle2 className="h-full w-full" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Novo Pedido</p>
                      <p className="text-sm font-bold">R$ 154,90</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}