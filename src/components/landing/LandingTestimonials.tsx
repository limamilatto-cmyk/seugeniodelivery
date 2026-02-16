import { Star } from "lucide-react";
import { ScrollReveal, StaggerContainer, StaggerItem } from "./ScrollReveal";
import testimonial1 from "@/assets/testimonial-1.jpg";
import testimonial2 from "@/assets/testimonial-2.jpg";
import testimonial3 from "@/assets/testimonial-3.jpg";

const testimonials = [
  {
    quote: "Sistema intuitivo, prático, o preço é justo e atende todas as minhas necessidades. O suporte é sensacional, sempre prestativos e muito educados!",
    name: "Viviane Freitas",
    business: "Açaí Sabores do Brasil",
    avatar: testimonial1,
  },
  {
    quote: "Essa empresa tem um excelente projeto de cardápio para cada cliente, fácil de usar e uma equipe TOP em atender! Recomendo demais.",
    name: "Elizete Matos",
    business: "Panini Pizzaria",
    avatar: testimonial2,
  },
  {
    quote: "Simplesmente sensacional, salvou meu atendimento! Direcionando para o site de pedidos ficou muito mais ágil e eficiente nosso atendimento.",
    name: "Josemar Uebel",
    business: "Food Express",
    avatar: testimonial3,
  },
];

export function LandingTestimonials() {
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Sucesso comprovado contado por{" "}
              <span className="text-primary">quem usa</span>
            </h2>
          </div>
        </ScrollReveal>

        <StaggerContainer className="mt-16 grid gap-8 md:grid-cols-3" staggerDelay={0.15}>
          {testimonials.map((t) => (
            <StaggerItem key={t.name}>
              <div className="flex h-full flex-col rounded-2xl border border-border/50 bg-card p-6 transition-all hover:shadow-lg">
                <div className="mb-4 flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-warning text-warning" />
                  ))}
                </div>
                <p className="flex-1 text-sm italic leading-relaxed text-muted-foreground">
                  "{t.quote}"
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
                  <img src={t.avatar} alt={t.name} className="h-10 w-10 rounded-full object-cover" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.business}</p>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
