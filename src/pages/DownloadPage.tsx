import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileArchive, FolderOpen, MousePointerClick, ShieldCheck, AppWindow, CheckCircle2, XCircle, Loader2, Copy } from "lucide-react";
import windowsBuild from "@/assets/SeuGenio-Windows-Portable.zip.asset.json";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

// SHA-256 do ZIP publicado — atualizar sempre que um novo build for enviado
const EXPECTED_SHA256 = "0b06beff5e6a3fdb1620a8b1f2e994c6aea2c698f23b033cea3e12642be14923";

const logoSeuGenio = "/logo-seu-genio.png";
// TODO: substituir pelo asset .exe assim que o instalador for enviado
const windowsInstaller = windowsBuild;

export default function DownloadPage() {
  const sizeMb = (windowsBuild.size / 1024 / 1024).toFixed(1);
  // Assets só existem na infra da Lovable — força host absoluto para funcionar em qualquer deploy (Vercel, domínio próprio, etc.)
  const ASSET_HOST = "https://seugeniodelivery.lovable.app";
  const zipUrl = `${ASSET_HOST}${windowsBuild.url}`;
  const installerUrl = `${ASSET_HOST}${windowsInstaller.url}`;

  const [verifying, setVerifying] = useState(false);
  const [verifyProgress, setVerifyProgress] = useState(0);
  const [verifyResult, setVerifyResult] = useState<
    { ok: true; hash: string } | { ok: false; hash: string } | null
  >(null);

  async function handleVerifyFile(file: File) {
    setVerifying(true);
    setVerifyResult(null);
    setVerifyProgress(0);
    try {
      // Lê o arquivo em chunks para reportar progresso e não travar em arquivos grandes
      const reader = file.stream().getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.byteLength;
        setVerifyProgress(Math.min(99, Math.round((received / file.size) * 100)));
      }
      const blob = new Blob(chunks as BlobPart[]);
      const buf = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buf);
      const hash = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setVerifyProgress(100);
      const ok = hash.toLowerCase() === EXPECTED_SHA256.toLowerCase();
      setVerifyResult({ ok, hash } as { ok: true; hash: string } | { ok: false; hash: string });
      toast({
        title: ok ? "Arquivo íntegro ✅" : "Arquivo corrompido ❌",
        description: ok
          ? "O SHA-256 confere com a versão publicada."
          : "O hash não confere. Baixe novamente.",
        variant: ok ? "default" : "destructive",
      });
    } catch (err) {
      console.error("Erro ao verificar checksum:", err);
      toast({
        title: "Erro ao verificar",
        description: "Não foi possível calcular o checksum do arquivo.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
    }
  }

  function copyExpectedHash() {
    navigator.clipboard.writeText(EXPECTED_SHA256).then(() => {
      toast({ title: "SHA-256 copiado" });
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-orange-50/30">
      <LandingNavbar />

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-32 sm:pt-36">
        {/* Hero */}
        <div className="mb-10 flex flex-col items-center text-center">
          <img
            src={logoSeuGenio}
            alt="Seu Gênio"
            className="mb-6 h-auto w-full max-w-[140px] object-contain drop-shadow-xl sm:max-w-[180px] lg:max-w-[200px]"
          />
          <h1 className="mb-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Baixar Seu Gênio para Windows
          </h1>
          <p className="mx-auto max-w-xl text-base text-muted-foreground">
            Escolha abaixo o instalador ou a versão portátil. Ambos contêm o executável para Windows.
          </p>

          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Button
              asChild
              size="lg"
              className="gap-3 rounded-full bg-gradient-to-r from-primary to-orange-600 px-8 py-7 text-lg font-bold shadow-xl shadow-primary/30 hover:scale-[1.02] hover:shadow-2xl hover:shadow-primary/40 transition-all"
            >
              <a href={installerUrl} download={windowsInstaller.original_filename}>
                <AppWindow className="h-6 w-6" />
                Baixar Instalador (.exe)
              </a>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className="gap-3 rounded-full px-8 py-7 text-lg font-bold hover:scale-[1.02] transition-all"
            >
              <a href={zipUrl} download={windowsBuild.original_filename}>
                <FileArchive className="h-6 w-6" />
                Baixar Portátil (.zip)
              </a>
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {windowsBuild.original_filename} • {sizeMb} MB
          </p>
        </div>

        {/* Instruções */}
        <Card className="border-primary/20 bg-white/70 backdrop-blur-sm">
          <CardContent className="p-8">
            <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-foreground">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Como encontrar e abrir o arquivo .exe
            </h2>

            <ol className="space-y-5">
              <li className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">1</span>
                <div>
                <p className="font-semibold text-foreground flex items-center gap-2">
                    <FileArchive className="h-4 w-4 text-primary" /> Baixe o arquivo ZIP
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Clique no botão acima. O download começará na pasta <strong>Downloads</strong> do seu computador.
                  </p>
                </div>
              </li>

              <li className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">2</span>
                <div>
                  <p className="font-semibold text-foreground flex items-center gap-2">
                    <FileArchive className="h-4 w-4 text-primary" /> Extraia o ZIP
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Clique com o botão direito em <code className="rounded bg-muted px-1.5 py-0.5 text-xs">SeuGenio-Windows-Portable.zip</code> e selecione <strong>"Extrair tudo..."</strong>.
                  </p>
                </div>
              </li>

              <li className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">3</span>
                <div>
                  <p className="font-semibold text-foreground flex items-center gap-2">
                    <FolderOpen className="h-4 w-4 text-primary" /> Abra a pasta extraída
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Entre na pasta <code className="rounded bg-muted px-1.5 py-0.5 text-xs">SeuGenio-win32-x64</code>.
                  </p>
                </div>
              </li>

              <li className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">4</span>
                <div>
                  <p className="font-semibold text-foreground flex items-center gap-2">
                    <MousePointerClick className="h-4 w-4 text-primary" /> Execute o SeuGenio.exe
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Dê dois cliques em <code className="rounded bg-muted px-1.5 py-0.5 text-xs">SeuGenio.exe</code>. Se o Windows exibir um aviso de proteção, clique em <strong>"Mais informações"</strong> e depois em <strong>"Executar assim mesmo"</strong>.
                  </p>
                </div>
              </li>

              <li className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">5</span>
                <div>
                  <p className="font-semibold text-foreground">Crie um atalho (opcional)</p>
                  <p className="text-sm text-muted-foreground">
                    Clique com o botão direito em <code className="rounded bg-muted px-1.5 py-0.5 text-xs">SeuGenio.exe</code> e escolha <strong>"Enviar para → Área de trabalho"</strong> para abrir mais rápido no futuro.
                  </p>
                </div>
              </li>
            </ol>
          </CardContent>
        </Card>

        {/* Verificação de integridade (checksum SHA-256) */}
        <Card className="mt-6 border-primary/20 bg-white/70 backdrop-blur-sm">
          <CardContent className="p-8">
            <h2 className="mb-2 flex items-center gap-2 text-xl font-bold text-foreground">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Verificar integridade do arquivo (opcional)
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Após o download, selecione o arquivo <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.zip</code> abaixo para conferir se ele não foi corrompido no caminho. O cálculo é feito 100% no seu navegador.
            </p>

            <div className="mb-4 rounded-lg border border-border/60 bg-muted/40 p-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                SHA-256 esperado
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 break-all font-mono text-xs text-foreground">
                  {EXPECTED_SHA256}
                </code>
                <Button size="sm" variant="ghost" onClick={copyExpectedHash} className="shrink-0">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <label
              htmlFor="checksum-file"
              className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 px-6 py-8 text-center transition hover:border-primary/50 hover:bg-primary/10"
            >
              <FileArchive className="mb-2 h-8 w-8 text-primary" />
              <span className="text-sm font-semibold text-foreground">
                Selecionar arquivo .zip baixado
              </span>
              <span className="mt-1 text-xs text-muted-foreground">
                O arquivo não sai do seu computador
              </span>
              <input
                id="checksum-file"
                type="file"
                accept=".zip,application/zip"
                className="hidden"
                disabled={verifying}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleVerifyFile(f);
                  e.target.value = "";
                }}
              />
            </label>

            {verifying && (
              <div className="mt-4 flex items-center gap-3 rounded-lg bg-muted/50 p-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-semibold">Calculando SHA-256...</p>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${verifyProgress}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs font-mono text-muted-foreground">{verifyProgress}%</span>
              </div>
            )}

            {verifyResult && !verifying && (
              <div
                className={`mt-4 rounded-lg border p-4 ${
                  verifyResult.ok
                    ? "border-green-500/30 bg-green-500/10"
                    : "border-destructive/40 bg-destructive/10"
                }`}
              >
                <div className="flex items-start gap-3">
                  {verifyResult.ok ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-destructive" />
                  )}
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">
                      {verifyResult.ok
                        ? "Arquivo íntegro — pode instalar com segurança"
                        : "Arquivo corrompido — baixe novamente"}
                    </p>
                    <p className="mt-1 text-xs font-mono break-all text-muted-foreground">
                      {verifyResult.hash}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <LandingFooter />
      <WhatsAppFab />
    </div>
  );
}