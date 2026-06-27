import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Gift, Users, DollarSign, Link2 } from "lucide-react";
import { ScrollReveal, StaggerContainer, StaggerItem } from "./ScrollReveal";

const benefits = [
  {
    icon: Link2,
    title: "Gere seu link exclusivo",
    desc: "Cadastre-se como afiliado e receba um link personalizado para compartilhar.",
  },
  {
    icon: Users,
    title: "Indique novos negócios",
    desc: "Compartilhe seu link e quando alguém se cadastrar, fica vinculado a você.",
  },
  {
    icon: DollarSign,
    title: "Ganhe comissão",
    desc: "Receba 10% de comissão sobre cada indicação validada.",
  },
];

export function LandingAffiliate() {
  const word = "afiliado";
  const [typed, setTyped] = useState("");
  useEffect(() => {
    let i = 0;
    let deleting = false;
    const tick = () => {
      if (!deleting) {
        i++;
        setTyped(word.slice(0, i));
        if (i === word.length) {
          deleting = true;
          return setTimeout(tick, 1500);
        }
      } else {
        i--;
        setTyped(word.slice(0, i));
        if (i === 0) {
          deleting = false;
          return setTimeout(tick, 400);
        }
      }
      setTimeout(tick, deleting ? 60 : 120);
    };
    const t = setTimeout(tick, 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <section id="afiliados" className="py-20 sm:py-28 bg-gradient-to-br from-accent/10 via-accent/5 to-transparent">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10">
              <Gift className="h-7 w-7 text-accent" />
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Seja um{" "}
              <span className="bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent drop-shadow-sm font-extrabold">
                {typed}
              </span>
              <span className="ml-1 inline-block h-[1em] w-[3px] animate-pulse bg-primary align-middle" />
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Indique o Seu Genio para outros negócios e ganhe comissão por cada indicação. É simples, rápido e sem custo.
            </p>
          </div>
        </ScrollReveal>

        <StaggerContainer className="mt-16 grid gap-8 md:grid-cols-3">
          {benefits.map((b, i) => (
            <StaggerItem key={b.title}>
              <div className="relative rounded-2xl border border-border/50 bg-card p-6 text-center transition-all hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
                  {i + 1}
                </div>
                <div className="mx-auto mb-4 mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <b.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b.desc}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        <ScrollReveal delay={0.3}>
          <div className="mt-12 flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Button size="lg" className="h-14 rounded-full px-6 text-base font-semibold sm:px-10" asChild>
              <Link to="/afiliado">
                Quero ser afiliado
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="h-14 rounded-full px-6 text-base font-semibold sm:px-10" asChild>
              <Link to="/afiliado">
                Já sou afiliado — Entrar
              </Link>
            </Button>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
