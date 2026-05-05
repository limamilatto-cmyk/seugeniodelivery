import { useState, useRef, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
 import { Store, Clock, MapPin, Phone, DollarSign, Bell, Shield, Link2, Copy, Check, ExternalLink, Upload, ImageIcon, Trash2, Loader2, Image as ImageLucide, Palette, LayoutGrid, LayoutList, Rows3, Type, Square, CircleDot, Sparkles, Printer, RefreshCw, Unplug, Settings, Monitor, CheckCircle2, Pencil, Plus, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
 import { supabase } from "@/integrations/supabase/client";
 import { useThermalPrinter } from "@/hooks/useThermalPrinter";
import type { CurrentStore } from "@/hooks/useCurrentStore";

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
  const printer = useThermalPrinter();
  const [notifConfig, setNotifConfig] = useState({
    newOrder: true,
    orderReady: true,
    lowStock: true,
    newReview: false,
  });

  // Sync form when store changes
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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !store) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Erro", description: "Selecione um arquivo de imagem.", variant: "destructive" });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Erro", description: "A imagem deve ter no máximo 2MB.", variant: "destructive" });
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop();
    const filePath = `logos/${store.id}/logo.${ext}`;

    await supabase.storage.from("product-images").remove([filePath]);

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast({ title: "Erro ao enviar", description: uploadError.message, variant: "destructive" });
      setUploading(false);
      return;
    }

    const { data: publicData } = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath);

    const url = publicData.publicUrl;

    const { error: updateError } = await supabase
      .from("stores")
      .update({ logo_url: url })
      .eq("id", store.id);

    if (updateError) {
      toast({ title: "Erro ao salvar", description: updateError.message, variant: "destructive" });
    } else {
      setLogoUrl(url);
      toast({ title: "Logo atualizada com sucesso!" });
    }
    setUploading(false);
  };

  const handleRemoveLogo = async () => {
    if (!store) return;
    setUploading(true);

    const { error } = await supabase
      .from("stores")
      .update({ logo_url: null })
      .eq("id", store.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setLogoUrl(null);
      toast({ title: "Logo removida!" });
    }
    setUploading(false);
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !store) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Erro", description: "Selecione um arquivo de imagem.", variant: "destructive" });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Erro", description: "A imagem deve ter no máximo 5MB.", variant: "destructive" });
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop();
    const filePath = `banners/${store.id}/banner.${ext}`;

    await supabase.storage.from("product-images").remove([filePath]);

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast({ title: "Erro ao enviar", description: uploadError.message, variant: "destructive" });
      setUploading(false);
      return;
    }

    const { data: publicData } = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath);

    const url = publicData.publicUrl;

    const { error: updateError } = await supabase
      .from("stores")
      .update({ banner_url: url } as any)
      .eq("id", store.id);

    if (updateError) {
      toast({ title: "Erro ao salvar", description: updateError.message, variant: "destructive" });
    } else {
      setBannerUrl(url);
      toast({ title: "Foto de capa atualizada!" });
    }
    setUploading(false);
  };

  const handleRemoveBanner = async () => {
    if (!store) return;
    setUploading(true);

    const { error } = await supabase
      .from("stores")
      .update({ banner_url: null } as any)
      .eq("id", store.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setBannerUrl(null);
      toast({ title: "Foto de capa removida!" });
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!store) return;
    setSaving(true);

    // Validate slug
    const slugValue = form.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (!slugValue || slugValue.length < 3) {
      toast({ title: "Erro", description: "O slug deve ter pelo menos 3 caracteres (apenas letras, números e hífens).", variant: "destructive" });
      setSaving(false);
      return;
    }

    // Check if slug is already taken by another store
    if (slugValue !== store.slug) {
      const { data: existing } = await supabase
        .from("stores")
        .select("id")
        .eq("slug", slugValue)
        .neq("id", store.id)
        .maybeSingle();

      if (existing) {
        toast({ title: "Erro", description: "Esse slug já está em uso por outra loja. Escolha outro.", variant: "destructive" });
        setSaving(false);
        return;
      }
    }

    const { error } = await supabase
      .from("stores")
      .update({
        name: form.name,
        slug: slugValue,
        phone: form.phone || null,
        address: form.address || null,
        opening_hours: form.opening_hours || null,
        estimated_prep_time: form.estimated_prep_time || null,
        min_order: form.min_order,
        delivery_active: form.delivery_active,
        pickup_active: form.pickup_active,
        description: form.description || null,
      })
      .eq("id", store.id);

    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Configurações salvas com sucesso!", description: "As alterações já estão visíveis no cardápio." });
    }
    setSaving(false);
  };

  const handleSaveTheme = async () => {
    if (!store) return;
    setSavingTheme(true);
    const { error } = await supabase
      .from("stores")
      .update({ menu_layout: menuLayout, menu_color: menuColor, menu_font: menuFont, menu_border_radius: menuBorderRadius, menu_button_style: menuButtonStyle, menu_bg_image: menuBgImage, menu_custom_color: menuCustomColor === "#e53e3e" ? null : menuCustomColor } as any)
      .eq("id", store.id);
    if (error) {
      toast({ title: "Erro ao salvar tema", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Tema salvo com sucesso!", description: "O cardápio público já está com o novo visual." });
    }
    setSavingTheme(false);
  };

  const storeUrl = store ? `${window.location.origin}/${store.slug}` : "";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(storeUrl);
    setCopied(true);
    toast({ title: "Link copiado!" });
    setTimeout(() => setCopied(false), 2000);
  };

  const LAYOUT_OPTIONS = [
    { id: "grid", label: "Grade", icon: LayoutGrid, desc: "Produtos em grade 2 colunas" },
    { id: "list", label: "Lista", icon: LayoutList, desc: "Produtos em lista expandida" },
    { id: "compact", label: "Compacto", icon: Rows3, desc: "Lista compacta, mais itens visíveis" },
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
    { id: "classico", label: "🍕 Clássico", desc: "Estilo tradicional", layout: "grid", color: "default", font: "default", border: "medium", button: "filled" },
    { id: "moderno", label: "🍔 Moderno", desc: "Clean e minimalista", layout: "list", color: "cool", font: "modern", border: "large", button: "soft" },
    { id: "elegante", label: "🍷 Elegante", desc: "Sofisticado e escuro", layout: "grid", color: "dark", font: "elegant", border: "small", button: "outline" },
    { id: "natural", label: "🥗 Natural", desc: "Orgânico e verde", layout: "list", color: "nature", font: "rounded", border: "large", button: "filled" },
    { id: "rapido", label: "🚀 Fast Food", desc: "Vibrante e compacto", layout: "compact", color: "warm", font: "modern", border: "medium", button: "filled" },
    { id: "roxo", label: "💜 Premium", desc: "Exclusivo e chique", layout: "grid", color: "purple", font: "elegant", border: "small", button: "outline" },
  ];

  const applyPreset = (preset: typeof THEME_PRESETS[0]) => {
    setMenuLayout(preset.layout);
    setMenuColor(preset.color);
    setMenuFont(preset.font);
    setMenuBorderRadius(preset.border);
    setMenuButtonStyle(preset.button);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">⚙️ Configurações</h1>
        <p className="text-muted-foreground">Dados da loja, tema e permissões</p>
      </div>

      <Tabs defaultValue="geral">
        <TabsList>
          <TabsTrigger value="geral" className="gap-1.5"><Store className="h-4 w-4" />Geral</TabsTrigger>
          <TabsTrigger value="tema" className="gap-1.5"><Palette className="h-4 w-4" />Tema</TabsTrigger>
          <TabsTrigger value="impressora" className="gap-1.5"><Printer className="h-4 w-4" />Impressora</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-6 mt-4">

      {/* Store Public Link */}
      {store && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-3 mb-3">
              <Link2 className="h-5 w-5 text-primary" />
              <div>
                <h3 className="font-display font-bold text-sm">Link do Cardápio</h3>
                <p className="text-xs text-muted-foreground">Compartilhe com seus clientes</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={storeUrl}
                readOnly
                className="bg-background font-mono text-sm"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <Button variant="outline" size="icon" onClick={handleCopyLink} className="shrink-0">
                {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="icon" asChild className="shrink-0">
                <a href={storeUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Store Logo */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2"><ImageIcon className="h-5 w-5" />Logo da Loja</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            A logo aparece no cardápio público da sua loja. Recomendado: imagem quadrada, até 2MB.
          </p>
          <div className="flex items-center gap-6">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-muted-foreground/30 bg-muted/50 overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo da loja" className="h-full w-full object-cover rounded-xl" />
              ) : (
                <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="mr-2 h-4 w-4" />
                {uploading ? "Enviando..." : logoUrl ? "Trocar Logo" : "Enviar Logo"}
              </Button>
              {logoUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveLogo}
                  disabled={uploading}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Remover
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Store Banner */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2"><ImageLucide className="h-5 w-5" />Foto de Capa</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            A foto de capa aparece no topo do cardápio. Recomendado: imagem retangular (1200x400), até 5MB.
          </p>
          <div className="flex flex-col gap-4">
            <div className="flex h-32 w-full items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/50 overflow-hidden">
              {bannerUrl ? (
                <img src={bannerUrl} alt="Foto de capa" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-1 text-muted-foreground/50">
                  <ImageLucide className="h-8 w-8" />
                  <span className="text-xs">Nenhuma foto de capa</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleBannerUpload}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => bannerInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="mr-2 h-4 w-4" />
                {uploading ? "Enviando..." : bannerUrl ? "Trocar Capa" : "Enviar Capa"}
              </Button>
              {bannerUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveBanner}
                  disabled={uploading}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Remover
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Store Data */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2"><Store className="h-5 w-5" />Dados da Loja</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Store className="h-3 w-3" />Nome da Loja</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Link2 className="h-3 w-3" />Slug (URL)</Label>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground whitespace-nowrap">{window.location.origin}/</span>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                  placeholder="minha-loja"
                  className="font-mono text-sm"
                />
              </div>
              <p className="text-xs text-muted-foreground">Apenas letras minúsculas, números e hífens. Mínimo 3 caracteres.</p>
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Phone className="h-3 w-3" />Telefone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(11) 99999-0000" />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Store className="h-3 w-3" />Descrição / Subtítulo</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ex: A melhor hamburgueria da cidade" />
              <p className="text-xs text-muted-foreground">Aparece abaixo do nome da loja no cardápio</p>
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><MapPin className="h-3 w-3" />Endereço</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Rua, número - Bairro" />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Clock className="h-3 w-3" />Horário de Funcionamento</Label>
              <div className="space-y-1.5">
                {(() => {
                  const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
                  let schedule: Record<string, { open: string; close: string; closed: boolean }> = {};
                  try {
                    schedule = JSON.parse(form.opening_hours);
                  } catch {
                    // Initialize from simple string or empty
                    const defaultTime = form.opening_hours || "08:00 - 22:00";
                    const parts = defaultTime.split(" - ");
                    DAYS.forEach((d) => {
                      schedule[d] = { open: parts[0] || "08:00", close: parts[1] || "22:00", closed: false };
                    });
                  }
                  // Ensure all days exist
                  DAYS.forEach((d) => {
                    if (!schedule[d]) schedule[d] = { open: "08:00", close: "22:00", closed: false };
                  });

                  const updateDay = (day: string, field: string, value: string | boolean) => {
                    const updated = { ...schedule, [day]: { ...schedule[day], [field]: value } };
                    setForm({ ...form, opening_hours: JSON.stringify(updated) });
                  };

                  return DAYS.map((day) => (
                    <div key={day} className="flex items-center gap-2">
                      <span className="w-16 text-xs font-medium text-muted-foreground shrink-0">{day.slice(0, 3)}</span>
                      <Switch
                        checked={!schedule[day].closed}
                        onCheckedChange={(v) => updateDay(day, "closed", !v)}
                        className="scale-75"
                      />
                      {schedule[day].closed ? (
                        <span className="text-xs text-destructive">Fechado</span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Input
                            type="time"
                            className="h-7 w-24 text-xs"
                            value={schedule[day].open}
                            onChange={(e) => updateDay(day, "open", e.target.value)}
                          />
                          <span className="text-xs text-muted-foreground">às</span>
                          <Input
                            type="time"
                            className="h-7 w-24 text-xs"
                            value={schedule[day].close}
                            onChange={(e) => updateDay(day, "close", e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  ));
                })()}
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Clock className="h-3 w-3" />Tempo Estimado de Preparo</Label>
              <Input value={form.estimated_prep_time} onChange={(e) => setForm({ ...form, estimated_prep_time: e.target.value })} placeholder="25-40 min" />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><DollarSign className="h-3 w-3" />Pedido Mínimo (R$)</Label>
              <Input type="number" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: Number(e.target.value) })} />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Delivery Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2"><MapPin className="h-5 w-5" />Canais de Atendimento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium">Delivery</p>
                  <p className="text-sm text-muted-foreground">Aceitar pedidos para entrega</p>
                </div>
                <Switch checked={form.delivery_active} onCheckedChange={(v) => setForm({ ...form, delivery_active: v })} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium">Retirada no Local</p>
                  <p className="text-sm text-muted-foreground">Aceitar pedidos para retirada</p>
                </div>
                <Switch checked={form.pickup_active} onCheckedChange={(v) => setForm({ ...form, pickup_active: v })} />
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2"><Bell className="h-5 w-5" />Notificações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { key: "newOrder" as const, label: "Novo Pedido", desc: "Alerta quando um novo pedido chegar" },
                { key: "orderReady" as const, label: "Pedido Pronto", desc: "Alerta quando pedido estiver pronto" },
                { key: "lowStock" as const, label: "Estoque Baixo", desc: "Alerta quando um item estiver com estoque baixo" },
                { key: "newReview" as const, label: "Nova Avaliação", desc: "Alerta quando receber uma avaliação" },
              ].map((notif) => (
                <div key={notif.key} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{notif.label}</p>
                    <p className="text-xs text-muted-foreground">{notif.desc}</p>
                  </div>
                  <Switch checked={notifConfig[notif.key]} onCheckedChange={(v) => setNotifConfig({ ...notifConfig, [notif.key]: v })} />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Permissions */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2"><Shield className="h-5 w-5" />Permissões</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { role: "Admin", emoji: "👑", desc: "Acesso total ao sistema" },
                  { role: "Gerente", emoji: "📋", desc: "Pedidos, estoque, financeiro e relatórios" },
                  { role: "Atendente", emoji: "🎧", desc: "PDV e gestão de pedidos" },
                  { role: "Entregador", emoji: "🛵", desc: "Visualizar entregas atribuídas" },
                ].map((perm) => (
                  <div key={perm.role} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <span className="text-2xl">{perm.emoji}</span>
                    <div>
                      <p className="font-medium text-sm">{perm.role}</p>
                      <p className="text-xs text-muted-foreground">{perm.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-3">Gestão de usuários estará disponível com a integração do backend</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex justify-end">
        <Button size="lg" onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {saving ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </div>
        </TabsContent>

        <TabsContent value="tema" className="space-y-6 mt-4">
          {/* Theme Presets */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <Sparkles className="h-5 w-5" /> Temas Prontos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Escolha um tema pronto ou personalize abaixo.
              </p>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                {THEME_PRESETS.map((preset) => {
                  const isActive = menuLayout === preset.layout && menuColor === preset.color && menuFont === preset.font && menuBorderRadius === preset.border && menuButtonStyle === preset.button;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => applyPreset(preset)}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${
                        isActive
                           ? "border-primary bg-primary/5 shadow-sm"
                           : "border-border hover:border-muted-foreground/30"
                       }`}
                    >
                      <span className="text-2xl">{preset.label.split(" ")[0]}</span>
                      <div className="text-center">
                        <p className={`font-medium text-sm ${isActive ? "text-primary" : ""}`}>{preset.label.split(" ").slice(1).join(" ")}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{preset.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Layout */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <LayoutGrid className="h-5 w-5" /> Layout do Cardápio
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setMenuLayout(opt.id)}
                    className={`flex flex-col items-center gap-3 rounded-xl border-2 p-5 transition-all ${
                      menuLayout === opt.id
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border hover:border-muted-foreground/30"
                    }`}
                  >
                    <opt.icon className={`h-7 w-7 ${menuLayout === opt.id ? "text-primary" : "text-muted-foreground"}`} />
                    <div className="text-center">
                      <p className={`font-medium text-sm ${menuLayout === opt.id ? "text-primary" : ""}`}>{opt.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 sm:grid-cols-2">
            {/* Colors */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 text-base">
                  <Palette className="h-5 w-5" /> Cores
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setMenuColor(opt.id)}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-all ${
                        menuColor === opt.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <div className="flex gap-1">
                        <div className="h-5 w-5 rounded-full" style={{ backgroundColor: opt.colors[0] }} />
                        <div className="h-5 w-5 rounded-full" style={{ backgroundColor: opt.colors[1] }} />
                      </div>
                      <p className={`text-xs font-medium ${menuColor === opt.id ? "text-primary" : "text-muted-foreground"}`}>{opt.label}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Fonts */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 text-base">
                  <Type className="h-5 w-5" /> Fonte
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {FONT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setMenuFont(opt.id)}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-all ${
                        menuFont === opt.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <span className="text-2xl font-bold" style={{ fontFamily: opt.family }}>{opt.sample}</span>
                      <p className={`text-xs font-medium ${menuFont === opt.id ? "text-primary" : "text-muted-foreground"}`}>{opt.label}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Border Radius */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 text-base">
                  <Square className="h-5 w-5" /> Bordas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {BORDER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setMenuBorderRadius(opt.id)}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-all ${
                        menuBorderRadius === opt.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <div className={`h-10 w-14 border-2 border-muted-foreground/40 bg-muted/50 ${opt.preview}`} />
                      <p className={`text-xs font-medium ${menuBorderRadius === opt.id ? "text-primary" : "text-muted-foreground"}`}>{opt.label}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Button Style */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 text-base">
                  <CircleDot className="h-5 w-5" /> Estilo dos Botões
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  {BUTTON_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setMenuButtonStyle(opt.id)}
                      className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-all ${
                        menuButtonStyle === opt.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                        opt.id === "filled" ? "bg-primary text-primary-foreground" :
                        opt.id === "outline" ? "border-2 border-primary text-primary bg-transparent" :
                        "bg-primary/15 text-primary"
                      }`}>+</div>
                      <div>
                        <p className={`text-sm font-medium ${menuButtonStyle === opt.id ? "text-primary" : ""}`}>{opt.label}</p>
                        <p className="text-xs text-muted-foreground">{opt.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Custom Color + Background Image */}
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Custom Color Picker */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 text-base">
                  <Palette className="h-5 w-5" /> Cor Personalizada
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Escolha uma cor exata para preços e botões. Sobrescreve o preset de cores.
                </p>
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <input
                      type="color"
                      value={menuCustomColor}
                      onChange={(e) => {
                        setMenuCustomColor(e.target.value);
                        setMenuColor("custom");
                      }}
                      className="h-12 w-12 cursor-pointer rounded-xl border-2 border-border bg-transparent p-0.5"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <Input
                      value={menuCustomColor}
                      onChange={(e) => {
                        setMenuCustomColor(e.target.value);
                        setMenuColor("custom");
                      }}
                      placeholder="#e53e3e"
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      {menuColor === "custom" ? "✅ Cor personalizada ativa" : "Selecione uma cor para ativar"}
                    </p>
                  </div>
                  {menuColor === "custom" && (
                    <Button variant="ghost" size="sm" onClick={() => setMenuColor("default")} className="text-xs text-muted-foreground">
                      Resetar
                    </Button>
                  )}
                </div>
                {/* Color swatches */}
                <div className="flex gap-2 mt-4">
                  {["#e53e3e", "#dd6b20", "#d69e2e", "#38a169", "#3182ce", "#805ad5", "#d53f8c", "#1a202c"].map(c => (
                    <button
                      key={c}
                      onClick={() => { setMenuCustomColor(c); setMenuColor("custom"); }}
                      className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ${menuCustomColor === c && menuColor === "custom" ? "border-foreground scale-110" : "border-transparent"}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Background Image */}
            <Card>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 text-base">
                  <ImageLucide className="h-5 w-5" /> Imagem de Fundo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Adicione uma imagem de fundo ao cardápio. Recomendado: imagem sutil, até 3MB.
                </p>
                <div className="flex flex-col gap-3">
                  <div className="flex h-28 w-full items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/50 overflow-hidden">
                    {menuBgImage ? (
                      <img src={menuBgImage} alt="Fundo do cardápio" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-muted-foreground/50">
                        <ImageLucide className="h-6 w-6" />
                        <span className="text-xs">Sem imagem de fundo</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={bgInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !store) return;
                        if (!file.type.startsWith("image/")) {
                          toast({ title: "Erro", description: "Selecione um arquivo de imagem.", variant: "destructive" });
                          return;
                        }
                        if (file.size > 3 * 1024 * 1024) {
                          toast({ title: "Erro", description: "A imagem deve ter no máximo 3MB.", variant: "destructive" });
                          return;
                        }
                        setUploadingBg(true);
                        const ext = file.name.split(".").pop();
                        const filePath = `backgrounds/${store.id}/bg.${ext}`;
                        await supabase.storage.from("product-images").remove([filePath]);
                        const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, file, { upsert: true });
                        if (uploadError) {
                          toast({ title: "Erro ao enviar", description: uploadError.message, variant: "destructive" });
                          setUploadingBg(false);
                          return;
                        }
                        const { data: publicData } = supabase.storage.from("product-images").getPublicUrl(filePath);
                        setMenuBgImage(publicData.publicUrl);
                        toast({ title: "Imagem de fundo enviada!" });
                        setUploadingBg(false);
                      }}
                    />
                    <Button variant="outline" size="sm" onClick={() => bgInputRef.current?.click()} disabled={uploadingBg}>
                      <Upload className="mr-2 h-4 w-4" />
                      {uploadingBg ? "Enviando..." : menuBgImage ? "Trocar" : "Enviar"}
                    </Button>
                    {menuBgImage && (
                      <Button variant="ghost" size="sm" onClick={() => setMenuBgImage(null)} className="text-destructive hover:text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Remover
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-sm">Pré-visualização</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`p-4 relative overflow-hidden rounded-xl ${menuLayout === "list" ? "space-y-2" : menuLayout === "compact" ? "space-y-1" : "grid grid-cols-2 gap-2"}`}
                style={menuBgImage ? { backgroundImage: `url(${menuBgImage})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
              >
                {menuBgImage && <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />}
                {[
                  { name: "X-Burger Clássico", price: "R$ 25,90", emoji: "🍔" },
                  { name: "Pizza Margherita", price: "R$ 45,00", emoji: "🍕" },
                  { name: "Batata Frita", price: "R$ 18,00", emoji: "🍟" },
                  { name: "Coca-Cola 350ml", price: "R$ 6,00", emoji: "🥤" },
                ].map((item) => {
                  const borderClass = BORDER_OPTIONS.find(b => b.id === menuBorderRadius)?.preview || "rounded-xl";
                  const fontFamily = FONT_OPTIONS.find(f => f.id === menuFont)?.family || "Inter";
                  const resolvedColor = menuColor === "custom" ? menuCustomColor : COLOR_OPTIONS.find(c => c.id === menuColor)?.colors[0];
                  const btnStyle = menuButtonStyle;

                  return (
                    <div
                      key={item.name}
                      className={`relative border bg-card transition-all ${borderClass} ${
                        menuLayout === "compact"
                          ? "flex items-center gap-2 px-3 py-2"
                          : menuLayout === "list"
                          ? "flex items-center gap-3 p-3"
                          : "p-3"
                      }`}
                      style={{ fontFamily }}
                    >
                      <span className={menuLayout === "compact" ? "text-lg" : "text-2xl"}>{item.emoji}</span>
                      <div className={menuLayout === "grid" ? "mt-2 flex-1" : "flex-1"}>
                        <p className={`font-medium ${menuLayout === "compact" ? "text-xs" : "text-sm"}`}>{item.name}</p>
                        <p className={`font-bold ${menuLayout === "compact" ? "text-xs" : "text-sm"}`} style={{ color: resolvedColor }}>
                          {item.price}
                        </p>
                      </div>
                      <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        btnStyle === "filled" ? "text-white" :
                        btnStyle === "outline" ? "border-2 bg-transparent" :
                        ""
                      }`} style={{
                        backgroundColor: btnStyle === "filled" ? resolvedColor : btnStyle === "soft" ? `${resolvedColor}22` : "transparent",
                        borderColor: btnStyle === "outline" ? resolvedColor : undefined,
                        color: btnStyle !== "filled" ? resolvedColor : "white",
                      }}>+</div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button size="lg" onClick={handleSaveTheme} disabled={savingTheme}>
              {savingTheme && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {savingTheme ? "Salvando..." : "Salvar Tema"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="impressora" className="space-y-6 mt-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Printer className="h-6 w-6 text-primary" /> Impressão
            </h2>
            <p className="text-sm text-muted-foreground">
              Gerencie impressoras, comportamentos e preferências de impressão
            </p>
          </div>

          {/* Configurações Gerais */}
          <Card>
            <CardHeader className="border-b bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle className="text-base font-display">Configurações Gerais</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">Infraestrutura de impressão do sistema</p>
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent className="p-0 divide-y">
              <div className="flex items-center justify-between p-4">
                <div className="flex gap-3">
                  <Monitor className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">Utiliza múltiplos computadores</p>
                    <p className="text-xs text-muted-foreground">Permite que mais de um computador envie impressões para uma única impressora vinculada.</p>
                  </div>
                </div>
                <Switch
                  checked={(store as any)?.printer_multi_computer || false}
                  onCheckedChange={async (v) => {
                    await supabase.from("stores").update({ printer_multi_computer: v } as any).eq("id", store.id);
                    toast({ title: "Configuração salva" });
                  }}
                />
              </div>
              <div className="flex items-center justify-between p-4">
                <div className="flex gap-3">
                  <CheckCircle2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">Aprovar pedidos automaticamente</p>
                    <p className="text-xs text-muted-foreground">Aprova automaticamente os pedidos assim que chegam no sistema</p>
                  </div>
                </div>
                <Switch
                  checked={(store as any)?.auto_approve_orders ?? true}
                  onCheckedChange={async (v) => {
                    await supabase.from("stores").update({ auto_approve_orders: v } as any).eq("id", store.id);
                    toast({ title: "Configuração salva" });
                  }}
                />
              </div>
              <div className="flex items-center justify-between p-4">
                <div className="flex gap-3">
                  <Printer className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">Imprimir pedidos automaticamente</p>
                    <p className="text-xs text-muted-foreground">Imprime automaticamente os pedidos assim que chegam no sistema (Exceto pagamentos online, que são impressos somente após o pagamento)</p>
                  </div>
                </div>
                <Switch
                  checked={printer.autoPrint}
                  onCheckedChange={printer.toggleAutoPrint}
                />
              </div>
              <div className="flex items-center justify-between p-4 pl-12">
                <div>
                  <p className="font-semibold text-sm">Quando imprimir os pedidos</p>
                  <p className="text-xs text-muted-foreground">Defina em qual momento o pedido deve ser impresso.</p>
                </div>
                <Select
                  value={(store as any)?.printer_trigger || "approval"}
                  onValueChange={async (v) => {
                    await supabase.from("stores").update({ printer_trigger: v } as any).eq("id", store.id);
                    toast({ title: "Configuração salva" });
                  }}
                >
                  <SelectTrigger className="w-[220px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="approval">Na aprovação do pedido</SelectItem>
                    <SelectItem value="received">Ao receber o pedido</SelectItem>
                    <SelectItem value="payment">Após o pagamento</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Suas Impressoras */}
          <Card>
            <CardHeader className="border-b bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Printer className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle className="text-base font-display">Suas Impressoras</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">Gerencie as impressoras vinculadas ao sistema</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={printer.connect}
                  disabled={printer.connecting}
                  className="bg-primary hover:bg-primary/90"
                >
                  {printer.connecting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  Adicionar Impressora
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {printer.error && (
                <p className="text-xs text-destructive p-4 bg-destructive/5 border-b">{printer.error}</p>
              )}
              {printer.connected ? (
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                      <Printer className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-bold text-sm">{printer.printerInfo?.name || "Impressora USB"}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          📄 {(store as any)?.printer_paper_width || 58}mm
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          ✕ Completo
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          📦 Retirada
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          🛵 Entrega
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          🍽️ Mesa
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => printer.printTest()} title="Imprimir teste">
                      <Printer className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" title="Editar">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={printer.disconnect} className="text-destructive hover:text-destructive" title="Desconectar">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  <Printer className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  Nenhuma impressora vinculada. Clique em "Adicionar Impressora" para conectar.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Preferências de impressão (existente) */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-base">Preferências de Impressão</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Largura do Papel (mm)</Label>
                  <Select
                    value={String((store as any)?.printer_paper_width || 58)}
                    onValueChange={async (v) => {
                      await supabase.from("stores").update({ printer_paper_width: parseInt(v) } as any).eq("id", store.id);
                      toast({ title: "Configuração salva" });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="58">58mm</SelectItem>
                      <SelectItem value="80">80mm</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Cópias por pedido</Label>
                  <Input
                    type="number"
                    defaultValue={(store as any)?.printer_copies || 1}
                    onBlur={async (e) => {
                      await supabase.from("stores").update({ printer_copies: parseInt(e.target.value) } as any).eq("id", store.id);
                      toast({ title: "Configuração salva" });
                    }}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Rodapé (ex: Agradecimento)</Label>
                <Input
                  defaultValue={(store as any)?.printer_footer || "Obrigado pela preferência!"}
                  onBlur={async (e) => {
                    await supabase.from("stores").update({ printer_footer: e.target.value } as any).eq("id", store.id);
                    toast({ title: "Configuração salva" });
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
