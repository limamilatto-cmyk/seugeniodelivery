import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, LogIn } from "lucide-react";
import logoSeuGenio from "@/assets/logo-seu-genio.png";

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const fullText = "Seu Genio";
  const [displayedText, setDisplayedText] = useState("");
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayedText(fullText.slice(0, i));
      if (i >= fullText.length) {
        clearInterval(interval);
        setTimeout(() => setShowCursor(false), 600);
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);
  const navLinks = [
  { label: "Home", href: "#" },
  { label: "Produto", href: "#funcionalidades" },
  { label: "Preços", href: "#planos" },
  { label: "Clientes", href: "#segmentos" },
  { label: "Download", href: "/download", isRoute: true },
  { label: "Afiliados", href: "#afiliados" },
  { label: "Sobre nós", href: "#" }];


  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full border-b border-white/10 bg-background/60 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <img src={logoSeuGenio} alt="Seu Genio" className="h-14 w-14 rounded-xl object-contain" />
          <span className="font-display text-xl font-bold text-primary">
            {displayedText.length <= 4 ?
            displayedText :

            <>
                {displayedText.slice(0, 4)}
                <span className="text-accent">{displayedText.slice(4)}</span>
              </>
            }
            {showCursor && <span className="animate-pulse">|</span>}
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) =>
            (link as any).isRoute ? (
              <Link
                key={link.label}
                to={link.href}
                className="text-sm font-medium transition-colors text-black"
              >
                {link.label}
              </Link>
            ) : (
              <a
                key={link.label}
                href={link.href}
                className="text-sm font-medium transition-colors text-black"
              >
                {link.label}
              </a>
            )
          )}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Button variant="ghost" asChild className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90">
            <Link to="/auth" className="flex items-center gap-2">
              <LogIn className="h-4 w-4" />
              Acessar gestor
            </Link>
          </Button>
          <Button asChild className="rounded-full">
            <Link to="/auth?tab=signup">Começar Agora</Link>
          </Button>
        </div>

        {/* Mobile menu toggle */}
        <button
          className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground lg:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}>

          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile nav */}
      {mobileOpen &&
      <div className="border-t border-border bg-background px-4 pb-4 pt-2 lg:hidden">
          <nav className="flex flex-col gap-3">
            {navLinks.map((link) =>
              (link as any).isRoute ? (
                <Link
                  key={link.label}
                  to={link.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  key={link.label}
                  href={link.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </a>
              )
            )}
            <div className="mt-2 flex flex-col gap-2">
              <Button variant="outline" asChild className="w-full rounded-full">
                <Link to="/auth">
                  <LogIn className="mr-2 h-4 w-4" />
                  Acessar gestor
                </Link>
              </Button>
              <Button asChild className="w-full rounded-full">
                <Link to="/auth">Começar Agora</Link>
              </Button>
            </div>
          </nav>
        </div>
      }
    </header>);

}