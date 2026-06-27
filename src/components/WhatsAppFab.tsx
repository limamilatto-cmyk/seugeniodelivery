export function WhatsAppFab() {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-end gap-3">
      {/* Balão do gênio */}
      <div className="relative mb-2 hidden sm:block animate-breathe-bubble">
        <div className="rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-sm font-semibold text-foreground shadow-xl ring-1 ring-black/5">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-primary">Seu Gênio</span>
          Posso ajudar? <span className="inline-block animate-pulse">✨</span>
        </div>
        {/* Rabinho do balão */}
        <div className="absolute -bottom-1 right-3 h-3 w-3 rotate-45 bg-white ring-1 ring-black/5" />
      </div>

      <a
        href="https://wa.me/5521995489601"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Fale conosco no WhatsApp"
        className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/5 animate-float-genie transition-transform hover:scale-110 active:scale-95"
      >
        <img src="/logo-seu-genio.png" alt="Suporte Seu Gênio" className="h-12 w-12 object-contain" />
      </a>
    </div>
  );
}
