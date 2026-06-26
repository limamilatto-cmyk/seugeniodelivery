import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  ShoppingBag,
  BarChart3,
  Truck,
  CreditCard,
  Smartphone,
  QrCode,
  Check,
  ArrowRight,
  Zap,
  ShieldCheck,
  Clock
} from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import pixPayment from "@/assets/pix-payment.jpg";
import imgCardapio from "@/assets/features/cardapio-digital.jpg";
import imgPdv from "@/assets/features/pdv.jpg";
import imgQrcode from "@/assets/features/qrcode-mesa.jpg";
import imgEntregas from "@/assets/features/gestao-entregas.jpg";

const controlFeatures = [
  { icon: Smartphone, label: "Cardápio digital", image: imgCardapio, color: "bg-blue-500" },
  { icon: ShoppingBag, label: "Frente de caixa (PDV)", image: imgPdv, color: "bg-orange-500" },
  { icon: QrCode, label: "QR Code de mesas", image: imgQrcode, color: "bg-amber-500" },
  { icon: Truck, label: "Gestão de entregas", image: imgEntregas, color: "bg-emerald-500" },
];

const DOMINATE_WORDS = [
  "dominar o mercado",
  "vender mais todo dia",
  "escalar seu delivery",
  "encantar seus clientes",
];

function useTypewriter(words: string[], typeMs = 100, deleteMs = 55, pauseMs = 1500) {
  const [text, setText] = useState("");
  const [i, setI] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = words[i % words.length];
    if (!deleting && text === current) {
      const t = setTimeout(() => setDeleting(true), pauseMs);
      return () => clearTimeout(t);
    }
    if (deleting && text === "") {
      setDeleting(false);
      setI((p) => (p + 1) % words.length);
      return;
    }
    const t = setTimeout(() => {
      setText(deleting ? current.slice(0, text.length - 1) : current.slice(0, text.length + 1));
    }, deleting ? deleteMs : typeMs);
    return () => clearTimeout(t);
  }, [text, deleting, i, words, typeMs, deleteMs, pauseMs]);

  return text;
}

const highlights = [
  {
    icon: ShoppingBag,
    title: "Cardápio Digital",
    desc: "Seu próprio site de vendas, sem taxas abusivas e com controle total do seu negócio.",
    accent: "text-blue-500"
  },
  {
    icon: BarChart3,
    title: "Relatórios Completos",
    desc: "Dashboards com métricas de vendas, despesas, lucros e gráficos detalhados.",
    accent: "text-emerald-500"
  },
  {
    icon: CreditCard,
    title: "Pagamentos Integrados",
    desc: "Aceite PIX, cartões de crédito/débito e dinheiro com controle automático.",
    accent: "text-indigo-500"
  },
  {
    icon: Truck,
    title: "Gestão de Entregas",
    desc: "Acompanhe motoboys, rotas e status de entrega em tempo real.",
    accent: "text-orange-500"
  },
];

export function LandingFeatures() {
  const dominate = useTypewriter(DOMINATE_WORDS);
  return (
    <section id="funcionalidades" className="relative bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-32">
        
        {/* --- Controle total dos pedidos --- */}
        <div className="space-y-16">
          <div className="mx-auto max-w-3xl text-center">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 rounded-full bg-primary/5 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary ring-1 ring-primary/10"
            >
              <Zap className="h-3.5 w-3.5 fill-primary" />
              Performance e Agilidade
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="mt-6 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            >
              O ecossistema definitivo para <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                {dominate}
              </span>
              <span className="ml-1 inline-block h-[0.9em] w-[3px] -mb-1 animate-pulse bg-primary align-middle" />
            </motion.h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {controlFeatures.map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -8 }}
                className="group relative overflow-hidden rounded-[2rem] bg-secondary/30 p-2 ring-1 ring-black/5 transition-all hover:bg-white hover:shadow-premium"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                  <img
                    src={f.image}
                    alt={f.label}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                </div>
                <div className="flex items-center gap-4 p-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${f.color} text-white shadow-lg`}>
                    <f.icon className="h-5 w-5" />
                  </div>
                  <span className="font-display text-sm font-bold tracking-tight text-foreground">{f.label}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* --- Pix Automatizado (Side-by-side) --- */}
        <div className="relative overflow-hidden rounded-[3rem] bg-primary/[0.02] p-8 lg:p-16 ring-1 ring-primary/5">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/20">
                  <QrCode className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-primary">Exclusividade</p>
                  <h3 className="font-display text-2xl font-bold">PIX Automatizado</h3>
                </div>
              </div>
              
              <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Chega de conferência manual e <span className="text-primary">golpes do comprovante</span>
              </h2>

              <div className="space-y-4">
                {[
                  { icon: ShieldCheck, text: "Segurança total contra fraudes de pagamento", desc: "Nosso sistema valida o recebimento direto no banco." },
                  { icon: Clock, text: "Liberação instantânea do pedido", desc: "Assim que o cliente paga, a cozinha já recebe o alerta." }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground">{item.text}</p>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Button size="lg" className="h-12 rounded-xl font-bold shadow-premium" asChild>
                <Link to="/auth?tab=signup">Testar agora gratuitamente</Link>
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="absolute -inset-10 -z-10 rounded-full bg-primary/5 blur-3xl" />
              <img
                src={pixPayment}
                alt="Pagamento PIX"
                className="relative mx-auto max-w-md rounded-[2.5rem] shadow-premium ring-8 ring-white"
              />
              {/* Interactive Floating Badge */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="absolute -bottom-6 -right-6 rounded-2xl bg-white p-4 shadow-premium ring-1 ring-black/5"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold">✓</div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Recebido</p>
                    <p className="text-sm font-bold text-emerald-600">Pagamento Confirmado</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* --- Highlights Grid (Services) --- */}
        <div className="space-y-16">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Tudo o que seu negócio precisa <br />
              <span className="text-muted-foreground">em um único ecossistema</span>
            </h2>
          </div>

          <div className="grid gap-8 sm:grid-cols-2">
            {highlights.map((h, i) => (
              <motion.div
                key={h.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group relative rounded-[2.5rem] bg-white p-8 ring-1 ring-black/5 transition-all hover:shadow-premium"
              >
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary transition-all group-hover:scale-110 group-hover:bg-primary group-hover:text-white">
                  <h.icon className="h-7 w-7 transition-colors" />
                </div>
                <h3 className="font-display text-xl font-bold text-foreground">{h.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">{h.desc}</p>
                <div className="mt-6 flex items-center gap-2 font-bold text-primary opacity-0 transition-all group-hover:opacity-100">
                  Saiba mais <ArrowRight className="h-4 w-4" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
