import { Link } from "react-router-dom";
import {
  MapPin,
  ArrowRight,
  Bike,
  ShieldCheck,
  Headphones,
  ShoppingCart,
  Pill,
  ShoppingBag,
  Wine,
  PawPrint,
  MoreHorizontal,
  Search,
  Bag,
} from "lucide-react";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import mascot from "@/assets/landing-mascot.png";
import phoneMock from "@/assets/landing-phone-mock.png";

const NAV = [
  { label: "Início", href: "#inicio" },
  { label: "Sobre", href: "#sobre" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Vantagens", href: "#vantagens" },
  { label: "Contato", href: "#contato" },
];

const CATEGORIES = [
  { label: "Mercados", Icon: ShoppingCart },
  { label: "Farmácias", Icon: Pill },
  { label: "Lojas", Icon: ShoppingBag },
  { label: "Bebidas", Icon: Wine },
  { label: "Pet Shops", Icon: PawPrint },
  { label: "E muito mais", Icon: MoreHorizontal },
];

export function LandingV2() {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* NAVBAR */}
      <header className="absolute top-0 left-0 right-0 z-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoSeuGenio} alt="Seu Genio" className="h-12 w-12 object-contain" />
            <div className="leading-tight">
              <div className="text-xl font-extrabold tracking-tight text-white">SEU GÊNIO</div>
              <div className="-mt-1 inline-block rounded bg-white/95 px-2 text-[10px] font-bold tracking-wide text-[#0a4ad9]">
                Delivery
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {NAV.map((n, i) => (
              <a
                key={n.label}
                href={n.href}
                className={`text-sm font-medium text-white/90 hover:text-white transition-colors ${
                  i === 0 ? "border-b-2 border-white pb-1" : ""
                }`}
              >
                {n.label}
              </a>
            ))}
          </nav>

          <Link
            to="/auth"
            className="hidden items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0a4ad9] shadow-lg transition-transform hover:scale-105 lg:inline-flex"
          >
            Peça agora
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section
        id="inicio"
        className="relative overflow-hidden bg-gradient-to-br from-[#0b3fb3] via-[#0a4ad9] to-[#0b3fb3] pt-32 pb-20 text-white"
      >
        {/* faint genie lamp watermark */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: `radial-gradient(circle at 70% 50%, rgba(255,255,255,0.4) 0%, transparent 40%)`,
          }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">
          {/* Left content */}
          <div>
            <h1 className="font-display text-5xl font-extrabold uppercase italic leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              O Delivery
              <br />
              que <span className="text-sky-300">resolve</span>
              <br />
              pra você!
            </h1>

            <p className="mt-6 max-w-md text-base text-white/85">
              Rápido, prático e confiável. Tudo o que você precisa, a gente entrega!
            </p>

            {/* Address input */}
            <div className="mt-8 flex w-full max-w-xl items-center gap-2 rounded-full bg-white p-2 shadow-2xl">
              <div className="flex flex-1 items-center gap-2 px-4">
                <MapPin className="h-5 w-5 text-[#0a4ad9]" />
                <input
                  type="text"
                  placeholder="Digite seu endereço"
                  className="w-full bg-transparent py-2 text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full bg-[#0a4ad9] px-6 py-3 text-sm font-bold text-white transition-transform hover:scale-105"
              >
                Peça agora
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Trust badges */}
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              {[
                { Icon: Bike, t1: "Entrega rápida", t2: "em minutos" },
                { Icon: ShieldCheck, t1: "Segurança e", t2: "confiança" },
                { Icon: Headphones, t1: "Atendimento", t2: "humanizado" },
              ].map(({ Icon, t1, t2 }) => (
                <div key={t1} className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-xs font-semibold leading-tight text-white">
                    {t1}
                    <br />
                    {t2}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right mascot */}
          <div className="relative flex items-center justify-center">
            <img
              src={mascot}
              alt="Seu Gênio mascote"
              className="relative z-10 w-full max-w-lg drop-shadow-2xl"
              width={1024}
              height={1024}
            />
          </div>
        </div>
      </section>

      {/* CATEGORIES CARD */}
      <section id="sobre" className="-mt-10 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-slate-200/60 sm:p-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
              Tudo o que você precisa,
              <br />
              em um só lugar!
            </h2>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-[#0a4ad9] hover:text-[#0a4ad9]"
            >
              Ver todos
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map(({ label, Icon }) => (
              <div
                key={label}
                className="group flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-slate-200/70 p-5 transition-all hover:-translate-y-1 hover:border-[#0a4ad9]/40 hover:shadow-lg"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-[#0a4ad9] transition-colors group-hover:bg-[#0a4ad9] group-hover:text-white">
                  <Icon className="h-7 w-7" />
                </div>
                <span className="text-sm font-bold text-slate-800">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="como-funciona" className="bg-slate-50 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          {/* Phone mock */}
          <div className="flex justify-center">
            <img
              src={phoneMock}
              alt="App Seu Gênio"
              className="w-full max-w-sm"
              loading="lazy"
              width={768}
              height={1280}
            />
          </div>

          {/* Steps */}
          <div>
            <div className="mb-4 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#0a4ad9]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0a4ad9] text-[10px] text-white">
                ✦
              </span>
              Como funciona
            </div>
            <h2 className="font-display text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
              É simples, rápido
              <br />e sem complicação
            </h2>

            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {[
                {
                  n: 1,
                  Icon: Search,
                  title: "Escolha o que você precisa",
                  desc: "Navegue pelas categorias e encontre o que deseja.",
                },
                {
                  n: 2,
                  Icon: ShoppingBag,
                  title: "Faça seu pedido com segurança",
                  desc: "Confirmar o pedido é rápido, prático e 100% seguro.",
                },
                {
                  n: 3,
                  Icon: Bike,
                  title: "Receba onde estiver",
                  desc: "Entregamos com rapidez e cuidado até você.",
                },
              ].map(({ n, Icon, title, desc }) => (
                <div key={n} className="relative">
                  <div className="relative rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
                    <div className="absolute -top-3 left-4 flex h-7 w-7 items-center justify-center rounded-full bg-[#0a4ad9] text-xs font-bold text-white shadow">
                      {n}
                    </div>
                    <Icon className="mb-4 h-10 w-10 text-[#0a4ad9]" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-extrabold text-slate-900">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* APP DOWNLOAD CTA */}
      <section id="vantagens" className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a4ad9] to-[#0b3fb3] p-8 text-white shadow-xl sm:p-10">
          <div className="grid items-center gap-6 lg:grid-cols-[auto_1fr_auto_auto]">
            {/* Mascot small */}
            <img
              src={mascot}
              alt=""
              className="hidden h-32 w-32 object-contain lg:block"
              loading="lazy"
            />

            <div>
              <h3 className="font-display text-2xl font-extrabold leading-tight">
                Baixe nosso app e tenha
                <br />
                mais praticidade!
              </h3>
              <p className="mt-2 max-w-md text-sm text-white/80">
                Peça de onde estiver e acompanhe seu pedido em tempo real.
              </p>
            </div>

            {/* QR code */}
            <div className="rounded-xl bg-white p-3 shadow-md">
              <img
                src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=https://seugeniodelivery.lovable.app"
                alt="QR Code"
                className="h-32 w-32"
                loading="lazy"
              />
            </div>

            {/* Store buttons */}
            <div className="flex flex-col gap-3">
              <a
                href="#"
                className="flex items-center gap-3 rounded-xl bg-black px-5 py-2.5 text-white transition-transform hover:scale-105"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
                  <path d="M3 20.5V3.5c0-.6.4-1 .9-1.2l13.4 9.7L3.9 21.7c-.5-.2-.9-.6-.9-1.2zm14.7-8L20.7 11c1-.6 1-2 0-2.6l-3-1.7L14.5 10l3.2 2.5zM5.6 2l11.1 6.4-2.9 2.9L5.6 2zm0 20l8.2-9.3 2.9 2.9L5.6 22z"/>
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-[10px] uppercase opacity-80">Disponível no</div>
                  <div className="text-sm font-bold">Google Play</div>
                </div>
              </a>
              <a
                href="#"
                className="flex items-center gap-3 rounded-xl bg-black px-5 py-2.5 text-white transition-transform hover:scale-105"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
                  <path d="M16.4 1.5c.1 1.2-.4 2.4-1.1 3.2-.8.9-2 1.5-3.2 1.5-.1-1.2.4-2.4 1.2-3.2.8-.9 2-1.5 3.1-1.5zm3.6 16.4c-.6 1.3-.9 1.9-1.7 3-1.1 1.6-2.6 3.6-4.5 3.6-1.7 0-2.1-1.1-4.4-1.1-2.3 0-2.8 1.1-4.5 1.1-1.9 0-3.4-1.8-4.5-3.4C-.6 15.7-1 9.8 2 6.8 4 4.6 6.7 4.1 8.7 4.1c2 0 3.3 1.1 5 1.1 1.6 0 2.6-1.1 4.9-1.1 1.7 0 3.6 1 4.9 2.6-4.3 2.4-3.6 8.5-2.5 11.2z"/>
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-[10px] uppercase opacity-80">Baixar na</div>
                  <div className="text-sm font-bold">App Store</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* simple footer */}
      <footer id="contato" className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} Seu Gênio Delivery. Todos os direitos reservados.
      </footer>
    </div>
  );
}