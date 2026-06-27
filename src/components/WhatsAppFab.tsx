import { useState, type FormEvent } from "react";
import { X, Send } from "lucide-react";

const WHATSAPP_NUMBER = "5521995489601";

export function WhatsAppFab() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const text = message.trim() || "Olá! Quero saber mais sobre o Seu Gênio.";
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setMessage("");
    setOpen(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[340px] max-w-[calc(100vw-3rem)] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="flex items-center gap-3 bg-primary px-4 py-3 text-white">
            <img
              src="/logo-seu-genio.png"
              alt="Seu Gênio"
              className="h-10 w-10 rounded-full bg-white object-contain p-1"
            />
            <div className="flex-1">
              <div className="text-sm font-semibold leading-tight">Seu Gênio - Suporte</div>
              <div className="flex items-center gap-1.5 text-xs opacity-90">
                <span className="inline-block h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                Online agora
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Fechar chat"
              className="rounded-full p-1 transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-3 bg-gray-50 px-4 py-5">
            <div className="flex gap-2">
              <img
                src="/logo-seu-genio.png"
                alt=""
                className="h-8 w-8 flex-shrink-0 rounded-full bg-white object-contain p-0.5 ring-1 ring-black/5"
              />
              <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm text-foreground shadow-sm">
                Olá! 👋 Quer simplificar a gestão do seu delivery? Envie sua mensagem que respondo no WhatsApp!
              </div>
            </div>
          </div>

          {/* Composer */}
          <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-gray-100 bg-white p-3">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Digite sua mensagem..."
              autoFocus
              className="flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none transition focus:border-primary focus:bg-white"
            />
            <button
              type="submit"
              aria-label="Enviar para WhatsApp"
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-md transition hover:scale-105 active:scale-95"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {!open && (
        <div className="relative mb-2 hidden sm:block animate-breathe-bubble">
          <div className="rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-sm font-semibold text-foreground shadow-xl ring-1 ring-black/5">
            <span className="block text-[11px] font-medium uppercase tracking-wide text-primary">Seu Gênio</span>
            Posso ajudar? <span className="inline-block animate-pulse">✨</span>
          </div>
          <div className="absolute -bottom-1 right-3 h-3 w-3 rotate-45 bg-white ring-1 ring-black/5" />
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir chat de suporte"
        className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/5 animate-float-genie transition-transform hover:scale-110 active:scale-95"
      >
        <img src="/logo-seu-genio.png" alt="Suporte Seu Gênio" className="h-12 w-12 object-contain" />
      </button>
    </div>
  );
}
