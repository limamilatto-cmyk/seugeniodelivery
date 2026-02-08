import { useState } from "react";
import { usePhase4 } from "@/contexts/Phase4Context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Send, Image, Bell, Megaphone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { BannerPosition } from "@/types/delivery";

export default function MarketingPage() {
  const { banners, addBanner, updateBanner, removeBanner, notifications, addNotification, sendNotification, removeNotification } = usePhase4();
  const { toast } = useToast();
  const [bannerOpen, setBannerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    title: "", description: "", position: "topo" as BannerPosition, linkUrl: "", startDate: new Date().toISOString().split("T")[0],
  });
  const [notifForm, setNotifForm] = useState({
    title: "", message: "", targetAudience: "todos" as "todos" | "clientes_ativos" | "inativos", channel: "whatsapp" as "push" | "whatsapp" | "email",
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

  const positionLabels: Record<BannerPosition, string> = { topo: "Topo da Loja", cardapio: "Cardápio", checkout: "Checkout" };
  const channelLabels = { push: "Push", whatsapp: "WhatsApp", email: "E-mail" };
  const audienceLabels = { todos: "Todos", clientes_ativos: "Clientes Ativos", inativos: "Inativos" };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">📢 Marketing</h1>
        <p className="text-muted-foreground">Promoções, banners e notificações</p>
      </div>

      <Tabs defaultValue="banners">
        <TabsList>
          <TabsTrigger value="banners"><Image className="mr-2 h-4 w-4" />Banners</TabsTrigger>
          <TabsTrigger value="notificacoes"><Bell className="mr-2 h-4 w-4" />Notificações</TabsTrigger>
        </TabsList>

        <TabsContent value="banners" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Dialog open={bannerOpen} onOpenChange={setBannerOpen}>
              <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />Novo Banner</Button></DialogTrigger>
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

          <div className="grid gap-4">
            {banners.map((banner) => (
              <Card key={banner.id} className={!banner.active ? "opacity-60" : ""}>
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                      <Megaphone className="h-6 w-6 text-accent" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold">{banner.title}</span>
                        <Badge variant="outline">{positionLabels[banner.position]}</Badge>
                      </div>
                      {banner.description && <p className="text-sm text-muted-foreground">{banner.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch checked={banner.active} onCheckedChange={(v) => updateBanner(banner.id, { active: v })} />
                    <Button variant="ghost" size="icon" onClick={() => removeBanner(banner.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {banners.length === 0 && <p className="text-center py-8 text-muted-foreground">Nenhum banner criado</p>}
          </div>
        </TabsContent>

        <TabsContent value="notificacoes" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
              <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />Nova Notificação</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Criar Notificação</DialogTitle></DialogHeader>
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

          <div className="grid gap-4">
            {notifications.map((notif) => (
              <Card key={notif.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-info/10">
                      <Bell className="h-6 w-6 text-info" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold">{notif.title}</span>
                        <Badge variant={notif.status === "enviada" ? "default" : "secondary"}>{notif.status === "enviada" ? "Enviada" : "Rascunho"}</Badge>
                        <Badge variant="outline">{channelLabels[notif.channel]}</Badge>
                        <Badge variant="outline">{audienceLabels[notif.targetAudience]}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{notif.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(notif.sentAt).toLocaleString("pt-BR")}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {notif.status === "rascunho" && (
                      <Button size="sm" onClick={() => { sendNotification(notif.id); toast({ title: "Notificação enviada!" }); }}>
                        <Send className="mr-1 h-3 w-3" />Enviar
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => removeNotification(notif.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {notifications.length === 0 && <p className="text-center py-8 text-muted-foreground">Nenhuma notificação</p>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
