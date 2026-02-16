import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import heroDevices from "@/assets/hero-devices.png";

export function LandingHero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-background to-muted/30">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Text */}
          <div className="space-y-8">
            <ScrollReveal delay={0}>
              <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                Sistema para deliveries e restaurantes
              </span>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Gestão simples,{" "}
                <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  fácil e rápida
                </span>{" "}
                para seu negócio
              </h1>
            </ScrollReveal>

            <ScrollReveal delay={0.2}>
              <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
                Melhore a gestão do seu negócio e faça mais vendas com o DeliveryJoy!
              </p>
            </ScrollReveal>

            <ScrollReveal delay={0.3}>
              <Button size="lg" className="h-14 rounded-full px-10 text-base font-semibold shadow-lg shadow-primary/25" asChild>
                <Link to="/auth">
                  Contratar agora
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </ScrollReveal>
          </div>

          {/* Hero image */}
          <ScrollReveal variant="slide-right" delay={0.2} duration={0.8}>
            <div className="relative">
              <div className="absolute -inset-8 rounded-3xl bg-gradient-to-tr from-primary/8 via-transparent to-accent/8 blur-3xl" />
              <img
                src={heroDevices}
                alt="Dashboard de gerenciamento de restaurante em múltiplos dispositivos"
                className="relative w-full drop-shadow-2xl"
                loading="eager"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
