import { useState, useRef, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Store, Clock, MapPin, Phone, DollarSign, Bell, Shield, Link2, Copy, Check,
  ExternalLink, Upload, ImageIcon, Trash2, Loader2, Image as ImageLucide,
  Palette, LayoutGrid, LayoutList, Rows3, Type, Square, CircleDot, Sparkles,
  Printer, Wifi, WifiOff, TestTube, Unplug, Zap, Truck, Settings, UtensilsCrossed,
  Eye, ShieldCheck, ChevronRight
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useThermalPrinter } from "@/contexts/ThermalPrinterContext";
import { BAUD_RATES } from "@/hooks/useThermalPrinter";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import { cn } from "@/lib/utils";

// ─── Sidebar Navigation Items ───
const NAV_SECTIONS = [
  {
    label: "LOJA",
    items: [
      { id: "info", label: "Informações & Horários", icon: Store },
    ],
  },
  {
    label: "OPERAÇÃO",
    items: [
      { id: "delivery", label: "Delivery", icon: Truck },
      { id: "notifications", label: "Pedidos & Alertas", icon: Bell },
      { id: "tables", label: "Mesas & Comandas", icon: UtensilsCrossed },
    ],
  },
  {
    label: "CARDÁPIO",
    items: [
      { id: "products", label: "Produtos & Pizza", icon: Store },
    ],
  },
  {
    label: "VISUAL",
    items: [
      { id: "theme", label: "Tema & Banner", icon: Palette },
    ],
  },
  {
    label: "SISTEMA",
    items: [
      { id: "printer", label: "Impressão", icon: Printer },
      { id: "loyalty", label: "Fidelidade", icon: Sparkles },
      { id: "integrations", label: "Integrações", icon: Zap },
    ],
  },
  {
    label: "PRIVACIDADE",
    items: [
      { id: "permissions", label: "LGPD", icon: ShieldCheck },
    ],
  },
];

// ─── Interfaces ───
interface StoreForm {
  name: string;
  slug: string;
  phone: string;
  address: string;
  opening_hours: string;
  estimated_prep_time: string;
  min_order: number;
  delivery_active: boolean;
  pickup_active: boolean;
  description: string;
}

export default function ConfiguracoesPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("info");

  const [form, setForm] = useState<StoreForm>({
    name: store?.name || "",
    slug: store?.slug || "",
    phone: store?.phone || "",
    address: store?.address || "",
    opening_hours: store?.opening_hours || "",
    estimated_prep_time: store?.estimated_prep_time || "",
    min_order: store?.min_order || 0,
    delivery_active: store?.delivery_active ?? true,
    pickup_active: store?.pickup_active ?? true,
    description: store?.description || "",
  });

  const [copied, setCopied] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(store?.logo_url || null);
  const [bannerUrl, setBannerUrl] = useState<string | null>((store as any)?.banner_url || null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [menuLayout, setMenuLayout] = useState<string>((store as any)?.menu_layout || "grid");
  const [menuColor, setMenuColor] = useState<string>((store as any)?.menu_color || "default");
  const [menuFont, setMenuFont] = useState<string>((store as any)?.menu_font || "default");
  const [menuBorderRadius, setMenuBorderRadius] = useState<string>((store as any)?.menu_border_radius || "medium");
  const [menuButtonStyle, setMenuButtonStyle] = useState<string>((store as any)?.menu_button_style || "filled");
  const [menuBgImage, setMenuBgImage] = useState<string | null>((store as any)?.menu_bg_image || null);
  const [menuCustomColor, setMenuCustomColor] = useState<string>((store as any)?.menu_custom_color || "#e53e3e");
  const [uploadingBg, setUploadingBg] = useState(false);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const [notifConfig, setNotifConfig] = useState({
    newOrder: true,
    orderReady: true,
    lowStock: true,
    newReview: false,
  });

  useEffect(() => {
    if (store) {
      setForm({
        name: store.name || "",
        slug: store.slug || "",
        phone: store.phone || "",
        address: store.address || "",
        opening_hours: store.opening_hours || "",
        estimated_prep_time: store.estimated_prep_time || "",
        min_order: store.min_order || 0,
        delivery_active: store.delivery_active ?? true,
        pickup_active: store.pickup_active ?? true,
        description: store.description || "",
      });
      setLogoUrl(store.logo_url || null);
      setBannerUrl((store as any).banner_url || null);
      setMenuLayout((store as any).menu_layout || "grid");
      setMenuColor((store as any).menu_color || "default");
      setMenuFont((store as any).menu_font || "default");
      setMenuBorderRadius((store as any).menu_border_radius || "medium");
      setMenuButtonStyle((store as any).menu_button_style || "filled");
      setMenuBgImage((store as any).menu_bg_image || null);
      setMenuCustomColor((store as any).menu_custom_color || "#e53e3e");
    }
  }, [store]);

  // ─── Upload Handlers ───
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !store) return;
    if (!file.type.startsWith("image/")) { toast({ title: "Erro", description: "Selecione um arquivo de imagem.", variant: "destructive" }); return; }
    if (file.size > 2 * 1024 * 1024) { toast({ title: "Erro", description: "A imagem deve ter no máximo 2MB.", variant: "destructive" }); return; }
    setUploading(true);
    const ext = file.name.split(".").pop();
    const filePath = `logos/${store.id}/logo.${ext}`;
    await supabase.storage.from("product-images").remove([filePath]);
    const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, file, { upsert: true });
    if (uploadError) { toast({ title: "Erro ao enviar", description: uploadError.message, variant: "destructive" }); setUploading(false); return; }
    const { data: publicData } = supabase.storage.from("product-images").getPublicUrl(filePath);
    const url = publicData.publicUrl;
    const { error: updateError } = await supabase.from("stores").update({ logo_url: url }).eq("id", store.id);
    if (updateError) { toast({ title: "Erro ao salvar", description: updateError.message, variant: "destructive" }); }
    else { setLogoUrl(url); toast({ title: "Logo atualizada com sucesso!" }); }
    setUploading(false);
  };

  const handleRemoveLogo = async () => {
    if (!store) return;
    setUploading(true);
    const { error } = await supabase.from("stores").update({ logo_url: null }).eq("id", store.id);
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); }
    else { setLogoUrl(null); toast({ title: "Logo removida!" }); }
    setUploading(false);
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !store) return;
    if (!file.type.startsWith("image/")) { toast({ title: "Erro", description: "Selecione um arquivo de imagem.", variant: "destructive" }); return; }
    if (file.size > 5 * 1024 * 1024) { toast({ title: "Erro", description: "A imagem deve ter no máximo 5MB.", variant: "destructive" }); return; }
    setUploading(true);
    const ext = file.name.split(".").pop();
    const filePath = `banners/${store.id}/banner.${ext}`;
    await supabase.storage.from("product-images").remove([filePath]);
    const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, file, { upsert: true });
    if (uploadError) { toast({ title: "Erro ao enviar", description: uploadError.message, variant: "destructive" }); setUploading(false); return; }
    const { data: publicData } = supabase.storage.from("product-images").getPublicUrl(filePath);
    const url = publicData.publicUrl;
    const { error: updateError } = await supabase.from("stores").update({ banner_url: url } as any).eq("id", store.id);
    if (updateError) { toast({ title: "Erro ao salvar", description: updateError.message, variant: "destructive" }); }
    else { setBannerUrl(url); toast({ title: "Foto de capa atualizada!" }); }
    setUploading(false);
  };

  const handleRemoveBanner = async () => {
    if (!store) return;
    setUploading(true);
    const { error } = await supabase.from("stores").update({ banner_url: null } as any).eq("id", store.id);
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); }
    else { setBannerUrl(null); toast({ title: "Foto de capa removida!" }); }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!store) return;
    setSaving(true);
    const slugValue = form.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (!slugValue || slugValue.length < 3) {
      toast({ title: "Erro", description: "O slug deve ter pelo menos 3 caracteres.", variant: "destructive" });
      setSaving(false); return;
    }
    if (slugValue !== store.slug) {
      const { data: existing } = await supabase.from("stores").select("id").eq("slug", slugValue).neq("id", store.id).maybeSingle();
      if (existing) { toast({ title: "Erro", description: "Esse slug já está em uso.", variant: "destructive" }); setSaving(false); return; }
    }
    const { error } = await supabase.from("stores").update({
      name: form.name, slug: slugValue, phone: form.phone || null, address: form.address || null,
      opening_hours: form.opening_hours || null, estimated_prep_time: form.estimated_prep_time || null,
      min_order: form.min_order, delivery_active: form.delivery_active, pickup_active: form.pickup_active, description: form.description || null,
    }).eq("id", store.id);
    if (error) { toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" }); }
    else { toast({ title: "Configurações salvas com sucesso!" }); }
    setSaving(false);
  };

  const handleSaveTheme = async () => {
    if (!store) return;
    setSavingTheme(true);
    const { error } = await supabase.from("stores").update({
      menu_layout: menuLayout, menu_color: menuColor, menu_font: menuFont,
      menu_border_radius: menuBorderRadius, menu_button_style: menuButtonStyle,
      menu_bg_image: menuBgImage, menu_custom_color: menuCustomColor === "#e53e3e" ? null : menuCustomColor,
    } as any).eq("id", store.id);
    if (error) { toast({ title: "Erro ao salvar tema", description: error.message, variant: "destructive" }); }
    else { toast({ title: "Tema salvo com sucesso!" }); }
    setSavingTheme(false);
  };

  const storeUrl = store ? `${window.location.origin}/${store.slug}` : "";
  const handleCopyLink = () => {
    navigator.clipboard.writeText(storeUrl);
    setCopied(true);
    toast({ title: "Link copiado!" });
    setTimeout(() => setCopied(false), 2000);
  };

  // ─── Theme Options ───
  const LAYOUT_OPTIONS = [
    { id: "grid", label: "Grade", icon: LayoutGrid, desc: "Produtos em grade 2 colunas" },
    { id: "list", label: "Lista", icon: LayoutList, desc: "Produtos em lista expandida" },
    { id: "compact", label: "Compacto", icon: Rows3, desc: "Lista compacta" },
  ];
  const COLOR_OPTIONS = [
    { id: "default", label: "Padrão", colors: ["hsl(222,47%,31%)", "hsl(0,84%,60%)"] },
    { id: "warm", label: "Quente", colors: ["hsl(20,90%,48%)", "hsl(38,92%,50%)"] },
    { id: "cool", label: "Frio", colors: ["hsl(210,80%,50%)", "hsl(190,80%,42%)"] },
    { id: "dark", label: "Escuro", colors: ["hsl(0,0%,15%)", "hsl(0,0%,30%)"] },
    { id: "nature", label: "Natural", colors: ["hsl(142,60%,35%)", "hsl(85,50%,45%)"] },
    { id: "purple", label: "Roxo", colors: ["hsl(270,70%,50%)", "hsl(290,60%,55%)"] },
  ];
  const FONT_OPTIONS = [
    { id: "default", label: "Padrão", family: "Inter", sample: "Aa" },
    { id: "modern", label: "Moderna", family: "Plus Jakarta Sans", sample: "Aa" },
    { id: "elegant", label: "Elegante", family: "Georgia", sample: "Aa" },
    { id: "rounded", label: "Arredondada", family: "Nunito", sample: "Aa" },
  ];
  const BORDER_OPTIONS = [
    { id: "none", label: "Reto", radius: "0", preview: "rounded-none" },
    { id: "small", label: "Sutil", radius: "0.375rem", preview: "rounded-md" },
    { id: "medium", label: "Médio", radius: "0.75rem", preview: "rounded-xl" },
    { id: "large", label: "Pílula", radius: "1.5rem", preview: "rounded-3xl" },
  ];
  const BUTTON_STYLE_OPTIONS = [
    { id: "filled", label: "Preenchido", desc: "Botão sólido com cor" },
    { id: "outline", label: "Contorno", desc: "Apenas borda colorida" },
    { id: "soft", label: "Suave", desc: "Fundo translúcido" },
  ];
  const THEME_PRESETS = [
    { id: "classico", label: "🍕 Clássico", desc: "Tradicional", layout: "grid", color: "default", font: "default", border: "medium", button: "filled" },
    { id: "moderno", label: "🍔 Moderno", desc: "Minimalista", layout: "list", color: "cool", font: "modern", border: "large", button: "soft" },
    { id: "elegante", label: "🍷 Elegante", desc: "Sofisticado", layout: "grid", color: "dark", font: "elegant", border: "small", button: "outline" },
    { id: "natural", label: "🥗 Natural", desc: "Orgânico", layout: "list", color: "nature", font: "rounded", border: "large", button: "filled" },
    { id: "rapido", label: "🚀 Fast Food", desc: "Vibrante", layout: "compact", color: "warm", font: "modern", border: "medium", button: "filled" },
    { id: "roxo", label: "💜 Premium", desc: "Exclusivo", layout: "grid", color: "purple", font: "elegant", border: "small", button: "outline" },
  ];
  const applyPreset = (preset: typeof THEME_PRESETS[0]) => {
    setMenuLayout(preset.layout); setMenuColor(preset.color); setMenuFont(preset.font);
    setMenuBorderRadius(preset.border); setMenuButtonStyle(preset.button);
  };

  // ─── Render Content by Tab ───
  const renderContent = () => {
    switch (activeTab) {
      case "info": return <InfoTab form={form} setForm={setForm} store={store} storeUrl={storeUrl} copied={copied} handleCopyLink={handleCopyLink} logoUrl={logoUrl} bannerUrl={bannerUrl} uploading={uploading} fileInputRef={fileInputRef} bannerInputRef={bannerInputRef} handleLogoUpload={handleLogoUpload} handleRemoveLogo={handleRemoveLogo} handleBannerUpload={handleBannerUpload} handleRemoveBanner={handleRemoveBanner} handleSave={handleSave} saving={saving} />;
      case "delivery": return <DeliveryTab form={form} setForm={setForm} handleSave={handleSave} saving={saving} />;
      case "notifications": return <NotificationsTab notifConfig={notifConfig} setNotifConfig={setNotifConfig} />;
      case "tables": return <StubTab title="Mesas & Comandas" desc="Configure mesas, QR codes e comandas. Acesse a página de Mesas para gerenciamento completo." />;
      case "products": return <StubTab title="Produtos & Pizza" desc="Configure tamanhos de pizza e opções de cardápio. Acesse a página de Produtos para gerenciamento completo." />;
      case "theme": return <ThemeTab {...{ menuLayout, setMenuLayout, menuColor, setMenuColor, menuFont, setMenuFont, menuBorderRadius, setMenuBorderRadius, menuButtonStyle, setMenuButtonStyle, menuBgImage, setMenuBgImage, menuCustomColor, setMenuCustomColor, uploadingBg, setUploadingBg, bgInputRef, bannerUrl, setBannerUrl, bannerInputRef, handleBannerUpload, handleRemoveBanner, uploading, store, toast, LAYOUT_OPTIONS, COLOR_OPTIONS, FONT_OPTIONS, BORDER_OPTIONS, BUTTON_STYLE_OPTIONS, THEME_PRESETS, applyPreset, handleSaveTheme, savingTheme }} />;
      case "printer": return <PrinterTab store={store} />;
      case "loyalty": return <StubTab title="Fidelidade" desc="Configure programas de fidelidade. Acesse a página de Fidelidade para gerenciamento completo." />;
      case "integrations": return <StubTab title="Integrações" desc="Configure integrações com serviços externos. Acesse a página de Integrações para gerenciamento completo." />;
      case "permissions": return <PermissionsTab />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground">Gerencie todas as configurações da sua loja.</p>
      </div>

      <div className="flex gap-6 min-h-[600px]">
        {/* Sidebar Navigation */}
        <nav className="w-[240px] shrink-0 space-y-1">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-3">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/50">
                {section.label}
              </p>
              {section.items.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium transition-all",
                      isActive
                        ? "bg-primary/10 text-primary shadow-sm"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <item.icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground/60")} />
                    <span className="flex-1 text-left">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Content Area */}
        <div className="flex-1 min-w-0">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}

/* ─── Section Header ─── */
function SectionHeader({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

/* ─── Field Group ─── */
function FieldGroup({ label, icon: Icon, children, hint }: { label: string; icon?: any; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5 text-[13px] font-medium">
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground/60" />}
        {label}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground/70">{hint}</p>}
    </div>
  );
}

/* ─── Info Tab ─── */
function InfoTab({ form, setForm, store, storeUrl, copied, handleCopyLink, logoUrl, bannerUrl, uploading, fileInputRef, bannerInputRef, handleLogoUpload, handleRemoveLogo, handleBannerUpload, handleRemoveBanner, handleSave, saving }: any) {
  const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
  const defaultSchedule = Object.fromEntries(DAYS.map((day) => [day, { open: "08:00", close: "22:00", closed: false }])) as Record<string, { open: string; close: string; closed: boolean }>;

  let schedule = { ...defaultSchedule };
  try {
    const parsed = form.opening_hours ? JSON.parse(form.opening_hours) : null;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      DAYS.forEach((day) => { const p = parsed[day]; schedule[day] = { open: p?.open || "08:00", close: p?.close || "22:00", closed: typeof p?.closed === "boolean" ? p.closed : false }; });
    }
  } catch { /* ignore */ }

  const updateDay = (day: string, field: string, value: string | boolean) => {
    const updated = { ...schedule, [day]: { ...schedule[day], [field]: value } };
    setForm({ ...form, opening_hours: JSON.stringify(updated) });
  };

  return (
    <div className="space-y-8">
      <SectionHeader title="Identificação" desc="Nome e logo que seus clientes verão." />

      {/* Store Name */}
      <div className="space-y-5">
        <FieldGroup label="Nome da Loja" icon={Store}>
          <Input value={form.name} onChange={(e: any) => setForm({ ...form, name: e.target.value })} className="rounded-[10px]" />
        </FieldGroup>

        {/* Logo */}
        <FieldGroup label="Logo da Loja (opcional)" hint="Imagem que aparece no topo do cardápio">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] border-2 border-dashed border-muted-foreground/20 bg-muted/40 overflow-hidden">
              {logoUrl ? <img src={logoUrl} alt="Logo" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-muted-foreground/40" />}
            </div>
            <div className="flex gap-2">
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="rounded-[10px] text-xs">
                <Upload className="mr-1.5 h-3.5 w-3.5" />{uploading ? "Enviando..." : "Enviar"}
              </Button>
              {logoUrl && (
                <Button variant="ghost" size="sm" onClick={handleRemoveLogo} disabled={uploading} className="text-destructive text-xs">
                  <Trash2 className="mr-1 h-3.5 w-3.5" />Remover
                </Button>
              )}
            </div>
          </div>
        </FieldGroup>

        {/* Banner */}
        <FieldGroup label="Foto de Capa (opcional)" hint="Imagem de fundo exibida no topo do cardápio">
          <div className="flex h-24 w-full items-center justify-center rounded-[10px] border-2 border-dashed border-muted-foreground/20 bg-muted/40 overflow-hidden">
            {bannerUrl ? <img src={bannerUrl} alt="Capa" className="h-full w-full object-cover" /> : <div className="flex items-center gap-2 text-muted-foreground/40"><Upload className="h-4 w-4" /><span className="text-xs">Enviar imagem</span></div>}
          </div>
          <div className="flex gap-2 mt-2">
            <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
            <Button variant="outline" size="sm" onClick={() => bannerInputRef.current?.click()} disabled={uploading} className="rounded-[10px] text-xs">
              <Upload className="mr-1.5 h-3.5 w-3.5" />{bannerUrl ? "Trocar" : "Enviar"}
            </Button>
            {bannerUrl && (
              <Button variant="ghost" size="sm" onClick={handleRemoveBanner} disabled={uploading} className="text-destructive text-xs"><Trash2 className="mr-1 h-3.5 w-3.5" />Remover</Button>
            )}
          </div>
        </FieldGroup>
      </div>

      <hr className="border-border/50" />
      <SectionHeader title="Contato e Localização" desc="Informações de contato e onde sua loja fica." />

      <div className="space-y-5">
        <FieldGroup label="WhatsApp da Loja" icon={Phone} hint="Número com DDD. Usado para enviar notificações.">
          <Input value={form.phone} onChange={(e: any) => setForm({ ...form, phone: e.target.value })} placeholder="(21) 99548-9601" className="rounded-[10px]" />
        </FieldGroup>

        <FieldGroup label="Descrição / Subtítulo" icon={Store}>
          <Input value={form.description} onChange={(e: any) => setForm({ ...form, description: e.target.value })} placeholder="A melhor hamburgueria da cidade" className="rounded-[10px]" />
        </FieldGroup>

        <FieldGroup label="Endereço da Loja" icon={MapPin}>
          <Input value={form.address} onChange={(e: any) => setForm({ ...form, address: e.target.value })} placeholder="Rua, número - Bairro" className="rounded-[10px]" />
        </FieldGroup>

        <FieldGroup label="Slug (URL)" icon={Link2} hint="Apenas letras minúsculas, números e hífens.">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground whitespace-nowrap">{window.location.origin}/</span>
            <Input value={form.slug} onChange={(e: any) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} placeholder="minha-loja" className="font-mono text-sm rounded-[10px]" />
          </div>
        </FieldGroup>

        {store && (
          <div className="flex items-center gap-2 p-3 rounded-[10px] bg-muted/40 border border-border/50">
            <Link2 className="h-4 w-4 text-primary shrink-0" />
            <span className="text-xs font-mono text-muted-foreground flex-1 truncate">{storeUrl}</span>
            <Button variant="ghost" size="sm" onClick={handleCopyLink} className="h-7 px-2">
              {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
            <Button variant="ghost" size="sm" asChild className="h-7 px-2">
              <a href={storeUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /></a>
            </Button>
          </div>
        )}
      </div>

      <hr className="border-border/50" />
      <SectionHeader title="Horários de Funcionamento" desc="Defina os horários de cada dia da semana." />

      <div className="space-y-2">
        {DAYS.map((day) => (
          <div key={day} className="flex items-center gap-3 py-1.5">
            <span className="w-14 text-xs font-medium text-muted-foreground shrink-0">{day.slice(0, 3)}</span>
            <Switch checked={!schedule[day].closed} onCheckedChange={(v: boolean) => updateDay(day, "closed", !v)} className="scale-[0.8]" />
            {schedule[day].closed ? (
              <span className="text-xs text-destructive font-medium">Fechado</span>
            ) : (
              <div className="flex items-center gap-1.5">
                <Input type="time" className="h-8 w-24 text-xs rounded-[10px]" value={schedule[day].open} onChange={(e: any) => updateDay(day, "open", e.target.value)} />
                <span className="text-xs text-muted-foreground">às</span>
                <Input type="time" className="h-8 w-24 text-xs rounded-[10px]" value={schedule[day].close} onChange={(e: any) => updateDay(day, "close", e.target.value)} />
              </div>
            )}
          </div>
        ))}
      </div>

      <hr className="border-border/50" />
      <SectionHeader title="Pedido" desc="Tempo de preparo e pedido mínimo." />

      <div className="space-y-5">
        <FieldGroup label="Tempo Estimado de Preparo" icon={Clock}>
          <Input value={form.estimated_prep_time} onChange={(e: any) => setForm({ ...form, estimated_prep_time: e.target.value })} placeholder="25-40 min" className="rounded-[10px]" />
        </FieldGroup>
        <FieldGroup label="Pedido Mínimo (R$)" icon={DollarSign}>
          <Input type="number" value={form.min_order} onChange={(e: any) => setForm({ ...form, min_order: Number(e.target.value) })} className="rounded-[10px]" />
        </FieldGroup>
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={handleSave} disabled={saving} className="rounded-[10px] px-6">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {saving ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </div>
    </div>
  );
}

/* ─── Delivery Tab ─── */
function DeliveryTab({ form, setForm, handleSave, saving }: any) {
  return (
    <div className="space-y-6">
      <SectionHeader title="Canais de Atendimento" desc="Configure como seus clientes recebem os pedidos." />
      <div className="space-y-3">
        {[
          { key: "delivery_active", label: "Delivery", desc: "Aceitar pedidos para entrega", icon: Truck },
          { key: "pickup_active", label: "Retirada no Local", desc: "Aceitar pedidos para retirada", icon: MapPin },
        ].map((ch) => (
          <div key={ch.key} className="flex items-center justify-between p-4 rounded-[10px] bg-muted/40 border border-border/50">
            <div className="flex items-center gap-3">
              <ch.icon className="h-4 w-4 text-muted-foreground/60" />
              <div>
                <p className="text-sm font-medium">{ch.label}</p>
                <p className="text-xs text-muted-foreground">{ch.desc}</p>
              </div>
            </div>
            <Switch checked={(form as any)[ch.key]} onCheckedChange={(v: boolean) => setForm({ ...form, [ch.key]: v })} />
          </div>
        ))}
      </div>
      <div className="flex justify-end pt-4">
        <Button onClick={handleSave} disabled={saving} className="rounded-[10px] px-6">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {saving ? "Salvando..." : "Salvar"}
        </Button>
      </div>
    </div>
  );
}

/* ─── Notifications Tab ─── */
function NotificationsTab({ notifConfig, setNotifConfig }: any) {
  return (
    <div className="space-y-6">
      <SectionHeader title="Pedidos & Alertas" desc="Defina quais notificações deseja receber." />
      <div className="space-y-3">
        {[
          { key: "newOrder", label: "Novo Pedido", desc: "Alerta quando um novo pedido chegar", icon: Bell },
          { key: "orderReady", label: "Pedido Pronto", desc: "Alerta quando pedido estiver pronto", icon: Check },
          { key: "lowStock", label: "Estoque Baixo", desc: "Alerta quando um item estiver com estoque baixo", icon: Truck },
          { key: "newReview", label: "Nova Avaliação", desc: "Alerta quando receber uma avaliação", icon: Sparkles },
        ].map((n) => (
          <div key={n.key} className="flex items-center justify-between p-4 rounded-[10px] bg-muted/40 border border-border/50">
            <div className="flex items-center gap-3">
              <n.icon className="h-4 w-4 text-muted-foreground/60" />
              <div>
                <p className="text-sm font-medium">{n.label}</p>
                <p className="text-xs text-muted-foreground">{n.desc}</p>
              </div>
            </div>
            <Switch checked={notifConfig[n.key]} onCheckedChange={(v: boolean) => setNotifConfig({ ...notifConfig, [n.key]: v })} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Theme Tab ─── */
function ThemeTab(props: any) {
  const {
    menuLayout, setMenuLayout, menuColor, setMenuColor, menuFont, setMenuFont,
    menuBorderRadius, setMenuBorderRadius, menuButtonStyle, setMenuButtonStyle,
    menuBgImage, setMenuBgImage, menuCustomColor, setMenuCustomColor,
    uploadingBg, setUploadingBg, bgInputRef, store, toast,
    LAYOUT_OPTIONS, COLOR_OPTIONS, FONT_OPTIONS, BORDER_OPTIONS, BUTTON_STYLE_OPTIONS,
    THEME_PRESETS, applyPreset, handleSaveTheme, savingTheme,
  } = props;

  return (
    <div className="space-y-8">
      <SectionHeader title="Tema & Banner" desc="Personalize a aparência do seu cardápio público." />

      {/* Presets */}
      <div>
        <p className="text-sm font-medium mb-3 flex items-center gap-2"><Sparkles className="h-4 w-4 text-muted-foreground/60" />Temas Prontos</p>
        <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
          {THEME_PRESETS.map((preset: any) => {
            const isActive = menuLayout === preset.layout && menuColor === preset.color && menuFont === preset.font;
            return (
              <button key={preset.id} onClick={() => applyPreset(preset)} className={cn("flex flex-col items-center gap-1.5 rounded-[10px] border-2 p-3 transition-all text-center", isActive ? "border-primary bg-primary/5" : "border-border/50 hover:border-muted-foreground/30")}>
                <span className="text-xl">{preset.label.split(" ")[0]}</span>
                <p className={cn("text-xs font-medium", isActive && "text-primary")}>{preset.label.split(" ").slice(1).join(" ")}</p>
                <p className="text-[10px] text-muted-foreground">{preset.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Layout */}
      <div>
        <p className="text-sm font-medium mb-3 flex items-center gap-2"><LayoutGrid className="h-4 w-4 text-muted-foreground/60" />Layout do Cardápio</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {LAYOUT_OPTIONS.map((opt: any) => (
            <button key={opt.id} onClick={() => setMenuLayout(opt.id)} className={cn("flex flex-col items-center gap-2 rounded-[10px] border-2 p-4 transition-all", menuLayout === opt.id ? "border-primary bg-primary/5" : "border-border/50 hover:border-muted-foreground/30")}>
              <opt.icon className={cn("h-6 w-6", menuLayout === opt.id ? "text-primary" : "text-muted-foreground")} />
              <p className={cn("text-xs font-medium", menuLayout === opt.id && "text-primary")}>{opt.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Colors */}
      <div>
        <p className="text-sm font-medium mb-3 flex items-center gap-2"><Palette className="h-4 w-4 text-muted-foreground/60" />Cores</p>
        <div className="grid gap-2 grid-cols-3">
          {COLOR_OPTIONS.map((opt: any) => (
            <button key={opt.id} onClick={() => setMenuColor(opt.id)} className={cn("flex items-center gap-2 rounded-[10px] border-2 p-3 transition-all", menuColor === opt.id ? "border-primary bg-primary/5" : "border-border/50 hover:border-muted-foreground/30")}>
              <div className="flex gap-1">{opt.colors.map((c: string, i: number) => <div key={i} className="h-4 w-4 rounded-full" style={{ backgroundColor: c }} />)}</div>
              <p className={cn("text-xs font-medium", menuColor === opt.id && "text-primary")}>{opt.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Color */}
      <div>
        <p className="text-sm font-medium mb-3">Cor Personalizada</p>
        <div className="flex items-center gap-3">
          <input type="color" value={menuCustomColor} onChange={(e) => { setMenuCustomColor(e.target.value); setMenuColor("custom"); }} className="h-10 w-10 cursor-pointer rounded-[10px] border-2 border-border bg-transparent p-0.5" />
          <Input value={menuCustomColor} onChange={(e: any) => { setMenuCustomColor(e.target.value); setMenuColor("custom"); }} placeholder="#e53e3e" className="font-mono text-sm rounded-[10px] w-32" />
          {menuColor === "custom" && <span className="text-[11px] text-primary font-medium">✅ Ativa</span>}
        </div>
        <div className="flex gap-2 mt-3">
          {["#e53e3e", "#dd6b20", "#d69e2e", "#38a169", "#3182ce", "#805ad5", "#d53f8c", "#1a202c"].map(c => (
            <button key={c} onClick={() => { setMenuCustomColor(c); setMenuColor("custom"); }} className={cn("h-6 w-6 rounded-full border-2 transition-transform hover:scale-110", menuCustomColor === c && menuColor === "custom" ? "border-foreground scale-110" : "border-transparent")} style={{ backgroundColor: c }} />
          ))}
        </div>
      </div>

      {/* Font */}
      <div>
        <p className="text-sm font-medium mb-3">Fonte</p>
        <div className="grid gap-2 grid-cols-2">
          {FONT_OPTIONS.map((opt: any) => (
            <button key={opt.id} onClick={() => setMenuFont(opt.id)} className={cn("flex items-center gap-3 rounded-[10px] border-2 p-3 transition-all", menuFont === opt.id ? "border-primary bg-primary/5" : "border-border/50 hover:border-muted-foreground/30")}>
              <span className="text-lg font-bold" style={{ fontFamily: opt.family }}>{opt.sample}</span>
              <p className={cn("text-xs font-medium", menuFont === opt.id && "text-primary")}>{opt.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Border + Button style */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-sm font-medium mb-3">Bordas</p>
          <div className="space-y-2">
            {BORDER_OPTIONS.map((opt: any) => (
              <button key={opt.id} onClick={() => setMenuBorderRadius(opt.id)} className={cn("flex items-center gap-3 rounded-[10px] border-2 p-3 w-full transition-all", menuBorderRadius === opt.id ? "border-primary bg-primary/5" : "border-border/50 hover:border-muted-foreground/30")}>
                <div className={cn("h-8 w-8 border-2 border-muted-foreground/40", opt.preview)} />
                <p className={cn("text-xs font-medium", menuBorderRadius === opt.id && "text-primary")}>{opt.label}</p>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-medium mb-3">Estilo do Botão</p>
          <div className="space-y-2">
            {BUTTON_STYLE_OPTIONS.map((opt: any) => (
              <button key={opt.id} onClick={() => setMenuButtonStyle(opt.id)} className={cn("flex items-center gap-3 rounded-[10px] border-2 p-3 w-full transition-all", menuButtonStyle === opt.id ? "border-primary bg-primary/5" : "border-border/50 hover:border-muted-foreground/30")}>
                <p className={cn("text-xs font-medium", menuButtonStyle === opt.id && "text-primary")}>{opt.label}</p>
                <p className="text-[10px] text-muted-foreground">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Background image */}
      <div>
        <p className="text-sm font-medium mb-3">Imagem de Fundo</p>
        <div className="flex h-24 w-full items-center justify-center rounded-[10px] border-2 border-dashed border-muted-foreground/20 bg-muted/40 overflow-hidden">
          {menuBgImage ? <img src={menuBgImage} alt="Fundo" className="h-full w-full object-cover" /> : <span className="text-xs text-muted-foreground/40">Sem imagem de fundo</span>}
        </div>
        <div className="flex gap-2 mt-2">
          <input ref={bgInputRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file || !store) return;
            if (!file.type.startsWith("image/")) { toast({ title: "Erro", description: "Selecione imagem.", variant: "destructive" }); return; }
            if (file.size > 3 * 1024 * 1024) { toast({ title: "Erro", description: "Máximo 3MB.", variant: "destructive" }); return; }
            setUploadingBg(true);
            const ext = file.name.split(".").pop();
            const filePath = `backgrounds/${store.id}/bg.${ext}`;
            await supabase.storage.from("product-images").remove([filePath]);
            const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, file, { upsert: true });
            if (uploadError) { toast({ title: "Erro", description: uploadError.message, variant: "destructive" }); setUploadingBg(false); return; }
            const { data: publicData } = supabase.storage.from("product-images").getPublicUrl(filePath);
            setMenuBgImage(publicData.publicUrl);
            toast({ title: "Imagem de fundo enviada!" });
            setUploadingBg(false);
          }} />
          <Button variant="outline" size="sm" onClick={() => bgInputRef.current?.click()} disabled={uploadingBg} className="rounded-[10px] text-xs">
            <Upload className="mr-1.5 h-3.5 w-3.5" />{uploadingBg ? "Enviando..." : menuBgImage ? "Trocar" : "Enviar"}
          </Button>
          {menuBgImage && <Button variant="ghost" size="sm" onClick={() => setMenuBgImage(null)} className="text-destructive text-xs"><Trash2 className="mr-1 h-3.5 w-3.5" />Remover</Button>}
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={handleSaveTheme} disabled={savingTheme} className="rounded-[10px] px-6">
          {savingTheme && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {savingTheme ? "Salvando..." : "Salvar Tema"}
        </Button>
      </div>
    </div>
  );
}

/* ─── Permissions Tab ─── */
function PermissionsTab() {
  return (
    <div className="space-y-6">
      <SectionHeader title="LGPD & Permissões" desc="Gerencie políticas de privacidade e papéis de acesso." />
      <div className="space-y-3">
        {[
          { role: "Admin", emoji: "👑", desc: "Acesso total ao sistema" },
          { role: "Gerente", emoji: "📋", desc: "Pedidos, estoque, financeiro e relatórios" },
          { role: "Atendente", emoji: "🎧", desc: "PDV e gestão de pedidos" },
          { role: "Entregador", emoji: "🛵", desc: "Visualizar entregas atribuídas" },
        ].map((perm) => (
          <div key={perm.role} className="flex items-center gap-3 p-4 rounded-[10px] bg-muted/40 border border-border/50">
            <span className="text-xl">{perm.emoji}</span>
            <div>
              <p className="text-sm font-medium">{perm.role}</p>
              <p className="text-xs text-muted-foreground">{perm.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Gestão de usuários e LGPD estarão disponíveis em breve.</p>
    </div>
  );
}

/* ─── Stub Tab ─── */
function StubTab({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="space-y-4">
      <SectionHeader title={title} desc={desc} />
      <div className="flex items-center justify-center h-40 rounded-[10px] bg-muted/30 border border-dashed border-border/50">
        <p className="text-sm text-muted-foreground">Em breve</p>
      </div>
    </div>
  );
}

/* ─── Printer Tab ─── */
function PrinterTab({ store }: { store: CurrentStore | null }) {
  const printer = useThermalPrinter();
  const { toast } = useToast();
  const [copies, setCopies] = useState(store?.printer_copies || 1);
  const [paperWidth, setPaperWidth] = useState(String(store?.printer_paper_width || 48));
  const [footer, setFooter] = useState(store?.printer_footer || "Obrigado pela preferencia!");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (store) {
      setCopies(store.printer_copies || 1);
      setPaperWidth(String(store.printer_paper_width || 48));
      setFooter(store.printer_footer || "Obrigado pela preferencia!");
    }
  }, [store?.id]);

  const handleConnect = async () => { await printer.connect(); await printer.refreshPairedPorts(); };
  const handleDisconnect = async () => { await printer.disconnect(); toast({ title: "Impressora desconectada" }); };
  const handleTestPrint = async () => {
    const success = await printer.printTest();
    toast(success ? { title: "Página de teste enviada!" } : { title: "Erro ao imprimir teste", variant: "destructive" });
  };
  const handleSavePrinterConfig = async () => {
    if (!store) return;
    setSaving(true);
    const { error } = await supabase.from("stores").update({
      printer_baud_rate: printer.baudRate, auto_print: printer.autoPrint,
      printer_paper_width: Number(paperWidth), printer_copies: copies, printer_footer: footer,
    } as any).eq("id", store.id);
    setSaving(false);
    toast(error ? { title: "Erro ao salvar", variant: "destructive" } : { title: "Configurações salvas!" });
  };

  return (
    <div className="space-y-6">
      <SectionHeader title="Impressora Térmica" desc="Configure a impressora USB para impressão automática de pedidos." />

      {/* Status */}
      <div className="flex items-center justify-between p-4 rounded-[10px] bg-muted/40 border border-border/50">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-background">
            {printer.connected ? <Wifi className="h-4 w-4 text-primary" /> : <WifiOff className="h-4 w-4 text-muted-foreground" />}
          </div>
          <div>
            <p className="text-sm font-medium">Status</p>
            <p className="text-xs text-muted-foreground">
              {printer.connected ? `Conectada — ${printer.printerInfo?.name || "USB"}` : "Desconectada"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {printer.connected ? (
            <>
              <Button variant="outline" size="sm" onClick={handleTestPrint} className="rounded-[10px] text-xs"><Printer className="mr-1.5 h-3.5 w-3.5" />Testar</Button>
              <Button variant="destructive" size="sm" onClick={handleDisconnect} className="rounded-[10px] text-xs">Desconectar</Button>
            </>
          ) : (
            <Button onClick={handleConnect} disabled={printer.connecting} size="sm" className="rounded-[10px] text-xs">
              {printer.connecting ? <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />Conectando...</> : "Conectar USB"}
            </Button>
          )}
        </div>
      </div>

      {printer.error && <div className="rounded-[10px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{printer.error}</div>}

      {/* Auto print */}
      <div className={cn("flex items-center justify-between p-4 rounded-[10px] border", printer.autoPrint ? "border-primary/30 bg-primary/5" : "border-border/50 bg-muted/40")}>
        <div>
          <p className="text-sm font-medium">Impressão automática</p>
          <p className="text-xs text-muted-foreground">Imprimir quando novos pedidos chegarem</p>
        </div>
        <Switch checked={printer.autoPrint} onCheckedChange={printer.toggleAutoPrint} disabled={!printer.connected} />
      </div>

      <div className="space-y-5">
        <FieldGroup label="Largura do papel (colunas)">
          <Select value={paperWidth} onValueChange={setPaperWidth}>
            <SelectTrigger className="rounded-[10px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="32">32 colunas (58mm)</SelectItem>
              <SelectItem value="42">42 colunas (58mm largo)</SelectItem>
              <SelectItem value="48">48 colunas (80mm)</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>

        <FieldGroup label="Baud Rate">
          <Select value={String(printer.baudRate)} onValueChange={(val) => printer.changeBaudRate(Number(val))}>
            <SelectTrigger className="rounded-[10px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {BAUD_RATES.map((rate: number) => <SelectItem key={rate} value={String(rate)}>{rate.toLocaleString()}</SelectItem>)}
            </SelectContent>
          </Select>
        </FieldGroup>

        <FieldGroup label="Número de cópias" hint="Quantas cópias por pedido (1-5)">
          <Input type="number" min={1} max={5} value={copies} onChange={(e) => setCopies(Math.min(5, Math.max(1, Number(e.target.value))))} className="w-24 rounded-[10px]" />
        </FieldGroup>

        <FieldGroup label="Rodapé do recibo" hint="Mensagem personalizada no final do recibo">
          <Input value={footer} onChange={(e) => setFooter(e.target.value)} placeholder="Obrigado pela preferencia!" maxLength={60} className="rounded-[10px]" />
        </FieldGroup>
      </div>

      {/* How to connect */}
      <div className="rounded-[10px] bg-muted/30 border border-border/50 p-4">
        <p className="text-sm font-medium mb-2">Como conectar:</p>
        <ol className="space-y-1 text-xs text-muted-foreground list-decimal list-inside">
          <li>Conecte a impressora via cabo USB</li>
          <li>Clique em "Conectar USB"</li>
          <li>Selecione a impressora na janela</li>
          <li>Faça um teste de impressão</li>
          <li>Ative a impressão automática</li>
        </ol>
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={handleSavePrinterConfig} disabled={saving} className="rounded-[10px] px-6">
          {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando...</> : "Salvar Configurações"}
        </Button>
      </div>
    </div>
  );
}
