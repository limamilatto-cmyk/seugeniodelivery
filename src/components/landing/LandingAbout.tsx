import { Sparkles, Target, Heart } from "lucide-react";

export function LandingAbout() {
  return (
    <section id="sobre" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Sparkles className="h-7 w-7 text-primary" />
        </div>
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          Sobre o Seu Gênio
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Somos uma plataforma brasileira de gestão para delivery, criada para
          simplificar a operação de restaurantes, lanchonetes e pizzarias com
          tecnologia acessível e poderosa.
        </p>

        <div className="mt-10 grid gap-4 sm:mt-12 sm:gap-6 md:grid-cols-2">
          <div className="rounded-2xl border bg-card p-6 text-left shadow-soft">
            <Target className="mb-3 h-6 w-6 text-primary" />
            <h3 className="font-bold">Nossa missão</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Empoderar pequenos e médios negócios com um ecossistema completo
              de vendas, gestão e atendimento.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-6 text-left shadow-soft">
            <Heart className="mb-3 h-6 w-6 text-primary" />
            <h3 className="font-bold">Nossos valores</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Simplicidade, suporte humano e tecnologia que cresce junto com o
              seu negócio.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}