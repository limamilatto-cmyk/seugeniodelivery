import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

export function LandingCTA() {
  return (
    <section id="planos" className="bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-accent p-10 sm:p-16">
          {/* Decorative circles */}
          <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/5 blur-xl" />

          <div className="relative mx-auto max-w-2xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium text-primary-foreground">
              <Sparkles className="h-4 w-4" />
              Comece grátis, sem cartão de crédito
            </div>

            <h2 className="font-display text-3xl font-bold text-primary-foreground sm:text-4xl lg:text-5xl">
              Pronto para transformar seu negócio?
            </h2>

            <p className="mt-6 text-lg text-primary-foreground/80">
              Junte-se a milhares de empreendedores que já estão economizando tempo e aumentando seus lucros com o DeliveryJoy.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Button
                size="lg"
                variant="secondary"
                className="h-12 px-8 text-base font-semibold"
                asChild
              >
                <Link to="/auth">
                  Criar Conta Grátis
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 border-primary-foreground/20 px-8 text-base text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
                asChild
              >
                <a href="#funcionalidades">Ver Funcionalidades</a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
