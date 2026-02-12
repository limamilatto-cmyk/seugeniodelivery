import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import genioHero from "@/assets/genio-hero.jpeg";

export function LandingNavbar() {
  return (
    <header className="relative z-50 w-full">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <span className="font-display text-2xl font-extrabold text-white drop-shadow-lg">
            Seu <span className="text-[hsl(45,100%,55%)]">Gênio</span>
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-white/70">Delivery</span>
        </Link>

        {/* Actions */}
        <Button
          asChild
          className="rounded-full bg-[hsl(45,100%,55%)] px-6 font-bold text-[hsl(220,70%,15%)] shadow-lg hover:bg-[hsl(45,100%,60%)] border-0"
        >
          <Link to="/auth">Entrar</Link>
        </Button>
      </div>
    </header>
  );
}
