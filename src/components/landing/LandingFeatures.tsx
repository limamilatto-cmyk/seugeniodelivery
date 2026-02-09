import {
  ShoppingBag,
  BarChart3,
  Truck,
  CreditCard,
  Users,
  Smartphone,
  Package,
  Bell,
  Shield,
} from "lucide-react";

const features = [
  {
    icon: ShoppingBag,
    title: "PDV Completo",
    description: "Frente de caixa intuitiva com suporte a múltiplas formas de pagamento e controle de caixa.",
  },
  {
    icon: Smartphone,
    title: "Cardápio Digital",
    description: "Cardápio online personalizado com seu link exclusivo para receber pedidos de qualquer lugar.",
  },
  {
    icon: Truck,
    title: "Gestão de Entregas",
    description: "Acompanhe motoboys, rotas e status de entrega em tempo real com rastreamento integrado.",
  },
  {
    icon: Package,
    title: "Controle de Estoque",
    description: "Gerencie produtos, ingredientes e receba alertas automáticos de estoque baixo.",
  },
  {
    icon: BarChart3,
    title: "Relatórios & Financeiro",
    description: "Dashboards com métricas de vendas, despesas, lucros e gráficos detalhados do seu negócio.",
  },
  {
    icon: CreditCard,
    title: "Pagamentos Integrados",
    description: "Aceite PIX, cartões de crédito/débito e dinheiro com controle automático de taxas.",
  },
  {
    icon: Users,
    title: "Programa de Fidelidade",
    description: "Fidelize seus clientes com pontos, cupons de desconto e promoções exclusivas.",
  },
  {
    icon: Bell,
    title: "Notificações em Tempo Real",
    description: "Receba alertas instantâneos de novos pedidos e atualizações do seu negócio.",
  },
  {
    icon: Shield,
    title: "Seguro & Confiável",
    description: "Seus dados protegidos com criptografia e backup automático na nuvem.",
  },
];

export function LandingFeatures() {
  return (
    <section id="funcionalidades" className="bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
            Funcionalidades
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Tudo o que você precisa para{" "}
            <span className="text-primary">escalar</span> seu negócio
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Uma plataforma completa com mais de 17 módulos integrados para gestão total do seu estabelecimento.
          </p>
        </div>

        {/* Grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-2xl border border-border/50 bg-card p-6 transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
