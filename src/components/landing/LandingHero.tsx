import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, CheckCircle2 } from "lucide-react";
import heroImage from "@/assets/landing-hero.jpg";

const highlights = [
  "Cardápio digital personalizado",
  "PDV completo e intuitivo",
  "Gestão de entregas em tempo real",
];

export function LandingHero() {
  return (
    <section className="relative overflow-hidden">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-[400px] w-[400px] rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Text */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              +100 mil empreendedores confiam
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Gerencie seu{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                negócio
              </span>{" "}
              em um único lugar
            </h1>

            <p className="max-w-lg text-lg text-muted-foreground">
              Solução completa para restaurantes, lanchonetes e delivery. Controle pedidos, estoque, financeiro e muito mais — tudo integrado.
            </p>

            <ul className="space-y-3">
              {highlights.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-foreground">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-4">
              <Button size="lg" className="h-12 px-8 text-base" asChild>
                <Link to="/auth">
                  Começar Grátis
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 text-base"
                asChild
              >
                <a href="#funcionalidades">
                  <Play className="mr-2 h-4 w-4" />
                  Ver Demonstração
                </a>
              </Button>
            </div>
          </div>

          {/* Hero image */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-primary/10 via-transparent to-accent/10 blur-2xl" />
            <img
              src={heroImage}
              alt="Dashboard de gerenciamento de restaurante mostrando pedidos, produtos e entregas"
              className="relative w-full rounded-2xl border border-border/50 shadow-2xl shadow-primary/10"
              loading="eager"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
