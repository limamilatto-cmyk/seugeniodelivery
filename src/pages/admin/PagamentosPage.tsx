import { useState, useEffect, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { usePaymentMethods } from "@/hooks/usePaymentMethods";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, CreditCard, QrCode, Key, Upload, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";

export default function PagamentosPage() {
  const { store } = useOutletContext<{ store: CurrentStore | null }>();
  const { toast } = useToast();
  const { methods, loading, toggleMethod, updateFee, addMethod, removeMethod } =
    usePaymentMethods();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [newMethod, setNewMethod] = useState("");
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("💳");

  // PIX config
  const [pixKey, setPixKey] = useState("");
  const [pixQrcodeUrl, setPixQrcodeUrl] = useState<string | null>(null);
  const [savingPix, setSavingPix] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const qrInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (store) {
      setPixKey((store as any).pix_key || "");
      setPixQrcodeUrl((store as any).pix_qrcode_url || null);
    }
  }, [store]);

  const handleSavePix = async () => {
    if (!store) return;
    setSavingPix(true);
    const { error } = await supabase
      .from("stores")
      .update({ pix_key: pixKey || null, pix_qrcode_url: pixQrcodeUrl } as any)
      .eq("id", store.id);
    setSavingPix(false);
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "✅ Configuração PIX salva!" });
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !store) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Erro", description: "Selecione uma imagem.", variant: "destructive" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Erro", description: "Máximo 2MB.", variant: "destructive" });
      return;
    }
    setUploadingQr(true);
    const ext = file.name.split(".").pop();
    const filePath = `pix-qrcode/${store.id}/qrcode.${ext}`;
    await supabase.storage.from("product-images").remove([filePath]);
    const { error: upErr } = await supabase.storage.from("product-images").upload(filePath, file, { upsert: true });
    if (upErr) {
      toast({ title: "Erro ao enviar", description: upErr.message, variant: "destructive" });
      setUploadingQr(false);
      return;
    }
    const { data: pub } = supabase.storage.from("product-images").getPublicUrl(filePath);
    setPixQrcodeUrl(pub.publicUrl);
    setUploadingQr(false);
    toast({ title: "QR Code enviado! Clique em Salvar para confirmar." });
  };

  const handleAdd = async () => {
    if (!newMethod.trim() || !newName.trim()) return;
    await addMethod(newMethod.trim().toLowerCase(), newName.trim(), newIcon);
    setNewMethod("");
    setNewName("");
    setNewIcon("💳");
    setDialogOpen(false);
  };

  const enabledCount = methods.filter((m) => m.enabled).length;
  const hasPixMethod = methods.some((m) => m.method === "pix" && m.enabled);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Pagamentos</h1>
          <p className="text-muted-foreground">Configure as formas de pagamento aceitas</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Pagamentos</h1>
          <p className="text-muted-foreground">Configure as formas de pagamento aceitas</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="gap-1.5">
            <CreditCard className="h-3.5 w-3.5" />
            {enabledCount} ativo{enabledCount !== 1 ? "s" : ""}
          </Badge>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Novo método
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Adicionar método de pagamento</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Identificador (ex: vale_refeicao)</Label>
                  <Input
                    placeholder="vale_refeicao"
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value)}
                    maxLength={50}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nome exibido</Label>
                  <Input
                    placeholder="Vale Refeição"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    maxLength={100}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Ícone (emoji)</Label>
                  <Input
                    placeholder="💳"
                    value={newIcon}
                    onChange={(e) => setNewIcon(e.target.value)}
                    maxLength={4}
                    className="w-20 text-center text-xl"
                  />
                </div>
                <Button onClick={handleAdd} disabled={!newMethod.trim() || !newName.trim()} className="w-full">
                  Adicionar
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {methods.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <CreditCard className="mx-auto h-12 w-12 mb-4 opacity-30" />
            <p>Nenhum método de pagamento configurado.</p>
            <p className="text-sm mt-1">Clique em "Novo método" para começar.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {methods.map((pm) => (
            <Card key={pm.id} className={`transition-opacity ${!pm.enabled ? "opacity-60" : ""}`}>
              <CardHeader className="pb-3">
                <CardTitle className="font-display flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{pm.icon}</span>
                    <span className="text-lg">{pm.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={pm.enabled}
                      onCheckedChange={() => toggleMethod(pm.id, pm.enabled)}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => removeMethod(pm.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Taxa (%)</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={pm.fee}
                    onChange={(e) => updateFee(pm.id, parseFloat(e.target.value) || 0)}
                    className="mt-1 w-32"
                    disabled={!pm.enabled}
                  />
                </div>
                {pm.enabled && (
                  <p className="text-xs text-muted-foreground mt-2">
                    {pm.fee > 0
                      ? `Taxa de ${pm.fee}% será aplicada em cada transação`
                      : "Sem taxa adicional"}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* PIX Configuration */}
      {hasPixMethod && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2 text-lg">
              <QrCode className="h-5 w-5 text-primary" />
              Configuração PIX
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Configure sua chave PIX e QR Code. Quando o cliente selecionar PIX no checkout, essas informações aparecerão automaticamente.
            </p>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Key className="h-3.5 w-3.5" /> Chave PIX
              </Label>
              <Input
                placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
                maxLength={100}
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <QrCode className="h-3.5 w-3.5" /> QR Code PIX
              </Label>
              <div className="flex items-start gap-4">
                <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/50 overflow-hidden">
                  {pixQrcodeUrl ? (
                    <img src={pixQrcodeUrl} alt="QR Code PIX" className="h-full w-full object-contain" />
                  ) : (
                    <QrCode className="h-10 w-10 text-muted-foreground/30" />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <input
                    ref={qrInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleQrUpload}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => qrInputRef.current?.click()}
                    disabled={uploadingQr}
                  >
                    {uploadingQr ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                    {pixQrcodeUrl ? "Trocar QR Code" : "Enviar QR Code"}
                  </Button>
                  {pixQrcodeUrl && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setPixQrcodeUrl(null)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" /> Remover
                    </Button>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    Envie a imagem do seu QR Code PIX (até 2MB)
                  </p>
                </div>
              </div>
            </div>

            <Button onClick={handleSavePix} disabled={savingPix} className="w-full">
              {savingPix ? "Salvando..." : "Salvar Configuração PIX"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
