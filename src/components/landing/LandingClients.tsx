import { ScrollReveal } from "./ScrollReveal";
import client1 from "@/assets/clients/client-1.png";
import client2 from "@/assets/clients/client-2.png";
import client3 from "@/assets/clients/client-3.png";
import client4 from "@/assets/clients/client-4.png";
import client5 from "@/assets/clients/client-5.png";
import client6 from "@/assets/clients/client-6.png";
import client7 from "@/assets/clients/client-7.png";
import client8 from "@/assets/clients/client-8.png";

const clients = [
  { src: client1, alt: "Saulo Pizzaria" },
  { src: client2, alt: "Big Burger" },
  { src: client3, alt: "Açaí Mix" },
  { src: client4, alt: "Sushi House" },
  { src: client5, alt: "Padaria Real" },
  { src: client6, alt: "Food Express" },
  { src: client7, alt: "Pizza Express" },
  { src: client8, alt: "Gelato Bom" },
];

const allClients = [...clients, ...clients];

export function LandingClients() {
  return (
    <section className="overflow-hidden border-y border-border/50 bg-background py-14">
      <ScrollReveal>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Esses negócios e muitos outros{" "}
            <span className="text-primary">usam o DeliveryJoy</span>
          </h2>
        </div>
      </ScrollReveal>

      <ScrollReveal variant="fade-in" delay={0.2}>
        <div className="relative mt-10">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-background to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-background to-transparent" />
          <div className="flex animate-scroll-x gap-8">
            {allClients.map((client, i) => (
              <div
                key={`${client.alt}-${i}`}
                className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-border/50 bg-card p-2 shadow-sm transition-shadow hover:shadow-md"
              >
                <img src={client.src} alt={client.alt} className="h-full w-full rounded-full object-cover" loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
