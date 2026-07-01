import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileArchive, FolderOpen, MousePointerClick, ShieldCheck, AppWindow } from "lucide-react";
import windowsBuild from "@/assets/SeuGenio-Windows-Portable.zip.asset.json";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { WhatsAppFab } from "@/components/WhatsAppFab";

const logoSeuGenio = "/logo-seu-genio.png";
// TODO: substituir pelo asset .exe assim que o instalador for enviado
const windowsInstaller = windowsBuild;

export default function DownloadPage() {
  const sizeMb = (windowsBuild.size / 1024 / 1024).toFixed(1);
  // Assets só existem na infra da Lovable — força host absoluto para funcionar em qualquer deploy (Vercel, domínio próprio, etc.)
  const ASSET_HOST = "https://seugeniodelivery.lovable.app";
  const zipUrl = `${ASSET_HOST}${windowsBuild.url}`;
  const installerUrl = `${ASSET_HOST}${windowsInstaller.url}`;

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
      </main>

      <LandingFooter />
      <WhatsAppFab />
    </div>
  );
}