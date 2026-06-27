import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { X, Send, Pencil, Headphones } from "lucide-react";

const WHATSAPP_NUMBER = "5521995489601";
const STORAGE_KEY = "seu-genio:chat-lead";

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

type LeadData = {
  nome?: string;
  interesse?: string;
  telefone?: string;
  mensagem?: string;
};

type ChatMsg = { from: "bot" | "user"; text: string };
type Step = "name" | "interest" | "phone" | "free";

function getGreeting(hour: number): string {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");
}

const INTERESTS = ["Conhecer planos", "Suporte técnico", "Sou afiliado", "Outro assunto"];

function buildHandoffMessage(lead: LeadData, extra?: string): string {
  const lines = ["Olá! 👋 Vim pelo chat do site e gostaria de falar com um atendente.", ""];
  if (lead.nome) lines.push(`*Nome:* ${lead.nome}`);
  if (lead.interesse) lines.push(`*Interesse:* ${lead.interesse}`);
  if (lead.telefone) lines.push(`*Telefone:* ${lead.telefone}`);
  if (lead.mensagem) lines.push(`*Mensagem:* ${lead.mensagem}`);
  if (extra && extra.trim()) lines.push(`*Detalhes:* ${extra.trim()}`);
  return lines.join("\n");
}

export function WhatsAppFab({
  welcomeMessage,
  customerName,
  storeName,
  phoneNumber = WHATSAPP_NUMBER,
  agentName = "Seu Gênio - Suporte",
}: WhatsAppFabProps = {}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [lead, setLead] = useState<LeadData>({});
  const [step, setStep] = useState<Step>("name");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setLead(JSON.parse(raw) as LeadData);
    } catch {
      /* ignore */
    }
  }, []);

  const hourLabel = useMemo(() => getGreeting(new Date().getHours()), []);
  const loja = storeName?.trim() || "";
  const propName = customerName?.trim();
  const nome = (propName || lead.nome || "").trim();

  // Define o passo inicial baseado nos dados já salvos
  useEffect(() => {
    if (!open) return;
    if (!nome) setStep("name");
    else if (!lead.interesse) setStep("interest");
    else setStep("free");
    // Mensagem inicial do bot
    const intro = nome
      ? interpolate(
          welcomeMessage ?? "{hora}, {nome}! 👋 Que bom te ver de novo{loja_suffix}. Como posso ajudar?",
          { hora: hourLabel, nome, loja, loja_suffix: loja ? ` na ${loja}` : "" }
        )
      : "Olá! 👋 Antes de começar, como podemos te chamar?";
    setMessages([{ from: "bot", text: intro }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const persist = (data: LeadData) => {
    setLead(data);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  };

  const pushBot = (text: string) => {
    setMessages((m) => [...m, { from: "bot", text }]);
  };
  const pushUser = (text: string) => {
    setMessages((m) => [...m, { from: "user", text }]);
  };

  const openWhatsApp = (text: string) => {
    window.open(
      `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handoffToAgent = (extra?: string) => {
    const text = buildHandoffMessage({ ...lead, nome }, extra);
    pushBot("Perfeito! Estou te encaminhando para um atendente no WhatsApp agora. 🚀");
    setTimeout(() => {
      openWhatsApp(text);
      setOpen(false);
    }, 600);
  };

  const advanceFromInterest = (interesse: string) => {
    const next = { ...lead, nome, interesse };
    persist(next);
    pushUser(interesse);
    setTimeout(() => {
      pushBot("Anotado! 📝 Se quiser, deixe seu *WhatsApp* (com DDD) para retornarmos — ou pule esta etapa.");
      setStep("phone");
    }, 300);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = input.trim();
    if (!value) return;

    // Detecta intenção de falar com atendente em qualquer momento
    if (/atend(ente|imento)|whats|humano/i.test(value)) {
      pushUser(value);
      setInput("");
      handoffToAgent(value);
      return;
    }

    if (step === "name") {
      pushUser(value);
      const next = { ...lead, nome: value };
      persist(next);
      setInput("");
      setTimeout(() => {
        pushBot(`Prazer, ${value}! 😊 Sobre o que você gostaria de falar?`);
        setStep("interest");
      }, 300);
      return;
    }

    if (step === "phone") {
      pushUser(value);
      const next = { ...lead, nome, telefone: value };
      persist(next);
      setInput("");
      setTimeout(() => {
        pushBot("Obrigado! Pode me contar com mais detalhes o que precisa, ou clicar em *Falar com atendente* para continuar no WhatsApp.");
        setStep("free");
      }, 300);
      return;
    }

    // step === "interest" (digitou em vez de escolher chip) ou "free"
    pushUser(value);
    const next = { ...lead, nome, mensagem: value, interesse: lead.interesse || value };
    persist(next);
    setInput("");
    if (step === "interest") {
      setTimeout(() => {
        pushBot("Entendi! 📝 Se quiser, deixe seu *WhatsApp* (com DDD) ou clique em *Falar com atendente*.");
        setStep("phone");
      }, 300);
    } else {
      setTimeout(() => {
        pushBot("Recebido! Quer que eu te conecte agora com um atendente humano?");
      }, 300);
    }
  };

  const resetChat = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setLead({});
    setStep("name");
    setMessages([{ from: "bot", text: "Olá! 👋 Antes de começar, como podemos te chamar?" }]);
  };

  const placeholder =
    step === "name"
      ? "Seu nome..."
      : step === "phone"
      ? "Seu WhatsApp (opcional)..."
      : "Digite sua mensagem...";

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="flex h-[520px] w-[360px] max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 animate-in fade-in slide-in-from-bottom-4 duration-200">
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
                {nome ? `Conversando com ${nome}` : "Online agora"}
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

          {/* Mensagens */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-gray-50 px-4 py-4">
            {messages.map((m, i) =>
              m.from === "bot" ? (
                <div key={i} className="flex gap-2">
                  <img
                    src="/logo-seu-genio.png"
                    alt=""
                    className="h-8 w-8 flex-shrink-0 rounded-full bg-white object-contain p-0.5 ring-1 ring-black/5"
                  />
                  <div className="max-w-[80%] whitespace-pre-line rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm text-foreground shadow-sm">
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground shadow-sm">
                    {m.text}
                  </div>
                </div>
              )
            )}

            {/* Chips de interesse */}
            {step === "interest" && (
              <div className="ml-10 flex flex-wrap gap-2 pt-1">
                {INTERESTS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => advanceFromInterest(opt)}
                    className="rounded-full border border-primary/30 bg-white px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary hover:text-white"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {/* Pular telefone */}
            {step === "phone" && (
              <div className="ml-10">
                <button
                  type="button"
                  onClick={() => {
                    pushUser("Prefiro não informar");
                    setTimeout(() => {
                      pushBot("Tudo bem! Me conte com mais detalhes o que precisa ou clique em *Falar com atendente*.");
                      setStep("free");
                    }, 300);
                  }}
                  className="text-[11px] text-muted-foreground underline hover:text-primary"
                >
                  pular esta etapa
                </button>
              </div>
            )}
          </div>

          {/* CTA Falar com atendente */}
          {step !== "name" && (
            <div className="flex items-center justify-between gap-2 border-t border-gray-100 bg-white px-3 py-2">
              <button
                type="button"
                onClick={() => handoffToAgent()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-green-500 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-green-600 active:scale-95"
              >
                <Headphones className="h-3.5 w-3.5" />
                Falar com atendente
              </button>
              <button
                type="button"
                onClick={resetChat}
                title="Reiniciar conversa"
                className="rounded-full p-2 text-muted-foreground transition hover:bg-gray-100 hover:text-primary"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Composer */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-gray-100 bg-white p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              autoFocus
              maxLength={300}
              className="flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none transition focus:border-primary focus:bg-white"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Enviar"
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-md transition hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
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
