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
import { Plus, Trash2, Send, Image, Bell, Megaphone, Tag, Percent, Truck, DollarSign, Calendar, Users, Eye, EyeOff, Copy, CheckCircle, Clock, TrendingUp, QrCode, Facebook, Share2, Smartphone, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { BannerPosition, CouponType } from "@/types/delivery";
import { COUPON_TYPE_LABELS } from "@/types/delivery";
import { QRCodeSVG } from "qrcode.react";
import { Switch as UISwitch } from "@/components/ui/switch";

export default function MarketingPage() {
  const {
    banners, addBanner, updateBanner, removeBanner,
    notifications, addNotification, sendNotification, removeNotification,
    coupons, addCoupon, updateCoupon, removeCoupon, toggleCoupon,
  } = usePhase4();
  const { toast } = useToast();
  const [bannerOpen, setBannerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    title: "", description: "", position: "topo" as BannerPosition, linkUrl: "", startDate: new Date().toISOString().split("T")[0],
  });
  const [notifForm, setNotifForm] = useState({
    title: "", message: "", targetAudience: "todos" as "todos" | "clientes_ativos" | "inativos", channel: "whatsapp" as "push" | "whatsapp" | "email",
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
    setNotifForm({ title: "", message: "", targetAudience: "todos", channel: "whatsapp" });
    setNotifOpen(false);
    toast({ title: "Notificação criada como rascunho!" });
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
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold">Marketing</h1>
        <p className="text-muted-foreground">Gerencie banners, cupons e campanhas promocionais</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Megaphone className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold">{activeBanners}</p>
              <p className="text-xs text-muted-foreground">Banners ativos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
              <Tag className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-success">{activeCoupons}</p>
              <p className="text-xs text-muted-foreground">Cupons ativos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
              <Bell className="h-5 w-5 text-info" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-info">{sentNotifs}</p>
              <p className="text-xs text-muted-foreground">Notificações enviadas</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
              <TrendingUp className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-warning">
                {coupons.reduce((sum, c) => sum + c.usedCount, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Cupons usados</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="banners">
        <TabsList>
          <TabsTrigger value="banners" className="gap-1.5">
            <Image className="h-4 w-4" />
            Banners
            <Badge variant="secondary" className="ml-1 text-[10px]">{banners.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="cupons" className="gap-1.5">
            <Tag className="h-4 w-4" />
            Cupons
            <Badge variant="secondary" className="ml-1 text-[10px]">{coupons.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="campanhas" className="gap-1.5">
            <Bell className="h-4 w-4" />
            Campanhas
            <Badge variant="secondary" className="ml-1 text-[10px]">{notifications.length}</Badge>
          </TabsTrigger>
        </TabsList>

        {/* ===== BANNERS ===== */}
        <TabsContent value="banners" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Exiba promoções no topo, cardápio ou checkout da sua loja.</p>
            <Dialog open={bannerOpen} onOpenChange={setBannerOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="mr-2 h-4 w-4" />Novo Banner</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Criar Banner</DialogTitle></DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Título</Label>
                    <Input value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} placeholder="Ex: 🔥 Promoção de Verão" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Descrição</Label>
                    <Input value={bannerForm.description} onChange={(e) => setBannerForm({ ...bannerForm, description: e.target.value })} placeholder="Detalhes da promoção" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Posição</Label>
                      <Select value={bannerForm.position} onValueChange={(v) => setBannerForm({ ...bannerForm, position: v as BannerPosition })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="topo">Topo da Loja</SelectItem>
                          <SelectItem value="cardapio">Cardápio</SelectItem>
                          <SelectItem value="checkout">Checkout</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Data de início</Label>
                      <Input type="date" value={bannerForm.startDate} onChange={(e) => setBannerForm({ ...bannerForm, startDate: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label>Link (opcional)</Label>
                    <Input value={bannerForm.linkUrl} onChange={(e) => setBannerForm({ ...bannerForm, linkUrl: e.target.value })} placeholder="https://..." />
                  </div>
                  <Button onClick={handleAddBanner}>Criar Banner</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3">
            {banners.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-12 text-center">
                <Megaphone className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <h3 className="font-semibold">Nenhum banner criado</h3>
                <p className="text-sm text-muted-foreground mt-1">Crie banners para promover ofertas na sua loja.</p>
              </div>
            ) : (
              banners.map((banner) => (
                <Card key={banner.id} className={`transition-all ${!banner.active ? "opacity-50" : ""}`}>
                  <CardContent className="flex items-center justify-between p-4 gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${banner.active ? "bg-primary/10" : "bg-muted"}`}>
                        <Megaphone className={`h-6 w-6 ${banner.active ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold truncate">{banner.title}</span>
                          <Badge variant="outline" className="text-[10px]">{positionLabels[banner.position]}</Badge>
                          {banner.active ? (
                            <Badge className="bg-success/10 text-success border-success/30 text-[10px]">
                              <Eye className="h-3 w-3 mr-1" />Visível
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px]">
                              <EyeOff className="h-3 w-3 mr-1" />Oculto
                            </Badge>
                          )}
                        </div>
                        {banner.description && <p className="text-sm text-muted-foreground truncate">{banner.description}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Switch checked={banner.active} onCheckedChange={(v) => updateBanner(banner.id, { active: v })} />
                      <Button variant="ghost" size="icon" onClick={() => removeBanner(banner.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* ===== CUPONS ===== */}
        <TabsContent value="cupons" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Crie cupons de desconto para atrair e fidelizar clientes.</p>
            <Dialog open={couponOpen} onOpenChange={setCouponOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="mr-2 h-4 w-4" />Novo Cupom</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Criar Cupom</DialogTitle></DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Código do Cupom</Label>
                    <Input
                      value={couponForm.code}
                      onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                      placeholder="Ex: PROMO20"
                      className="font-mono uppercase"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Tipo</Label>
                      <Select value={couponForm.type} onValueChange={(v) => setCouponForm({ ...couponForm, type: v as CouponType })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentual">Percentual (%)</SelectItem>
                          <SelectItem value="valor_fixo">Valor Fixo (R$)</SelectItem>
                          <SelectItem value="frete_gratis">Frete Grátis</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>{couponForm.type === "percentual" ? "Desconto (%)" : couponForm.type === "valor_fixo" ? "Valor (R$)" : "Valor"}</Label>
                      <Input
                        type="number"
                        min={0}
                        value={couponForm.value}
                        onChange={(e) => setCouponForm({ ...couponForm, value: Number(e.target.value) })}
                        disabled={couponForm.type === "frete_gratis"}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Pedido mínimo (R$)</Label>
                      <Input type="number" min={0} value={couponForm.minOrder} onChange={(e) => setCouponForm({ ...couponForm, minOrder: Number(e.target.value) })} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Usos máximos</Label>
                      <Input type="number" min={1} value={couponForm.maxUses} onChange={(e) => setCouponForm({ ...couponForm, maxUses: Number(e.target.value) })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Válido de</Label>
                      <Input type="date" value={couponForm.validFrom} onChange={(e) => setCouponForm({ ...couponForm, validFrom: e.target.value })} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Até</Label>
                      <Input type="date" value={couponForm.validUntil} onChange={(e) => setCouponForm({ ...couponForm, validUntil: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label>Descrição (opcional)</Label>
                    <Input value={couponForm.description} onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} placeholder="Ex: Desconto para novos clientes" />
                  </div>
                  <Button onClick={handleAddCoupon}>Criar Cupom</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3">
            {coupons.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-12 text-center">
                <Tag className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <h3 className="font-semibold">Nenhum cupom criado</h3>
                <p className="text-sm text-muted-foreground mt-1">Crie cupons de desconto para seus clientes.</p>
              </div>
            ) : (
              coupons.map((coupon) => {
                const CouponIcon = couponTypeIcons[coupon.type];
                const isExpired = new Date(coupon.validUntil) < new Date();
                const isFullyUsed = coupon.usedCount >= coupon.maxUses;
                const usagePercent = Math.round((coupon.usedCount / coupon.maxUses) * 100);

                return (
                  <Card key={coupon.id} className={`transition-all ${!coupon.active || isExpired ? "opacity-50" : ""}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${coupon.active && !isExpired ? "bg-success/10" : "bg-muted"}`}>
                            <CouponIcon className={`h-6 w-6 ${coupon.active && !isExpired ? "text-success" : "text-muted-foreground"}`} />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                onClick={() => copyCode(coupon.code)}
                                className="flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 font-mono text-sm font-bold hover:bg-muted/80 transition-colors"
                              >
                                {coupon.code}
                                <Copy className="h-3 w-3 text-muted-foreground" />
                              </button>
                              <Badge variant="outline" className="text-[10px]">
                                {COUPON_TYPE_LABELS[coupon.type]}
                                {coupon.type !== "frete_gratis" && `: ${coupon.type === "percentual" ? `${coupon.value}%` : `R$${coupon.value}`}`}
                              </Badge>
                              {isExpired && <Badge variant="destructive" className="text-[10px]">Expirado</Badge>}
                              {isFullyUsed && !isExpired && <Badge variant="secondary" className="text-[10px]">Esgotado</Badge>}
                              {coupon.active && !isExpired && !isFullyUsed && (
                                <Badge className="bg-success/10 text-success border-success/30 text-[10px]">
                                  <CheckCircle className="h-3 w-3 mr-1" />Ativo
                                </Badge>
                              )}
                            </div>
                            {coupon.description && <p className="text-sm text-muted-foreground">{coupon.description}</p>}
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              {coupon.minOrder && (
                                <span className="flex items-center gap-1">
                                  <DollarSign className="h-3 w-3" />Mín: R${coupon.minOrder}
                                </span>
                              )}
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(coupon.validFrom).toLocaleDateString("pt-BR")} — {new Date(coupon.validUntil).toLocaleDateString("pt-BR")}
                              </span>
                            </div>
                            {/* Usage bar */}
                            <div className="flex items-center gap-2 pt-1">
                              <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden max-w-[200px]">
                                <div
                                  className={`h-full rounded-full transition-all ${usagePercent >= 100 ? "bg-destructive" : usagePercent >= 75 ? "bg-warning" : "bg-success"}`}
                                  style={{ width: `${Math.min(usagePercent, 100)}%` }}
                                />
                              </div>
                              <span className="text-xs text-muted-foreground font-medium">
                                {coupon.usedCount}/{coupon.maxUses} usos
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Switch checked={coupon.active} onCheckedChange={() => toggleCoupon(coupon.id)} />
                          <Button variant="ghost" size="icon" onClick={() => removeCoupon(coupon.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* ===== CAMPANHAS / NOTIFICAÇÕES ===== */}
        <TabsContent value="campanhas" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Envie notificações e campanhas para seus clientes.</p>
            <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="mr-2 h-4 w-4" />Nova Campanha</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Criar Campanha</DialogTitle></DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Título</Label>
                    <Input value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} placeholder="Ex: Promoção especial!" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Mensagem</Label>
                    <Textarea value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} placeholder="Mensagem para os clientes..." rows={3} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Público-alvo</Label>
                      <Select value={notifForm.targetAudience} onValueChange={(v: "todos" | "clientes_ativos" | "inativos") => setNotifForm({ ...notifForm, targetAudience: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todos">Todos</SelectItem>
                          <SelectItem value="clientes_ativos">Clientes Ativos</SelectItem>
                          <SelectItem value="inativos">Inativos</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Canal</Label>
                      <Select value={notifForm.channel} onValueChange={(v: "push" | "whatsapp" | "email") => setNotifForm({ ...notifForm, channel: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="whatsapp">WhatsApp</SelectItem>
                          <SelectItem value="push">Push</SelectItem>
                          <SelectItem value="email">E-mail</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button onClick={handleAddNotif}>Salvar Rascunho</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-12 text-center">
                <Bell className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <h3 className="font-semibold">Nenhuma campanha criada</h3>
                <p className="text-sm text-muted-foreground mt-1">Crie campanhas para engajar seus clientes.</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <Card key={notif.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${notif.status === "enviada" ? "bg-success/10" : "bg-warning/10"}`}>
                          {notif.status === "enviada" ? (
                            <CheckCircle className="h-6 w-6 text-success" />
                          ) : (
                            <Clock className="h-6 w-6 text-warning" />
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display font-bold">{notif.title}</span>
                            <Badge variant={notif.status === "enviada" ? "default" : "secondary"} className="text-[10px]">
                              {notif.status === "enviada" ? "Enviada" : "Rascunho"}
                            </Badge>
                            <Badge variant="outline" className="text-[10px]">{channelLabels[notif.channel]}</Badge>
                            <Badge variant="outline" className="text-[10px]">
                              <Users className="h-3 w-3 mr-1" />{audienceLabels[notif.targetAudience]}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{notif.message}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(notif.sentAt).toLocaleString("pt-BR")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {notif.status === "rascunho" && (
                          <Button size="sm" onClick={() => { sendNotification(notif.id); toast({ title: "Campanha enviada!" }); }}>
                            <Send className="mr-1 h-3 w-3" />Enviar
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => removeNotification(notif.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
