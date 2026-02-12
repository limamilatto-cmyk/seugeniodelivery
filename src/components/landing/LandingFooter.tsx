import { Instagram, Facebook, Twitter } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="border-t border-white/10 bg-[hsl(220,70%,10%)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-5">
          <p className="text-sm text-white/60">
            © {new Date().getFullYear()} Seu Genio Delivery · Todos os direitos reservados.
          </p>

          <div className="flex items-center gap-4">
            <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/20 hover:text-white">
              <Instagram className="h-4 w-4" />
            </a>
            <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/20 hover:text-white">
              <Facebook className="h-4 w-4" />
            </a>
            <a href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/20 hover:text-white">
              <Twitter className="h-4 w-4" />
            </a>
          </div>

          <div className="flex gap-4 text-xs text-white/40">
            <a href="#" className="hover:text-white/60">Política de Privacidade</a>
            <span>|</span>
            <a href="#" className="hover:text-white/60">Termos de Uso</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
