import { useState } from "react";
import { usePhase4 } from "@/contexts/Phase4Context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Send, Image, Bell, Megaphone, Tag, Percent, Truck, DollarSign, Calendar, Users, Eye, EyeOff, Copy, CheckCircle, Clock, TrendingUp, QrCode, Facebook, Share2, Smartphone, Search, ShoppingCart, Upload, Layout, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { BannerPosition, CouponType } from "@/types/delivery";
import { COUPON_TYPE_LABELS } from "@/types/delivery";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { Switch as UISwitch } from "@/components/ui/switch";

export default function MarketingPage() {
  const [qrLogo, setQrLogo] = useState<string | null>(null);
  const [logoPosition, setLogoPosition] = useState<"center" | "top" | "left" | "right">("center");
  const [isTestingPush, setIsTestingPush] = useState(false);
  const [pushLogs, setPushLogs] = useState<{timestamp: string, status: string, details: string}[]>([]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setQrLogo(reader.result as string);
        toast({ title: "Logo carregado com sucesso!" });
      };
      reader.readAsDataURL(file);
    }
  };

  const phase4 = usePhase4();
  const {
    banners, addBanner, updateBanner, removeBanner,
    notifications, addNotification, sendNotification, removeNotification,
    coupons, addCoupon, updateCoupon, removeCoupon, toggleCoupon,
    storeSettings, updateStoreSettings
  } = phase4;

  const pushEnabled = (storeSettings as any).pushNotificationsEnabled ?? true;
  const setPushEnabled = (enabled: boolean) => {
    updateStoreSettings({ ...storeSettings, pushNotificationsEnabled: enabled } as any);
    toast({ 
      title: enabled ? "Notificações ativadas" : "Notificações desativadas",
      description: enabled ? "Seus clientes agora podem receber mensagens push." : "O envio de mensagens push foi suspenso."
    });
  };

  const storeUrl = storeSettings.slug 
    ? `https://seugeniodelivery.vercel.app/${storeSettings.slug}`
    : (typeof window !== 'undefined' ? `${window.location.origin}/` : 'https://seugeniodelivery.vercel.app/');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(storeUrl);
    toast({ title: "Link copiado!", description: storeUrl });
  };

  const downloadQRCode = () => {
    const svg = document.querySelector("#qrcode-canvas svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new globalThis.Image();
    
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `qrcode-${storeSettings.slug || "loja"}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
      toast({ title: "QR Code baixado com sucesso!" });
    };

    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };
  const { toast } = useToast();
  const [bannerOpen, setBannerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    title: "", description: "", position: "topo" as BannerPosition, linkUrl: "", startDate: new Date().toISOString().split("T")[0],
  });
  const [notifForm, setNotifForm] = useState({
    title: "", 
    message: "", 
    targetAudience: "todos" as "todos" | "clientes_ativos" | "inativos", 
    channel: "push" as "push" | "whatsapp" | "email",
    targetStoreId: "default"
  });
  const [couponForm, setCouponForm] = useState({
    code: "", type: "percentual" as CouponType, value: 10, minOrder: 0, maxUses: 100,
    validFrom: new Date().toISOString().split("T")[0],
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
    description: "",
  });

  const handleAddBanner = () => {
    if (!bannerForm.title) { toast({ title: "Preencha o título", variant: "destructive" }); return; }
    addBanner({ ...bannerForm, startDate: new Date(bannerForm.startDate), active: true });
    setBannerForm({ title: "", description: "", position: "topo", linkUrl: "", startDate: new Date().toISOString().split("T")[0] });
    setBannerOpen(false);
    toast({ title: "Banner criado!" });
  };

  const handleAddNotif = () => {
    if (!notifForm.title || !notifForm.message) { toast({ title: "Preencha título e mensagem", variant: "destructive" }); return; }
    addNotification(notifForm);
    setNotifForm({ 
      title: "", 
      message: "", 
      targetAudience: "todos", 
      channel: "push",
      targetStoreId: "default"
    });
    setNotifOpen(false);
    toast({ title: "Notificação criada como rascunho!" });
  };

  const handleTestPush = async () => {
    if (!notifForm.title || !notifForm.message) {
      toast({ title: "Preencha título e mensagem para testar", variant: "destructive" });
      return;
    }

    setIsTestingPush(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          title: notifForm.title,
          body: notifForm.message,
          target_audience: 'test',
          store_id: notifForm.targetStoreId === "default" ? (storeSettings as any).id : notifForm.targetStoreId
        }
      });

      if (error) throw error;

      if (data?.error) {
        toast({ 
          title: "Configuração pendente", 
          description: data.error, 
          variant: "destructive" 
        });
        return;
      }
      
      const logDetails = data.success 
        ? "A notificação foi enviada via Firebase." 
        : (data.message || "Solicitação enviada.");
        
      setPushLogs(prev => [{
        timestamp: new Date().toLocaleTimeString(),
        status: data.success ? "Sucesso" : "Aviso",
        details: logDetails
      }, ...prev].slice(0, 5));

      toast({ 
        title: data.success ? "Teste enviado!" : "Resultado do envio", 
        description: logDetails
      });
    } catch (error: any) {
      setPushLogs(prev => [{
        timestamp: new Date().toLocaleTimeString(),
        status: "Erro",
        details: error.message || "Erro de conexão"
      }, ...prev].slice(0, 5));

      toast({ 
        title: "Erro no envio", 
        description: error.message || "Não foi possível conectar ao serviço de push.", 
        variant: "destructive" 
      });
    } finally {
      setIsTestingPush(false);
    }
  };

  const handleAddCoupon = () => {
    if (!couponForm.code) { toast({ title: "Preencha o código", variant: "destructive" }); return; }
    addCoupon({
      code: couponForm.code.toUpperCase(),
      type: couponForm.type,
      value: couponForm.value,
      minOrder: couponForm.minOrder || undefined,
      maxUses: couponForm.maxUses,
      validFrom: new Date(couponForm.validFrom),
      validUntil: new Date(couponForm.validUntil),
      active: true,
      description: couponForm.description,
    });
    setCouponForm({ code: "", type: "percentual", value: 10, minOrder: 0, maxUses: 100, validFrom: new Date().toISOString().split("T")[0], validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0], description: "" });
    setCouponOpen(false);
    toast({ title: "Cupom criado!" });
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Código copiado!", description: code });
  };

  const positionLabels: Record<BannerPosition, string> = { topo: "Topo da Loja", cardapio: "Cardápio", checkout: "Checkout" };
  const channelLabels = { push: "Push", whatsapp: "WhatsApp", email: "E-mail" };
  const audienceLabels = { todos: "Todos", clientes_ativos: "Clientes Ativos", inativos: "Inativos" };

  const couponTypeIcons: Record<CouponType, typeof Percent> = { percentual: Percent, valor_fixo: DollarSign, frete_gratis: Truck };

  const activeBanners = banners.filter((b) => b.active).length;
  const activeCoupons = coupons.filter((c) => c.active).length;
  const sentNotifs = notifications.filter((n) => n.status === "enviada").length;

  return (
    <div className="space-y-6 -mt-6">
      <div className="h-2 w-full bg-[#00a884] -mx-8 mb-6" />
      <div className="flex items-start gap-3 border-b pb-4 px-2">
        <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <Megaphone className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold">Ferramentas de Marketing</h1>
          <p className="text-sm text-muted-foreground">Ferramentas para alavancar seu negócio</p>
        </div>
      </div>

      <Tabs defaultValue="push" className="w-full space-y-6">
        <div className="px-2">
          <TabsList className="w-full justify-start bg-transparent h-auto p-0 gap-8 border-b rounded-none overflow-x-auto whitespace-nowrap scrollbar-hide">
            <TabsTrigger value="push" className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:text-[#00a884] data-[state=active]:border-b-2 data-[state=active]:border-[#00a884] rounded-none px-0 py-2 text-sm font-medium shadow-none transition-none">
              Notificações push
            </TabsTrigger>
            <TabsTrigger value="qrcode" className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:text-[#00a884] data-[state=active]:border-b-2 data-[state=active]:border-[#00a884] rounded-none px-0 py-2 text-sm font-medium shadow-none transition-none">
              Gerador de QR Code
            </TabsTrigger>
            <TabsTrigger value="integracoes" className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:text-[#00a884] data-[state=active]:border-b-2 data-[state=active]:border-[#00a884] rounded-none px-0 py-2 text-sm font-medium shadow-none transition-none">
              Integrações com Facebook e Google
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ===== NOTIFICAÇÕES PUSH (Image style) ===== */}
        <TabsContent value="push" className="space-y-8 px-2 animate-in fade-in duration-300">
          <div className="space-y-2">
            <h2 className="text-xl font-bold">Notificações push</h2>
            <p className="text-muted-foreground text-sm">Crie uma notificação para ser enviada para o celular de todos seus clientes que optaram por receber promoções.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start max-w-4xl">
            <div className="flex flex-col items-center gap-4 scale-90 md:scale-75 origin-top">
              <div className="relative w-[280px] h-[500px] bg-slate-100 rounded-[3rem] border-[8px] border-slate-800 shadow-2xl overflow-hidden flex flex-col items-center justify-center p-6 text-center">
                <div className="absolute top-0 w-32 h-6 bg-slate-800 rounded-b-2xl" />
                <div className="bg-white rounded-2xl shadow-lg p-6 flex flex-col items-center gap-4 border border-slate-200">
                  <div className="h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center">
                    <Percent className="h-8 w-8 text-blue-500" />
                  </div>
                  <div className="space-y-2">
                    <p className="font-bold text-sm">Gostaria de receber notificações de nossas promoções?</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">Aceitando nossas notificações, você será um dos primeiros a saber das nossas promoções 😃</p>
                  </div>
                  <Button className="w-full bg-[#00a884] hover:bg-[#008f70] text-white rounded-md text-xs h-9">
                    Quero Receber!
                  </Button>
                  <button className="text-[10px] text-red-500 font-medium">Não, obrigado...</button>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 scale-90 md:scale-75 origin-top">
              <div className="relative w-[280px] h-[500px] bg-slate-50 rounded-[3rem] border-[8px] border-slate-800 shadow-2xl overflow-hidden">
                <div className="absolute top-0 w-32 h-6 bg-slate-800 rounded-b-2xl left-1/2 -translate-x-1/2 z-10" />
                <div className="p-8 flex flex-col items-center">
                  <div className="text-5xl font-light text-slate-300 mt-12 mb-2">11:17</div>
                  <div className="text-[10px] text-slate-300 font-medium uppercase tracking-widest">Tuesday, October 18</div>
                </div>
                <div className="px-4 mt-8">
                  <div className="bg-white/90 backdrop-blur rounded-xl shadow-md p-3 flex items-start gap-3 border border-white/20">
                    <div className="h-8 w-8 bg-orange-500 rounded-lg flex items-center justify-center shrink-0">
                      <ShoppingCart className="h-4 w-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[8px] font-bold text-slate-500 flex items-center gap-1">
                          <Share2 className="h-2 w-2" /> Chrome • {storeSettings.slug || "pedir.delivery"}
                        </p>
                        <p className="text-[8px] text-slate-400">agora</p>
                      </div>
                      <p className="text-[10px] font-bold text-slate-800 truncate">{notifForm.title || "Promoção da Super Pizza"}</p>
                      <p className="text-[9px] text-slate-600 line-clamp-2">{notifForm.message || "Só hoje! Use o Cupom 10OFF e ganhe 10% de de..."}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 py-4 border-t border-b">
            <UISwitch 
              className="data-[state=checked]:bg-[#00a884]" 
              checked={pushEnabled} 
              onCheckedChange={setPushEnabled}
            />
            <Label className="font-bold">Ativar notificações push</Label>
          </div>
          
          <p className="text-sm text-muted-foreground">
            {pushEnabled 
              ? "As notificações estão ATIVADAS. O sistema perguntará aos clientes se desejam receber promoções no celular." 
              : "As notificações estão DESATIVADAS. Nenhum cliente receberá mensagens push."}
          </p>

          <div className="space-y-6 pt-4">
            <div className="space-y-1">
              <h3 className="font-bold text-lg">Mande uma notificação direto para o celular de seus clientes</h3>
              <p className="text-sm text-muted-foreground">Crie uma notificação para ser enviada para o celular de todos seus clientes que optaram por receber promoções.</p>
            </div>

            <div className="space-y-4 max-w-4xl">
              <Input
                value={notifForm.title}
                onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value.slice(0, 40) })}
                placeholder="Insira o título da notificação (Até 40 caracteres)"
                className="h-12 border-slate-200"
              />
              <Input
                value={notifForm.message}
                onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value.slice(0, 60) })}
                placeholder="Insira a mensagem da notificação (Até 60 caracteres)"
                className="h-12 border-slate-200"
              />
              <div className="flex flex-col gap-2">
                <Label className="text-xs text-muted-foreground ml-1">ID da Loja (Opcional para teste)</Label>
                <Input
                  value={notifForm.targetStoreId}
                  onChange={(e) => setNotifForm({ ...notifForm, targetStoreId: e.target.value })}
                  placeholder="ID da Loja alvo (ex: 789... ou default)"
                  className="h-10 border-slate-200 text-sm"
                />
              </div>
              <div className="flex gap-3">
                <Button 
                  onClick={handleAddNotif}
                  className="bg-[#00a884] hover:bg-[#008f70] text-white px-8 h-10 rounded-md flex-1"
                >
                  Enviar notificações
                </Button>
                <Button 
                  variant="outline"
                  onClick={handleTestPush}
                  disabled={isTestingPush}
                  className="h-10 px-6 border-slate-200"
                >
                  {isTestingPush ? <Loader2 className="h-4 w-4 animate-spin" /> : "Testar no meu celular"}
                </Button>
              </div>

              {pushLogs.length > 0 && (
                <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Logs de Envio</h4>
                  {pushLogs.map((log, i) => (
                    <div key={i} className="text-[11px] flex items-start gap-2 border-b border-slate-100 pb-1 last:border-0">
                      <span className="text-slate-400 font-mono">{log.timestamp}</span>
                      <span className={`font-bold ${
                        log.status === "Sucesso" ? "text-green-600" : 
                        log.status === "Erro" ? "text-red-600" : "text-amber-600"
                      }`}>{log.status}:</span>
                      <span className="text-slate-600 italic">{log.details}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ===== QR CODE ===== */}
        <TabsContent value="qrcode" className="space-y-6 px-2 animate-in fade-in duration-300">
          <div className="max-w-4xl space-y-6">
            <div className="space-y-2">
              <h2 className="text-xl font-bold">Gerador de QR Code</h2>
              <p className="text-muted-foreground text-sm">Gere QR Codes personalizados para seu cardápio, mesas ou redes sociais.</p>
            </div>

            <Card className="p-8 flex flex-col md:flex-row items-center gap-12">
              <div className="flex flex-col items-center gap-6 shrink-0">
                <div id="qrcode-canvas" className="bg-white p-4 rounded-2xl shadow-xl border border-slate-100">
                  <QRCodeSVG 
                    value={storeUrl} 
                    size={200} 
                    level="H" 
                    includeMargin={true}
                    imageSettings={qrLogo ? {
                      src: qrLogo,
                      x: logoPosition === "left" ? 10 : logoPosition === "right" ? 150 : undefined,
                      y: logoPosition === "top" ? 10 : undefined,
                      height: 40,
                      width: 40,
                      excavate: true,
                    } : undefined}
                  />
                </div>
                
                <div className="w-full space-y-2">
                  <Label htmlFor="qr-logo-upload" className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <Upload className="h-3 w-3" /> Logo no centro
                  </Label>
                  <div className="flex flex-col gap-3">
                    <Input 
                      id="qr-logo-upload"
                      type="file" 
                      accept="image/*" 
                      onChange={handleLogoUpload}
                      className="text-xs h-9 cursor-pointer file:cursor-pointer"
                    />
                    
                    {qrLogo && (
                      <div className="space-y-2">
                        <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                          <Layout className="h-3 w-3" /> Posição do Logo
                        </Label>
                        <Select value={logoPosition} onValueChange={(v: any) => setLogoPosition(v)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Selecione a posição" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="center">Centro</SelectItem>
                            <SelectItem value="top">Topo</SelectItem>
                            <SelectItem value="left">Esquerda</SelectItem>
                            <SelectItem value="right">Direita</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-6 flex-1 w-full">
                <div className="space-y-1">
                  <Label className="font-bold text-lg">Seu link atual</Label>
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg border">
                    <span className="text-sm font-medium flex-1 truncate">{storeUrl}</span>
                    <Button variant="ghost" size="icon" onClick={handleCopyLink} className="h-8 w-8">
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button 
                    onClick={downloadQRCode}
                    className="bg-[#00a884] hover:bg-[#008f70] text-white flex-1 h-11 rounded-md"
                  >
                    Baixar QR Code (PNG)
                  </Button>
                  <Button variant="outline" className="flex-1 h-11 rounded-md">
                    Imprimir adesivos
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* ===== INTEGRAÇÕES (Facebook/Google) ===== */}
        <TabsContent value="integracoes" className="space-y-6 px-2 animate-in fade-in duration-300">
          <div className="max-w-4xl space-y-8">
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">Integrações com Facebook e Google</h2>
              <p className="text-muted-foreground text-sm">Conecte seus pixels de rastreamento para mensurar seus resultados de marketing.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6 border-slate-100">
                <div className="flex items-center gap-4 mb-6">
                  <div className="h-12 w-12 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
                    <Facebook className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="font-bold text-lg">Facebook Pixel</h3>
                </div>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">ID do Pixel</Label>
                    <Input placeholder="Ex: 123456789012345" className="h-11" />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <Label className="text-sm font-medium">Ativar integração</Label>
                    <UISwitch className="data-[state=checked]:bg-[#00a884]" />
                  </div>
                </div>
              </Card>

              <Card className="p-6 border-slate-100">
                <div className="flex items-center gap-4 mb-6">
                  <div className="h-12 w-12 bg-white rounded-xl flex items-center justify-center shadow-lg border border-slate-100">
                    <Search className="h-6 w-6 text-[#4285F4]" />
                  </div>
                  <h3 className="font-bold text-lg">Google Analytics 4</h3>
                </div>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">ID de Medição (G-XXXXXX)</Label>
                    <Input placeholder="Ex: G-ABC123DEF4" className="h-11" />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <Label className="text-sm font-medium">Ativar integração</Label>
                    <UISwitch className="data-[state=checked]:bg-[#00a884]" />
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}
