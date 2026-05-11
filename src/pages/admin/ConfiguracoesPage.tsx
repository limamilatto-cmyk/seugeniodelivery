import { useState, useRef, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
 import { Store, Clock, MapPin, Phone, DollarSign, Bell, Shield, Link2, Copy, Check, ExternalLink, Upload, ImageIcon, Trash2, Loader2, Image as ImageLucide, Palette, LayoutGrid, LayoutList, Rows3, Type, Square, CircleDot, Sparkles, Printer, RefreshCw, Unplug, Settings, Monitor, CheckCircle2, Pencil, Plus, ChevronDown, HelpCircle, Truck, Moon, Sun } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
 import { useTheme } from "next-themes";
import { useToast } from "@/hooks/use-toast";
 import { supabase } from "@/integrations/supabase/client";
 import { useThermalPrinter } from "@/hooks/useThermalPrinter";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import { Facebook, Instagram } from "lucide-react";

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
   const { theme, setTheme } = useTheme();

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
  const [savingPush, setSavingPush] = useState(false);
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

  // Extra visual-only fields for "Informações do Estabelecimento" tab
  const [whatsapp, setWhatsapp] = useState("");
  const [noWhatsapp, setNoWhatsapp] = useState(false);
  const [cep, setCep] = useState("");
  const [city, setCity] = useState("");
  const [uf, setUf] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [facebook, setFacebook] = useState("");
   const [instagram, setInstagram] = useState("");
   const [deliveryFees, setDeliveryFees] = useState<{ id: string; neighborhood: string; fee: number }[]>([]);
   const [newFeeNeighborhood, setNewFeeNeighborhood] = useState("");
   const [newFeeValue, setNewFeeValue] = useState("");
   const [slugAvailable, setSlugAvailable] = useState<boolean | null>(true);
  const [fcmKey, setFcmKey] = useState((store as any)?.fcm_server_key || "");
  const [fcmConfig, setFcmConfig] = useState((store as any)?.fcm_config || "");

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
      setFcmKey((store as any).fcm_server_key || "");
      setFcmConfig((store as any).fcm_config || "");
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

  const handleSavePushConfig = async () => {
    if (!store) return;

    // Validation for FCM Key (Legacy keys usually start with AAA and are long)
    if (fcmKey && fcmKey.length < 10) {
      toast({ 
        title: "Chave inválida", 
        description: "A FCM Server Key parece estar incompleta.", 
        variant: "destructive" 
      });
      return;
    }

    // Validation for FCM Config (Must be valid JSON if provided)
    if (fcmConfig) {
      try {
        // Check if it's a JSON string
        if (fcmConfig.trim().startsWith('{')) {
          const parsed = JSON.parse(fcmConfig);
          if (!parsed.project_id && !parsed.type) {
            throw new Error("JSON do Firebase incompleto");
          }
        }
      } catch (e) {
        toast({ 
          title: "JSON Inválido", 
          description: "O formato do Firebase Config não é um JSON válido ou está incompleto.", 
          variant: "destructive" 
        });
        return;
      }
    }

    setSavingPush(true);
    const { error } = await supabase
      .from("stores")
      .update({ 
        fcm_server_key: fcmKey,
        fcm_config: fcmConfig
      } as any)
      .eq("id", store.id);

    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Configurações de Push salvas!", description: "Sua chave FCM foi atualizada com segurança." });
    }
    setSavingPush(false);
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
      <div className="flex items-center justify-between bg-white dark:bg-white/5 p-6 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20 shadow-inner">
            <Settings className="h-6 w-6 text-primary animate-pulse-slow" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Configurações</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Gerencie todos os parâmetros do seu estabelecimento</p>
          </div>
        </div>
        <Button variant="outline" size="icon" className="rounded-full h-10 w-10 border-primary text-primary">
          <span className="text-xl">?</span>
        </Button>
      </div>

      <Tabs defaultValue="horarios" className="w-full space-y-6">
        <div className="bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
          <TabsList className="flex w-max sm:w-full justify-start bg-transparent h-auto p-0 gap-2">
            <TabsTrigger
              value="horarios"
              className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
            >
              Horários
            </TabsTrigger>
            <TabsTrigger
              value="geral"
              className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
            >
              Informações do Estabelecimento
            </TabsTrigger>
            <TabsTrigger
              value="pedidos"
              className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
            >
              Pedidos
            </TabsTrigger>
            <TabsTrigger
              value="agendamentos"
              className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
            >
              Agendamentos
            </TabsTrigger>
            <TabsTrigger
              value="tema"
              className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
            >
              Temas
            </TabsTrigger>
             <TabsTrigger
                value="notificacoes"
                className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
              >
                Notificações (FCM)
              </TabsTrigger>
             <TabsTrigger
               value="impressao"
               className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
             >
               Impressão
             </TabsTrigger>
             <TabsTrigger
               value="painel"
               className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md px-6 py-2.5 text-sm font-semibold transition-all border border-transparent data-[state=active]:border-[#e5e7eb]"
             >
               Painel
             </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="horarios" className="space-y-4">
          <Card className="bg-white border border-[#e5e7eb] shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-lg text-foreground">Configuração de Horários de Funcionamento</h2>
                <Button className="bg-[#00a884] hover:bg-[#008f70] text-white gap-2 rounded-md px-5">
                  <Clock className="h-4 w-4" /> Novo padrão de horário
                </Button>
              </div>

              <div className="space-y-4">
                {(() => {
                  const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
                  let schedule: Record<string, { open: string; close: string; closed: boolean }> = {};
                  try {
                    schedule = JSON.parse(form.opening_hours);
                  } catch {
                    const defaultTime = form.opening_hours || "08:00 - 22:00";
                    const parts = defaultTime.split(" - ");
                    DAYS.forEach((d) => {
                      schedule[d] = { open: parts[0] || "08:00", close: parts[1] || "22:00", closed: false };
                    });
                  }
                  DAYS.forEach((d) => {
                    if (!schedule[d]) schedule[d] = { open: "08:00", close: "22:00", closed: false };
                  });

                  const updateDay = (day: string, field: string, value: string | boolean) => {
                    const updated = { ...schedule, [day]: { ...schedule[day], [field]: value } };
                    setForm({ ...form, opening_hours: JSON.stringify(updated) });
                  };

                  return DAYS.map((day) => (
                    <div key={day} className="flex flex-col md:flex-row md:items-center gap-4 p-4 rounded-lg border bg-muted/5">
                      <div className="flex items-center gap-3 w-40">
                        <Switch
                          checked={!schedule[day].closed}
                          onCheckedChange={(v) => updateDay(day, "closed", !v)}
                          className="data-[state=checked]:bg-[#00a884]"
                        />
                        <span className="font-bold text-sm text-foreground">{day}</span>
                      </div>

                      {schedule[day].closed ? (
                        <div className="flex-1 flex items-center justify-center py-2 bg-destructive/5 rounded-md border border-dashed border-destructive/20">
                          <span className="text-sm font-medium text-destructive">Fechado o dia todo</span>
                        </div>
                      ) : (
                        <div className="flex-1 flex items-center gap-4 flex-wrap">
                          <div className="flex items-center gap-2">
                            <Label className="text-xs text-muted-foreground uppercase font-bold">Abre às</Label>
                            <Input
                              type="time"
                              className="h-10 w-32"
                              value={schedule[day].open}
                              onChange={(e) => updateDay(day, "open", e.target.value)}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Label className="text-xs text-muted-foreground uppercase font-bold">Fecha às</Label>
                            <Input
                              type="time"
                              className="h-10 w-32"
                              value={schedule[day].close}
                              onChange={(e) => updateDay(day, "close", e.target.value)}
                            />
                          </div>
                          <div className="ml-auto flex items-center gap-2">
                            <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/5">
                              <Plus className="h-4 w-4 mr-1" /> Adicionar intervalo
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ));
                })()}
              </div>

              <div className="flex justify-end mt-8 border-t pt-6">
                <Button
                  size="lg"
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-[#00a884] hover:bg-[#008f70] text-white px-8"
                >
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {saving ? "Salvando..." : "Salvar Horários"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pedidos" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2"><Bell className="h-5 w-5" />Configurações de Pedidos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/5">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Aceitar pedidos automaticamente</Label>
                  <p className="text-sm text-muted-foreground">Aprova pedidos assim que chegarem sem intervenção manual</p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/5">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Aviso sonoro de novos pedidos</Label>
                  <p className="text-sm text-muted-foreground">Tocar som quando um novo pedido for recebido no painel</p>
                </div>
                <Switch checked={true} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agendamentos" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2"><Clock className="h-5 w-5" />Agendamentos de Pedidos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/5">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Habilitar agendamento</Label>
                  <p className="text-sm text-muted-foreground">Permitir que clientes agendem pedidos para datas futuras</p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="geral" className="space-y-6 mt-4">
          {/* Capa e Perfil do seu Estabelecimento */}
          <Card className="bg-white border border-[#e5e7eb] shadow-sm">
            <CardContent className="p-6">
              <h2 className="text-center font-bold text-lg text-foreground mb-6">Capa e Perfil do seu Estabelecimento</h2>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr] gap-6 items-start">
                <div className="flex items-center gap-4">
                  <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  <Button
                    onClick={() => bannerInputRef.current?.click()}
                    disabled={uploading}
                    className="bg-[#00a884] hover:bg-[#008f70] text-white rounded-md px-5 h-10"
                  >
                    <Pencil className="mr-2 h-4 w-4" /> Capa
                  </Button>
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    variant="outline"
                    className="border-[#00a884] text-[#00a884] hover:bg-[#00a884]/5 rounded-md px-5 h-10"
                  >
                    <Pencil className="mr-2 h-4 w-4" /> Perfil
                  </Button>
                  <div className="flex flex-col items-start gap-2">
                    <div className="flex items-center gap-2">
                      <label className="px-2 py-1 text-xs border border-input rounded-sm bg-muted/50 cursor-pointer">
                        Escolher arquivo
                        <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                      </label>
                      <span className="text-xs text-muted-foreground">Nenhum arquivo escolhido</span>
                    </div>
                    {bannerUrl && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={handleRemoveBanner}
                        className="rounded-md h-8"
                      >
                        Remover Capa
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="w-full max-w-[360px] h-[160px] border border-input rounded overflow-hidden bg-white flex items-center justify-center">
                    {bannerUrl ? (
                      <img src={bannerUrl} alt="Capa" className="h-full w-full object-cover" />
                    ) : null}
                    {logoUrl && (
                      <img src={logoUrl} alt="Logo" className={`${bannerUrl ? "absolute" : ""} max-h-[140px] object-contain`} />
                    )}
                  </div>
                  <p className="mt-2 font-bold uppercase text-foreground tracking-wide">{form.name || "Nome do Estabelecimento"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Informações do seu Estabelecimento */}
          <Card className="bg-white border border-[#e5e7eb] shadow-sm">
            <CardContent className="p-6 space-y-5">
              <h2 className="text-center font-bold text-lg text-foreground">Informações do seu Estabelecimento</h2>

              <div className="space-y-1.5">
                <Label className="text-sm">Nome do Estabelecimento</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label className="text-sm">Telefone do seu estabelecimento</Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Digite o Telefone com o DDD (somente números)"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">
                    WhatsApp do seu estabelecimento <span className="text-xs text-muted-foreground">(formato: +55 (099) 99999-9999)</span>
                  </Label>
                  <Input
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+55 (021) 99999-9999"
                    disabled={noWhatsapp}
                  />
                  <label className="flex items-center gap-2 mt-1 cursor-pointer">
                    <input
                      type="radio"
                      checked={noWhatsapp}
                      onClick={() => setNoWhatsapp(!noWhatsapp)}
                      onChange={() => {}}
                      className="h-4 w-4 accent-[#00a884]"
                    />
                    <span className="text-sm text-muted-foreground">Meu estabelecimento não utiliza whatsApp</span>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Endereço */}
          <Card className="bg-white border border-[#e5e7eb] shadow-sm">
            <CardContent className="p-6 space-y-5">
              <h2 className="text-center font-bold text-lg text-foreground">Endereço do Seu Estabelecimento</h2>

              <div className="space-y-1.5">
                <Label className="text-sm">CEP</Label>
                <Input value={cep} onChange={(e) => setCep(e.target.value)} placeholder="00000-000" className="max-w-md" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label className="text-sm">Cidade</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">UF</Label>
                  <Input value={uf} onChange={(e) => setUf(e.target.value.toUpperCase().slice(0, 2))} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <Label className="text-sm">Rua</Label>
                  <Input value={street} onChange={(e) => setStreet(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">Número</Label>
                  <Input value={number} onChange={(e) => setNumber(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">Bairro</Label>
                  <Input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Informações do sistema de pedidos */}
          <Card className="bg-white border border-[#e5e7eb] shadow-sm">
            <CardContent className="p-6 space-y-4">
              <h2 className="text-center font-bold text-lg text-foreground">Informações do sistema de pedidos</h2>

              <div className="space-y-2">
                <Label className="font-bold text-sm">Escolha o endereço da página de pedidos</Label>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center rounded-md border border-input overflow-hidden">
                    <span className="px-3 py-2 bg-muted text-sm text-muted-foreground border-r border-input">
                      {window.location.origin.replace(/^https?:\/\//, "")}/
                    </span>
                    <div className="relative">
                      <Input
                        value={form.slug}
                        onChange={(e) => {
                          setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") });
                          setSlugAvailable(null);
                        }}
                        className="border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0 border-2 border-[#00a884] pr-9"
                        placeholder="sualoja"
                      />
                      {slugAvailable && form.slug && (
                        <CheckCircle2 className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 text-[#00a884]" />
                      )}
                    </div>
                  </div>
                  <Button
                    className="bg-[#00a884] hover:bg-[#008f70] text-white rounded-md h-10 px-5"
                    onClick={async () => {
                      if (!form.slug) return;
                      const { data } = await supabase
                        .from("stores")
                        .select("id")
                        .eq("slug", form.slug)
                        .neq("id", store?.id || "")
                        .maybeSingle();
                      const available = !data;
                      setSlugAvailable(available);
                      toast({
                        title: available ? "Disponível!" : "Indisponível",
                        description: available ? "Esse endereço está livre." : "Esse endereço já está em uso.",
                        variant: available ? "default" : "destructive",
                      });
                    }}
                  >
                    Checar Disponibilidade
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Redes sociais */}
          <Card className="bg-white border border-[#e5e7eb] shadow-sm">
            <CardContent className="p-6 space-y-5">
              <h2 className="text-center font-bold text-lg text-foreground">Redes sociais do seu Estabelecimento</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label className="text-sm font-bold flex items-center gap-2">
                    <Facebook className="h-4 w-4" /> Facebook
                  </Label>
                  <div className="flex items-center rounded-md border border-input overflow-hidden">
                    <span className="px-3 py-2 bg-muted text-sm text-muted-foreground border-r border-input whitespace-nowrap">
                      https://facebook.com/
                    </span>
                    <Input
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      className="border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      placeholder="suapagina"
                    />
                    {facebook && (
                      <a
                        href={`https://facebook.com/${facebook}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-bold flex items-center gap-2">
                    <Instagram className="h-4 w-4" /> Instagram
                  </Label>
                  <div className="flex items-center rounded-md border border-input overflow-hidden">
                    <span className="px-3 py-2 bg-muted text-sm text-muted-foreground border-r border-input whitespace-nowrap">
                      https://instagram.com/
                    </span>
                    <Input
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      className="border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      placeholder="suapagina"
                    />
                    {instagram && (
                      <a
                        href={`https://instagram.com/${instagram}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              size="lg"
              onClick={() => {
                const fullAddress = [street, number && `nº ${number}`, neighborhood, city, uf, cep]
                  .filter(Boolean)
                  .join(", ");
                if (fullAddress) setForm((f) => ({ ...f, address: fullAddress }));
                handleSave();
              }}
              disabled={saving}
              className="bg-[#00a884] hover:bg-[#008f70] text-white"
            >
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

        <TabsContent value="notificacoes" className="space-y-6 pt-4 animate-in fade-in duration-300">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" />
                Configuração Firebase (FCM)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm text-muted-foreground">
                Para enviar notificações push reais, você precisa configurar sua Server Key do Firebase Cloud Messaging.
              </p>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fcmKey">FCM Server Key (Legacy)</Label>
                  <Input 
                    id="fcmKey"
                    type="password"
                    value={fcmKey}
                    onChange={(e) => setFcmKey(e.target.value)}
                    placeholder="AAAA..."
                  />
                  <p className="text-[10px] text-muted-foreground">Encontrado no console do Firebase &gt; Configurações do Projeto &gt; Cloud Messaging</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fcmConfig">Firebase Config (JSON ou v1 Key)</Label>
                  <Input 
                    id="fcmConfig"
                    type="password"
                    value={fcmConfig}
                    onChange={(e) => setFcmConfig(e.target.value)}
                    placeholder='{"type": "service_account", ...}'
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button onClick={handleSavePushConfig} disabled={savingPush}>
                  {savingPush ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Shield className="mr-2 h-4 w-4" />}
                  Salvar Chaves de Segurança
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="impressao" className="space-y-6 pt-4 animate-in fade-in duration-300">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-2 transition-all">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="font-display flex items-center gap-2">
                    <Printer className="h-5 w-5 text-primary" />
                    Impressora Térmica (USB)
                  </CardTitle>
                  {printer.connected && (
                    <div className="flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-green-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Conectado
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Conecte sua impressora térmica diretamente via USB para impressão rápida de pedidos.
                </p>
                
                <div className="rounded-xl border bg-muted/30 p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">Status da Conexão</p>
                      <p className="text-xs text-muted-foreground">
                        {printer.connected ? `Conectado a: ${printer.printerInfo?.name}` : "Nenhuma impressora selecionada"}
                      </p>
                    </div>
                    {printer.connected ? (
                      <Button variant="outline" size="sm" onClick={printer.disconnect} className="text-destructive hover:bg-destructive/5 hover:text-destructive">
                        <Unplug className="mr-2 h-4 w-4" />
                        Desconectar
                      </Button>
                    ) : (
                      <Button onClick={printer.connect} disabled={printer.connecting} className="bg-primary hover:bg-primary/90">
                        {printer.connecting ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Printer className="mr-2 h-4 w-4" />
                        )}
                        Conectar USB
                      </Button>
                    )}
                  </div>

                  {printer.connected && printer.printerInfo?.name !== "Driver do Sistema" && (
                    <div className="space-y-3 pt-3 border-t">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold uppercase text-muted-foreground">Velocidade (Baud Rate)</Label>
                        <Select 
                          value={printer.baudRate.toString()} 
                          onValueChange={(v) => printer.changeBaudRate(parseInt(v))}
                        >
                          <SelectTrigger className="h-8 w-[100px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="9600">9600</SelectItem>
                            <SelectItem value="19200">19200</SelectItem>
                            <SelectItem value="38400">38400</SelectItem>
                            <SelectItem value="115200">115200</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button variant="outline" size="sm" className="w-full text-xs" onClick={printer.printTest}>
                        <RefreshCw className="mr-2 h-3 w-3" />
                        Imprimir Página de Teste
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border bg-blue-50/50 border-blue-100">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                      <Monitor className="h-4 w-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">Usar Driver do Sistema</p>
                      <p className="text-[10px] text-muted-foreground">Recomendado se o USB direto não funcionar</p>
                    </div>
                  </div>
                   <Button 
                     variant={printer.printerInfo?.name === "Driver do Sistema" ? "secondary" : "outline"} 
                     size="sm" 
                     onClick={printer.connectSystemDriver} 
                     className="text-xs"
                     disabled={printer.printerInfo?.name === "Driver do Sistema"}
                   >
                     {printer.printerInfo?.name === "Driver do Sistema" ? "Ativo" : "Ativar"}
                   </Button>
                </div>

                {printer.error && (
                  <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                    <p className="font-bold mb-1 flex items-center gap-1">
                      <Shield className="h-3 w-3" /> Erro de Conexão
                    </p>
                    {printer.error}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Settings className="h-5 w-5 text-primary" />
                  Preferências de Impressão
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/5">
                  <div className="space-y-0.5">
                    <Label className="text-base font-medium">Impressão Automática</Label>
                    <p className="text-sm text-muted-foreground">Imprimir cupom automaticamente ao receber novo pedido</p>
                  </div>
                  <Switch 
                    checked={printer.autoPrint} 
                    onCheckedChange={printer.toggleAutoPrint}
                    className="data-[state=checked]:bg-[#00a884]"
                  />
                </div>

                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                  <div className="flex gap-3">
                    <HelpCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-amber-900">Dica de Configuração</p>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Se sua impressora estiver conectada mas imprimir caracteres estranhos, tente alterar o <b>Baud Rate</b> para 9600 ou 115200. Se o botão "Conectar USB" não abrir a lista de dispositivos, certifique-se de estar usando o <b>Google Chrome</b> ou <b>Edge</b>.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
         </TabsContent>
 
         <TabsContent value="painel" className="space-y-6 pt-4 animate-in fade-in duration-300">
           <Card>
             <CardHeader>
               <CardTitle className="flex items-center gap-2">
                 <Monitor className="h-5 w-5 text-primary" />
                 Personalização do Painel Administrativo
               </CardTitle>
             </CardHeader>
             <CardContent className="space-y-6">
               <div className="space-y-4">
                 <Label className="text-base font-medium">Tema do Painel</Label>
                 <p className="text-sm text-muted-foreground">
                   Escolha como você prefere visualizar o painel administrativo.
                 </p>
                 
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                   <button
                     onClick={() => setTheme("light")}
                     className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                       theme === "light" 
                         ? "border-primary bg-primary/5 ring-2 ring-primary/20" 
                         : "border-border hover:border-muted-foreground/30"
                     }`}
                   >
                     <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                       <Sun className="h-5 w-5" />
                     </div>
                     <div className="text-left">
                       <p className="font-bold">Modo Claro</p>
                       <p className="text-xs text-muted-foreground">Visual padrão, limpo e brilhante</p>
                     </div>
                   </button>
 
                   <button
                     onClick={() => setTheme("dark")}
                     className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                       theme === "dark" 
                         ? "border-primary bg-primary/5 ring-2 ring-primary/20" 
                         : "border-border hover:border-muted-foreground/30"
                     }`}
                   >
                     <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-200">
                       <Moon className="h-5 w-5" />
                     </div>
                     <div className="text-left">
                       <p className="font-bold">Modo Escuro</p>
                       <p className="text-xs text-muted-foreground">Conforto visual para ambientes escuros</p>
                     </div>
                   </button>
                 </div>
               </div>
             </CardContent>
           </Card>
         </TabsContent>
 
       </Tabs>
    </div>
  );
}
