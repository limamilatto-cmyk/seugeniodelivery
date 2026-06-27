import { useEffect, useState, type FormEvent } from "react";
import { X, Send, Pencil } from "lucide-react";

const WHATSAPP_NUMBER = "5521995489601";
const STORAGE_KEY = "seu-genio:chat-customer-name";

interface WhatsAppFabProps {
  /** Mensagem inicial exibida no chat. Use {nome}, {loja} e {hora} como placeholders. */
  welcomeMessage?: string;
  /** Nome do cliente para personalizar a saudação. */
  customerName?: string;
  /** Nome da loja para personalizar a saudação. */
  storeName?: string;
  /** Número do WhatsApp (somente dígitos, com DDI). */
  phoneNumber?: string;
  /** Título exibido no header do chat. */
  agentName?: string;
}

function getGreeting(hour: number): string {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");
}

export function WhatsAppFab({
  welcomeMessage,
  customerName,
  storeName,
  phoneNumber = WHATSAPP_NUMBER,
  agentName = "Seu Gênio - Suporte",
}: WhatsAppFabProps = {}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [savedName, setSavedName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [editingName, setEditingName] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setSavedName(stored);
    } catch {
      /* ignore */
    }
  }, []);

  const now = new Date();
  const hourLabel = `${getGreeting(now.getHours())}`;
  const nome = (customerName?.trim() || savedName).trim();
  const loja = storeName?.trim() || "";
  const needsName = !nome || editingName;

  const defaultTemplate = nome
    ? "{hora}, {nome}! 👋 Como posso ajudar você{loja_suffix} hoje?"
    : "{hora}! 👋 Quer simplificar a gestão do seu delivery{loja_suffix}? Envie sua mensagem que respondo no WhatsApp!";

  const finalMessage = interpolate(welcomeMessage ?? defaultTemplate, {
    hora: hourLabel,
    nome,
    loja,
    loja_suffix: loja ? ` na ${loja}` : "",
  });

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const fallback = nome
      ? `Olá! Aqui é ${nome}${loja ? ` da ${loja}` : ""}, quero saber mais sobre o Seu Gênio.`
      : "Olá! Quero saber mais sobre o Seu Gênio.";
    const text = message.trim() || fallback;
    window.open(
      `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setMessage("");
    setOpen(false);
  };

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    try {
      localStorage.setItem(STORAGE_KEY, trimmed);
    } catch {
      /* ignore */
    }
    setSavedName(trimmed);
    setNameInput("");
    setEditingName(false);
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
              <div className="text-sm font-semibold leading-tight">{agentName}</div>
              <div className="flex items-center gap-1.5 text-xs opacity-90">
                <span className="inline-block h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                {nome && !editingName ? `Conversando com ${nome}` : "Online agora"}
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
                {needsName
                  ? "Olá! 👋 Antes de começar, como podemos te chamar?"
                  : finalMessage}
              </div>
            </div>
            {nome && !editingName && (
              <button
                type="button"
                onClick={() => {
                  setNameInput(nome);
                  setEditingName(true);
                }}
                className="ml-10 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary"
              >
                <Pencil className="h-3 w-3" /> alterar nome
              </button>
            )}
          </div>

          {/* Composer */}
          {needsName ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-2 border-t border-gray-100 bg-white p-3">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Seu nome..."
                autoFocus
                maxLength={60}
                className="flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none transition focus:border-primary focus:bg-white"
              />
              <button
                type="submit"
                disabled={!nameInput.trim()}
                className="flex-shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
              >
                Continuar
              </button>
            </form>
          ) : (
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
          )}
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
