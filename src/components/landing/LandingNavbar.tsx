import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, LogIn, Sparkles } from "lucide-react";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import { motion, AnimatePresence } from "framer-motion";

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
  { label: "Home", href: "/", type: "route" as const },
  { label: "Preços", href: "/#planos", type: "hash" as const },
  { label: "Download", href: "/download", type: "route" as const },
  { label: "Clientes", href: "/#segmentos", type: "hash" as const },
  { label: "Afiliados", href: "/#afiliados", type: "hash" as const },
  { label: "Sobre nós", href: "/#sobre", type: "hash" as const }];


  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 w-full transition-all duration-500 ${scrolled ? "py-3" : "py-5"}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className={`mx-auto flex h-16 items-center justify-between rounded-2xl px-6 transition-all duration-500 ${scrolled ? "bg-white/70 shadow-premium backdrop-blur-xl ring-1 ring-black/5" : "bg-transparent"}`}>
          {/* Logo */}
          <Link to="/" className="group flex items-center" aria-label="Início">
            <img
              src={logoSeuGenio}
              alt="Seu Gênio Delivery"
              className="h-14 w-auto max-w-[200px] object-contain sm:h-16 sm:max-w-[260px] lg:h-20 lg:max-w-[320px]"
            />
          </Link>

          {/* Desktop nav */}
          <div className="hidden items-center gap-1 rounded-full bg-secondary/30 p-1 ring-1 ring-black/5 lg:flex">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="rounded-full px-4 py-2 text-[13px] font-semibold text-muted-foreground transition-all hover:bg-white hover:text-foreground hover:shadow-sm"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-4 lg:flex">
            <Link to="/auth" className="group flex items-center gap-2 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground">
              <LogIn className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Acessar
            </Link>
            <Button asChild className="h-10 rounded-full px-6 font-bold shadow-premium transition-all hover:scale-105 active:scale-95">
              <Link to="/auth?tab=signup" className="flex items-center gap-2">
                Começar Agora
                <img src="/logo-seu-genio.png" alt="" className="h-4 w-4 object-contain" />
              </Link>
            </Button>
          </div>

          {/* Mobile menu toggle */}
          <button
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-soft ring-1 ring-black/5 lg:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <AnimatePresence mode="wait">
              {mobileOpen ? (
                <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                  <X className="h-5 w-5" />
                </motion.div>
              ) : (
                <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                  <Menu className="h-5 w-5" />
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </nav>
      </div>

      {/* Mobile nav */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute inset-x-4 top-24 z-50 overflow-hidden rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-black/5 lg:hidden"
          >
            <nav className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Button variant="outline" asChild className="h-12 rounded-xl font-bold">
                  <Link to="/auth" onClick={() => setMobileOpen(false)}>Login</Link>
                </Button>
                <Button asChild className="h-12 rounded-xl font-bold shadow-premium">
                  <Link to="/auth?tab=signup" onClick={() => setMobileOpen(false)}>Criar Conta</Link>
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );

}