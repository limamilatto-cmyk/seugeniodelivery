import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { X, Check, ArrowRight } from "lucide-react";
import { ScrollReveal, StaggerContainer, StaggerItem } from "./ScrollReveal";

const oldWay = [
  "Desorganização no atendimento",
  "Falhas de comunicação",
  "Erros nos pedidos",
  "Perda de clientes",
];

const newWay = [
  "Agilidade e organização nos pedidos",
  "Suporte humanizado e eficiente",
  "Excelência no atendimento",
  "Melhore a experiência do seu cliente",
];

const CHAOS_WORDS = ["caótico", "desorganizado", "lento", "manual", "ultrapassado"];

function useTypewriter(words: string[], typeMs = 110, deleteMs = 60, pauseMs = 1400) {
  const [text, setText] = useState("");
  const [i, setI] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = words[i % words.length];
    if (!deleting && text === current) {
      const t = setTimeout(() => setDeleting(true), pauseMs);
      return () => clearTimeout(t);
    }
    if (deleting && text === "") {
      setDeleting(false);
      setI((p) => (p + 1) % words.length);
      return;
    }
    const t = setTimeout(() => {
      setText(deleting ? current.slice(0, text.length - 1) : current.slice(0, text.length + 1));
    }, deleting ? deleteMs : typeMs);
    return () => clearTimeout(t);
  }, [text, deleting, i, words, typeMs, deleteMs, pauseMs]);

  return text;
}

export function LandingTransformation() {
  const chaos = useTypewriter(CHAOS_WORDS);
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              Transformação Digital
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Diga adeus ao atendimento{" "}
              <span className="text-primary">
                {chaos}
                <span className="ml-1 inline-block w-[2px] -mb-1 h-[1em] bg-primary animate-pulse align-middle" />
              </span>
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              O futuro é integrado, rápido e automatizado. O Seu Genio se adapta ao novo comportamento do cliente.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-16 grid gap-8 md:grid-cols-2">
          <ScrollReveal variant="slide-left" delay={0.1}>
            <div className="h-full rounded-3xl border-2 border-destructive/20 bg-destructive/5 p-8">
              <span className="inline-block rounded-full bg-destructive/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-destructive">
                Sem o Seu Genio
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-foreground">O jeito antigo</h3>
              <ul className="mt-6 space-y-4">
                {oldWay.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-destructive/15">
                      <X className="h-3.5 w-3.5 text-destructive" />
                    </div>
                    <span className="text-sm text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </ScrollReveal>

          <ScrollReveal variant="slide-right" delay={0.2}>
            <div className="h-full rounded-3xl border-2 border-primary/20 bg-primary/5 p-8">
              <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                Com o Seu Genio
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-foreground">O jeito novo</h3>
              <ul className="mt-6 space-y-4">
                {newWay.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15">
                      <Check className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="text-sm text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
              <Button className="mt-8 rounded-full" asChild>
                <Link to="/auth">
                  Quero contratar
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
