import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingCTA() {
  return (
    <section className="relative py-16 sm:py-20">
      {/* Background wave */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-[hsl(25,95%,50%)] via-[hsl(35,95%,55%)] to-[hsl(45,100%,55%)]" />

      <div className="mx-auto max-w-2xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-extrabold italic text-white drop-shadow-md sm:text-4xl lg:text-5xl">
          Seu gênio,{" "}
          <span className="block">faça seu pedido!</span>
        </h2>

        <div className="mt-8">
          <Button
            asChild
            size="lg"
            className="rounded-full bg-[hsl(140,60%,42%)] px-8 py-6 text-lg font-bold text-white shadow-xl hover:bg-[hsl(140,60%,48%)] border-0"
          >
            <a
              href="https://wa.me/5500000000000"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3"
            >
              <MessageCircle className="h-6 w-6" />
              Chame no WhatsApp!
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
