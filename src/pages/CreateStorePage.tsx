import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Store, Link, AlertCircle, Check } from "lucide-react";

export default function CreateStorePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);

  // Auto-generate slug from name
  useEffect(() => {
    const generated = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 40);
    setSlug(generated);
    setSlugAvailable(null);
  }, [name]);

  // Check slug availability
  useEffect(() => {
    if (!slug || slug.length < 3) {
      setSlugAvailable(null);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingSlug(true);
      const { data } = await supabase
        .from("stores")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      setSlugAvailable(!data);
      setCheckingSlug(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Nome da loja é obrigatório.");
      return;
    }
    if (!slug || slug.length < 3) {
      setError("O link deve ter no mínimo 3 caracteres.");
      return;
    }
    if (slugAvailable === false) {
      setError("Este link já está em uso. Escolha outro.");
      return;
    }

    // Reserved slugs
    const reserved = ["admin", "auth", "checkout", "api", "app", "login", "signup", "criar-loja"];
    if (reserved.includes(slug)) {
      setError("Este link é reservado. Escolha outro nome.");
      return;
    }

    setLoading(true);
    try {
      const { error: insertError } = await supabase.from("stores").insert({
        owner_id: user!.id,
        slug,
        name: name.trim(),
        description: description.trim() || null,
        phone: phone.trim() || null,
      });

      if (insertError) {
        if (insertError.message.includes("duplicate")) {
          setError("Este link já está em uso.");
        } else {
          setError(insertError.message);
        }
        return;
      }

      navigate("/admin", { replace: true });
    } catch {
      setError("Erro ao criar loja. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Store className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="font-display text-2xl">Criar sua Loja</CardTitle>
          <CardDescription>
            Configure as informações básicas do seu cardápio online
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="storeName">Nome da loja *</Label>
              <Input
                id="storeName"
                placeholder="Ex: Pizzaria Sabor a Lenha"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">Link do cardápio *</Label>
              <div className="relative">
                <Link className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="slug"
                  placeholder="pizzariasaboralenha"
                  value={slug}
                  onChange={(e) => {
                    const v = e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]/g, "");
                    setSlug(v);
                    setSlugAvailable(null);
                  }}
                  className="pl-10"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Seu cardápio ficará em:{" "}
                <span className="font-medium text-foreground">seusite.com/{slug || "..."}</span>
              </p>
              {checkingSlug && (
                <p className="text-xs text-muted-foreground">Verificando disponibilidade...</p>
              )}
              {!checkingSlug && slugAvailable === true && slug.length >= 3 && (
                <p className="flex items-center gap-1 text-xs text-success">
                  <Check className="h-3 w-3" /> Link disponível!
                </p>
              )}
              {!checkingSlug && slugAvailable === false && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" /> Link já em uso
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                placeholder="Conte sobre seu negócio..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Telefone / WhatsApp</Label>
              <Input
                id="phone"
                placeholder="(11) 99999-9999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading || slugAvailable === false}>
              {loading ? "Criando..." : "Criar Loja"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
