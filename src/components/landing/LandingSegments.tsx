import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { ScrollReveal, StaggerContainer, StaggerItem } from "./ScrollReveal";
import acaiteria from "@/assets/segments/acaiteria.jpg";
import adega from "@/assets/segments/adega.jpg";
import padaria from "@/assets/segments/padaria.jpg";
import pizzaria from "@/assets/segments/pizzaria.jpg";
import hamburgueria from "@/assets/segments/hamburgueria.jpg";
import pastelaria from "@/assets/segments/pastelaria.jpg";
import sorveteria from "@/assets/segments/sorveteria.jpg";
import sushiteria from "@/assets/segments/sushiteria.jpg";

const segments = [
  { image: acaiteria, label: "Açaiteria" },
  { image: adega, label: "Adega" },
  { image: padaria, label: "Padaria" },
  { image: pizzaria, label: "Pizzaria" },
  { image: hamburgueria, label: "Hamburgueria" },
  { image: pastelaria, label: "Pastelaria" },
  { image: sorveteria, label: "Sorveteria" },
  { image: sushiteria, label: "Sushiteria" },
];

export function LandingSegments() {
  return (
    <section id="segmentos" className="bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Esses negócios usam o{" "}
              <span className="text-primary">Seu Genio</span>
            </h2>
          </div>
        </ScrollReveal>

        <StaggerContainer className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {segments.map((s) => (
            <StaggerItem key={s.label}>
              <div className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:border-primary/30 hover:shadow-lg">
                <div className="aspect-square overflow-hidden">
                  <img
                    src={s.image}
                    alt={s.label}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 font-display text-sm font-bold text-white">
                  {s.label}
                </span>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <ScrollReveal delay={0.3}>
          <div className="mt-10 text-center">
            <Button variant="outline" className="rounded-full" asChild>
              <Link to="/auth">
                Falar com nosso time
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
