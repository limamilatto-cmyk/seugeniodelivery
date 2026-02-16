import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";
import heroDevices from "@/assets/landing-hero-real.jpg";

function TypewriterHeading() {
  const parts = [
    { text: "Gestão simples, ", className: "text-foreground" },
    { text: "fácil e rápida", className: "bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent" },
    { text: " para seu negócio", className: "text-foreground" },
  ];
  const fullText = parts.map((p) => p.text).join("");
  const [charCount, setCharCount] = useState(0);
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    if (charCount < fullText.length) {
      const timeout = setTimeout(() => setCharCount((c) => c + 1), 50);
      return () => clearTimeout(timeout);
    } else {
      const timeout = setTimeout(() => setShowCursor(false), 600);
      return () => clearTimeout(timeout);
    }
  }, [charCount, fullText.length]);

  let rendered = 0;
  return (
    <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
      {parts.map((part, i) => {
        const start = rendered;
        rendered += part.text.length;
        const visible = Math.max(0, Math.min(part.text.length, charCount - start));
        if (visible === 0) return null;
        return (
          <span key={i} className={part.className}>
            {part.text.slice(0, visible)}
          </span>
        );
      })}
      {showCursor && <span className="animate-pulse text-primary">|</span>}
    </h1>
  );
}

export function LandingHero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-background to-muted/30">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Text */}
          <div className="space-y-8">
            <ScrollReveal delay={0}>
              <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                Sistema para deliveries e restaurantes
              </span>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <TypewriterHeading />
            </ScrollReveal>

            <ScrollReveal delay={0.2}>
              <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
                Melhore a gestão do seu negócio e faça mais vendas com o Seu Genio!
              </p>
            </ScrollReveal>

            <ScrollReveal delay={0.3}>
              <Button size="lg" className="h-14 rounded-full px-10 text-base font-semibold shadow-lg shadow-primary/25" asChild>
                <Link to="/auth">
                  Contratar agora
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </ScrollReveal>
          </div>

          {/* Hero image */}
          <ScrollReveal variant="slide-right" delay={0.2} duration={0.8}>
            <div className="relative">
              <div className="absolute -inset-8 rounded-3xl bg-gradient-to-tr from-primary/8 via-transparent to-accent/8 blur-3xl" />
              <img
                src={heroDevices}
                alt="Dashboard de gerenciamento de restaurante em múltiplos dispositivos"
                className="relative w-full drop-shadow-2xl"
                loading="eager"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
