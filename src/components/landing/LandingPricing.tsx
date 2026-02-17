import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";

const plans = [
  {
    name: "Profissional",
    description: "Tudo que você precisa para vender mais",
    price: "99,90",
    period: "/mês",
    features: [
      "Cardápio digital ilimitado",
      "Gestão de pedidos em tempo real",
      "PDV completo",
      "PIX automático",
      "QR Code e mapeamento por mesa",
      "Cupons e fidelidade",
      "Motoboys e entregas",
      "Impressora térmica",
      "Relatórios avançados",
      "Suporte prioritário",
    ],
    cta: "Começar agora",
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

        <div className="mt-14 mx-auto grid max-w-4xl gap-8 lg:grid-cols-2">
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

                {plan.popular ? (
                  <div className="space-y-3">
                    <Button
                      asChild
                      size="lg"
                      className="w-full rounded-full font-semibold shadow-lg shadow-primary/25"
                    >
                      <Link to="/auth?tab=signup">{plan.cta}</Link>
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="w-full rounded-full font-semibold gap-2"
                      style={{ borderColor: "#25D366", color: "#25D366" }}
                    >
                      <a href="https://wa.me/5521995489601?text=Ol%C3%A1!%20Tenho%20interesse%20no%20plano%20Profissional%20do%20Seu%20G%C3%AAnio." target="_blank" rel="noopener noreferrer">
                        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                        Falar no WhatsApp
                      </a>
                    </Button>
                  </div>
                ) : (
                  <Button
                    asChild
                    size="lg"
                    className="w-full rounded-full font-semibold gap-2"
                    variant="outline"
                    style={{ borderColor: "#25D366", color: "#25D366" }}
                  >
                    <a href="https://wa.me/5521995489601?text=Ol%C3%A1!%20Tenho%20interesse%20no%20plano%20Enterprise%20do%20Seu%20G%C3%AAnio." target="_blank" rel="noopener noreferrer">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      {plan.cta}
                    </a>
                  </Button>
                )}
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
