import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Check, Sparkles, Zap } from "lucide-react";
import { motion } from "framer-motion";

const plans = [
  {
    name: "Profissional",
    description: "Ideal para restaurantes e delivery",
    price: "99,90",
    period: "/mês",
    features: [
      "Cardápio digital ilimitado",
      "Gestão de pedidos em tempo real",
      "PDV completo e intuitivo",
      "PIX automático integrado",
      "QR Code para mesas",
      "Sistema de fidelidade",
      "Impressão térmica direta",
      "Suporte prioritário"
    ],
    cta: "Começar Agora",
    popular: true,
  },
  {
    name: "Enterprise",
    description: "Escalabilidade para redes",
    price: "Sob consulta",
    period: "",
    features: [
      "Tudo do Profissional +",
      "Multi-lojas centralizado",
      "API de integração aberta",
      "Gerente de conta dedicado",
      "Treinamento para equipe",
      "Personalização total"
    ],
    cta: "Falar com Consultor",
    popular: false,
  },
];

export function LandingPricing() {
  return (
    <section id="planos" className="relative bg-white py-16 sm:py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Preços simples e <br />
            <span className="text-primary">transparentes</span>
          </h2>
          <p className="mt-4 text-base text-muted-foreground sm:mt-6 sm:text-lg">
            Escolha o plano que impulsiona o crescimento do seu negócio. Sem taxas escondidas.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:mt-16 sm:gap-8 lg:grid-cols-2">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative flex flex-col rounded-3xl border p-6 transition-all hover:shadow-premium sm:rounded-[2.5rem] sm:p-8 ${
                plan.popular 
                  ? "border-primary/20 bg-primary/5 shadow-premium" 
                  : "border-black/5 bg-white shadow-soft"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-6 flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white sm:-top-4 sm:left-8 sm:px-4">
                  <Sparkles className="h-3 w-3" /> Mais popular
                </div>
              )}
              
              <div className="mb-6 sm:mb-8">
                <h3 className="font-display text-xl font-bold sm:text-2xl">{plan.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground sm:text-base">{plan.description}</p>
              </div>

              <div className="mb-6 flex flex-wrap items-baseline gap-1 sm:mb-8">
                <span className="text-xl font-bold text-muted-foreground sm:text-2xl">R$</span>
                <span className="text-4xl font-extrabold tracking-tighter sm:text-5xl">{plan.price}</span>
                <span className="text-sm text-muted-foreground sm:text-base">{plan.period}</span>
              </div>

              <ul className="mb-8 flex-1 space-y-4">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-muted-foreground">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <Check className="h-3 w-3 text-primary" />
                    </div>
                    <span className="text-sm font-medium">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button 
                size="lg" 
                className={`h-14 w-full rounded-2xl font-bold ${plan.popular ? "bg-primary shadow-premium" : "bg-foreground text-white"}`}
                asChild
              >
                <Link to={plan.popular ? "/auth?tab=signup" : "https://wa.me/5521995489601?text=Ol%C3%A1!%20Tenho%20interesse%20no%20plano%20Enterprise."}>
                  {plan.cta} <Zap className="ml-2 h-4 w-4 fill-current" />
                </Link>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
