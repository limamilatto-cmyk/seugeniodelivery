import { useState, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { usePhase4 } from "@/contexts/Phase4Context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Store, Clock, MapPin, Phone, DollarSign, Users, Bell, Shield, Link2, Copy, Check, ExternalLink, Upload, ImageIcon, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { CurrentStore } from "@/hooks/useCurrentStore";

export default function ConfiguracoesPage() {
  const { store } = useOutletContext<{ store: CurrentStore }>();
  const { storeSettings, updateStoreSettings } = usePhase4();
  const { toast } = useToast();
  const [form, setForm] = useState(storeSettings);
  const [copied, setCopied] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(store?.logo_url || null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notifConfig, setNotifConfig] = useState({
    newOrder: true,
    orderReady: true,
    lowStock: true,
    newReview: false,
  });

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

    // Remove old logo if exists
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

  const handleSave = () => {
    updateStoreSettings(form);
    toast({ title: "Configurações salvas com sucesso!" });
  };

  const storeUrl = store ? `${window.location.origin}/${store.slug}` : "";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(storeUrl);
    setCopied(true);
    toast({ title: "Link copiado!" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">⚙️ Configurações</h1>
        <p className="text-muted-foreground">Dados da loja, notificações e permissões</p>
      </div>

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
            {/* Preview */}
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-muted-foreground/30 bg-muted/50 overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo da loja" className="h-full w-full object-cover rounded-xl" />
              ) : (
                <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
              )}
            </div>
            {/* Actions */}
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
              <Label className="flex items-center gap-1"><Phone className="h-3 w-3" />Telefone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><MapPin className="h-3 w-3" />Endereço</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Clock className="h-3 w-3" />Horário de Funcionamento</Label>
              <Input value={form.openingHours} onChange={(e) => setForm({ ...form, openingHours: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><Clock className="h-3 w-3" />Tempo Estimado de Preparo</Label>
              <Input value={form.estimatedPrepTime} onChange={(e) => setForm({ ...form, estimatedPrepTime: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-1"><DollarSign className="h-3 w-3" />Pedido Mínimo (R$)</Label>
              <Input type="number" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} />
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
                <Switch checked={form.deliveryActive} onCheckedChange={(v) => setForm({ ...form, deliveryActive: v })} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium">Retirada no Local</p>
                  <p className="text-sm text-muted-foreground">Aceitar pedidos para retirada</p>
                </div>
                <Switch checked={form.pickupActive} onCheckedChange={(v) => setForm({ ...form, pickupActive: v })} />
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
        <Button size="lg" onClick={handleSave}>Salvar Configurações</Button>
      </div>
    </div>
  );
}
