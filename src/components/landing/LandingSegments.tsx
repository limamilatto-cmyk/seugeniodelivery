import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const segments = [
  {
    emoji: "🍔",
    title: "Hamburguerias",
    description: "PDV, cardápio digital e gestão de entregas feitos sob medida para hamburguerias.",
  },
  {
    emoji: "🍕",
    title: "Pizzarias",
    description: "Controle de sabores, bordas e tamanhos com cardápio interativo para seus clientes.",
  },
  {
    emoji: "🍱",
    title: "Restaurantes",
    description: "Gestão de mesas, comandas e pedidos para restaurantes de todos os portes.",
  },
  {
    emoji: "☕",
    title: "Cafeterias & Padarias",
    description: "PDV rápido e controle de estoque ideal para cafeterias e padarias.",
  },
  {
    emoji: "🍦",
    title: "Açaí & Sorveterias",
    description: "Monte seu cardápio com adicionais, toppings e tamanhos personalizados.",
  },
  {
    emoji: "🥡",
    title: "Delivery em Geral",
    description: "Qualquer negócio de alimentação que trabalhe com entregas e pedidos online.",
  },
];

export function LandingSegments() {
  return (
    <section id="segmentos" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-accent/10 px-4 py-1.5 text-sm font-semibold text-accent">
            Segmentos
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Para todos os tipos de{" "}
            <span className="text-accent">negócio</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Não importa o tamanho ou segmento do seu negócio — o DeliveryJoy se adapta a você.
          </p>
        </div>

        {/* Segments grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {segments.map((segment) => (
            <div
              key={segment.title}
              className="flex flex-col items-start rounded-2xl border border-border/50 bg-card p-6 transition-all hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5"
            >
              <span className="text-4xl">{segment.emoji}</span>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                {segment.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {segment.description}
              </p>
              <Link
                to="/auth"
                className="mt-4 inline-flex items-center text-sm font-medium text-primary transition-colors hover:text-primary/80"
              >
                Começar agora
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
