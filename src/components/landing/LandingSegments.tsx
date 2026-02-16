import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { ScrollReveal, StaggerContainer, StaggerItem } from "./ScrollReveal";

const segments = [
  { emoji: "🍨", label: "Açaiteria" },
  { emoji: "🍷", label: "Adega" },
  { emoji: "🥖", label: "Padaria" },
  { emoji: "🍕", label: "Pizzaria" },
  { emoji: "🍔", label: "Hamburgueria" },
  { emoji: "🥟", label: "Pastelaria" },
  { emoji: "🍦", label: "Sorveteria" },
  { emoji: "🍣", label: "Sushiteria" },
];

export function LandingSegments() {
  return (
    <section id="segmentos" className="bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Esses negócios usam o{" "}
              <span className="text-primary">DeliveryJoy</span>
            </h2>
          </div>
        </ScrollReveal>

        <StaggerContainer className="mt-12 flex flex-wrap items-center justify-center gap-4">
          {segments.map((s) => (
            <StaggerItem key={s.label}>
              <div className="flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 text-sm font-medium text-foreground shadow-sm transition-all hover:border-primary/30 hover:shadow-md">
                <span className="text-xl">{s.emoji}</span>
                {s.label}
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
