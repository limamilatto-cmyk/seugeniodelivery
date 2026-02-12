import { Smartphone, ClipboardList, Gift } from "lucide-react";

const advantages = [
  {
    icon: Smartphone,
    title: "Pedidos rápidos",
    description: "Faça pedidos em segundos",
    gradient: "from-[hsl(200,85%,55%)] to-[hsl(220,80%,50%)]",
  },
  {
    icon: ClipboardList,
    title: "Histórico e favoritos",
    description: "Veja e repita seus pedidos",
    gradient: "from-[hsl(25,95%,55%)] to-[hsl(350,80%,50%)]",
  },
  {
    icon: Gift,
    title: "Ofertas especiais",
    description: "Promoções com desconto",
    gradient: "from-[hsl(45,100%,55%)] to-[hsl(25,95%,55%)]",
  },
];

export function LandingAdvantages() {
  return (
    <section className="relative py-16 sm:py-24">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[hsl(220,50%,18%)] to-[hsl(220,60%,14%)]" />
      <div className="pointer-events-none absolute left-0 right-0 top-0 h-32 bg-gradient-to-b from-transparent to-transparent" />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-12 text-center font-display text-3xl font-bold text-white sm:text-4xl">
          Vantagens do cadastro
        </h2>

        <div className="space-y-6">
          {advantages.map((adv) => (
            <div
              key={adv.title}
              className="flex items-center gap-5 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-all hover:bg-white/10"
            >
              <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${adv.gradient} shadow-lg`}>
                <adv.icon className="h-7 w-7 text-white" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">{adv.title}</h3>
                <p className="text-sm text-white/70">{adv.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
