import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  ShoppingBag,
  BarChart3,
  Truck,
  CreditCard,
  Smartphone,
  QrCode,
  Check,
  ArrowRight,
} from "lucide-react";
import { ScrollReveal, StaggerContainer, StaggerItem } from "./ScrollReveal";
import pixPayment from "@/assets/pix-payment.jpg";
import imgCardapio from "@/assets/features/cardapio-digital.jpg";
import imgPdv from "@/assets/features/pdv.jpg";
import imgQrcode from "@/assets/features/qrcode-mesa.jpg";
import imgEntregas from "@/assets/features/gestao-entregas.jpg";

const controlFeatures = [
  { icon: Smartphone, label: "Cardápio digital", image: imgCardapio },
  { icon: ShoppingBag, label: "Frente de caixa (PDV)", image: imgPdv },
  { icon: QrCode, label: "QR Code de mesas", image: imgQrcode },
  { icon: Truck, label: "Gestão de entregas", image: imgEntregas },
];

const pixFeatures = [
  "Pagamento confirmado em tempo real",
  "Sem necessidade de conferência manual",
  "Total segurança nas transações",
];

const highlights = [
  {
    icon: ShoppingBag,
    title: "Cardápio Digital",
    desc: "Seu próprio site de vendas, sem taxas abusivas e com controle total do seu negócio.",
  },
  {
    icon: BarChart3,
    title: "Relatórios Completos",
    desc: "Dashboards com métricas de vendas, despesas, lucros e gráficos detalhados.",
  },
  {
    icon: CreditCard,
    title: "Pagamentos Integrados",
    desc: "Aceite PIX, cartões de crédito/débito e dinheiro com controle automático.",
  },
  {
    icon: Truck,
    title: "Gestão de Entregas",
    desc: "Acompanhe motoboys, rotas e status de entrega em tempo real.",
  },
];

export function LandingFeatures() {
  return (
    <section id="funcionalidades" className="bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-28">
        {/* --- Controle total dos pedidos --- */}
        <div>
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                Atendimento Automatizado
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Controle total dos{" "}
                <span className="text-primary">pedidos</span>
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                O Seu Genio conecta todas as formas de atendimento em um único sistema, garantindo uma operação contínua e organizada.
              </p>
            </div>
          </ScrollReveal>

          <StaggerContainer className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {controlFeatures.map((f) => (
              <StaggerItem key={f.label}>
                <div className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
                  <div className="aspect-[16/9] overflow-hidden">
                    <img
                      src={f.image}
                      alt={f.label}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex items-center gap-3 p-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <f.icon className="h-4 w-4" />
                    </div>
                    <span className="font-display text-sm font-semibold text-foreground">{f.label}</span>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>

        {/* --- Pix Automatizado --- */}
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <ScrollReveal variant="slide-left">
            <div className="space-y-6">
              <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                Pix Automatizado
              </span>
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Ganhe agilidade e{" "}
                <span className="text-primary">segurança</span>
              </h2>
              <ul className="space-y-4">
                {pixFeatures.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15">
                      <Check className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="text-sm text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="rounded-full" asChild>
                <Link to="/auth">
                  Conhecer mais
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </ScrollReveal>

          <ScrollReveal variant="scale-in" delay={0.2}>
            <div className="flex justify-center">
              <img
                src={pixPayment}
                alt="Pagamento PIX com QR Code no smartphone"
                className="w-full max-w-md rounded-2xl shadow-2xl"
                loading="lazy"
              />
            </div>
          </ScrollReveal>
        </div>

        {/* --- Highlights grid --- */}
        <div>
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full bg-accent/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                Funcionalidades
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Integração fluida com suas{" "}
                <span className="text-accent">ferramentas</span>
              </h2>
            </div>
          </ScrollReveal>

          <StaggerContainer className="mt-12 grid gap-6 sm:grid-cols-2">
            {highlights.map((h) => (
              <StaggerItem key={h.title}>
                <div className="group rounded-2xl border border-border/50 bg-card p-6 transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <h.icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground">{h.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{h.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}
