import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";

const plans = [
  {
    name: "Básico",
    description: "Ideal para quem está começando",
    price: "79",
    period: "/mês",
    features: [
      "Cardápio digital ilimitado",
      "Gestão de pedidos",
      "1 impressora térmica",
      "Relatórios básicos",
      "Suporte por e-mail",
    ],
    cta: "Começar grátis",
    popular: false,
  },
  {
    name: "Profissional",
    description: "Para negócios em crescimento",
    price: "149",
    period: "/mês",
    features: [
      "Tudo do Básico +",
      "PDV completo",
      "PIX automático",
      "QR Code nas mesas",
      "Cupons e fidelidade",
      "Motoboys e entregas",
      "Relatórios avançados",
      "Suporte prioritário",
    ],
    cta: "Escolher Profissional",
    popular: true,
  },
  {
    name: "Enterprise",
    description: "Para redes e franquias",
    price: "Sob consulta",
    period: "",
    features: [
      "Tudo do Profissional +",
      "Multi-lojas",
      "API de integração",
      "Gerente de conta dedicado",
      "SLA garantido",
      "Personalização completa",
    ],
    cta: "Falar com vendas",
    popular: false,
  },
];

export function LandingPricing() {
  return (
    <section id="planos" className="relative overflow-hidden bg-muted/30 py-20 sm:py-28">
      {/* Background decoration */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              Planos e Preços
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Escolha o plano ideal{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                para seu negócio
              </span>
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Sem taxa de adesão. Cancele quando quiser. Comece a vender mais hoje.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-14 grid gap-8 lg:grid-cols-3">
          {plans.map((plan, i) => (
            <ScrollReveal key={plan.name} delay={i * 0.15}>
              <div
                className={`relative flex h-full flex-col rounded-2xl border p-8 transition-shadow duration-300 ${
                  plan.popular
                    ? "border-primary bg-card shadow-xl shadow-primary/10 ring-2 ring-primary"
                    : "border-border bg-card hover:shadow-lg"
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-accent px-4 py-1 text-xs font-bold uppercase text-accent-foreground">
                    Mais popular
                  </span>
                )}

                <div className="mb-6">
                  <h3 className="font-display text-xl font-bold text-foreground">{plan.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                </div>

                <div className="mb-8">
                  {plan.period ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm font-medium text-muted-foreground">R$</span>
                      <span className="font-display text-5xl font-extrabold text-foreground">{plan.price}</span>
                      <span className="text-sm font-medium text-muted-foreground">{plan.period}</span>
                    </div>
                  ) : (
                    <span className="font-display text-3xl font-extrabold text-foreground">{plan.price}</span>
                  )}
                </div>

                <ul className="mb-8 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Button
                  asChild
                  size="lg"
                  className={`w-full rounded-full font-semibold ${
                    plan.popular ? "shadow-lg shadow-primary/25" : ""
                  }`}
                  variant={plan.popular ? "default" : "outline"}
                >
                  <Link to="/auth">{plan.cta}</Link>
                </Button>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
