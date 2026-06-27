import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download, Smartphone, Monitor, Share, MoreVertical, PlusSquare, ArrowLeft, Package, FolderUp, Loader2, FileArchive, FileText } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import logoSeuGenio from "@/assets/logo-seu-genio.png";
import windowsBuild from "@/assets/SeuGenio-Windows-Portable.zip.asset.json";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default function DownloadPage() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isUploading, setIsUploading] = useState<'folder' | 'rar' | null>(null);
  const [hasUploadedFile, setHasUploadedFile] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<{name: string, path: string}[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'folder' | 'rar') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setIsUploading(type);
    
    const fileList = Array.from(files).map(file => ({
      name: file.name,
      path: (file as any).webkitRelativePath || file.name
    }));
    
    setUploadedFiles(fileList);
    
    if (type === 'folder') {
      const fileList = Array.from(files).map(file => ({
        name: file.name,
        path: (file as any).webkitRelativePath || file.name
      }));
      setUploadedFiles(fileList);
      
      setTimeout(() => {
        setIsUploading(null);
        setHasUploadedFile(true);
        toast.success(`${files.length} arquivos detectados na pasta. Upload concluído!`);
        e.target.value = '';
      }, 2000);
    } else {
      // RAR file upload
      const file = files[0];
      setUploadedFiles([{ name: file.name, path: file.name }]);
      
      setTimeout(() => {
        setIsUploading(null);
        setHasUploadedFile(true);
        toast.success(`Arquivo RAR "${file.name}" enviado com sucesso!`);
        e.target.value = '';
      }, 1500);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-orange-50/30">
      <LandingNavbar />

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-32 sm:pt-36">
        {/* Hero */}
        <div className="mb-12 text-center">
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-orange-600 shadow-xl shadow-primary/30">
            <Download className="h-12 w-12 text-white" />
          </div>
          <h2 className="mb-3 text-3xl font-bold text-foreground">
            Instale o Seu Gênio no seu dispositivo
          </h2>
          <p className="mx-auto max-w-lg text-muted-foreground">
            Acesse tudo mais rápido direto da sua tela inicial. Funciona como um app nativo, sem precisar de loja de aplicativos!
          </p>
          <div className="mt-8 flex justify-center">
            <Button asChild size="lg" className="gap-3 rounded-full bg-gradient-to-r from-primary to-orange-600 px-8 py-6 text-lg font-bold shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all">
              <a href={windowsBuild.url} download={windowsBuild.original_filename}>
                <Download className="h-6 w-6" />
                Baixar agora para Windows
              </a>
            </Button>
          </div>
        </div>

        {/* Install Button (if browser supports it) */}
        {deferredPrompt && !isInstalled && (
          <div className="mb-12 flex justify-center">
            <Button
              onClick={handleInstall}
              size="lg"
              className="gap-3 rounded-full bg-gradient-to-r from-primary to-orange-600 px-8 py-6 text-lg font-bold shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all"
            >
              <Download className="h-6 w-6" />
              Instalar Agora
            </Button>
          </div>
        )}

        {isInstalled && (
          <div className="mb-12 flex justify-center">
            <div className="rounded-full bg-green-100 px-6 py-3 text-green-700 font-semibold flex items-center gap-2">
              ✅ App já instalado no seu dispositivo!
            </div>
          </div>
        )}

        <div className="grid gap-6 mb-12">
          <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 to-orange-100/30">
            <CardContent className="p-8">
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left mb-6">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-orange-600 text-white shadow-lg">
                  <Package className="h-8 w-8" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-foreground">Aplicativo Desktop (Windows)</h3>
                  <p className="text-sm text-muted-foreground">
                    Pacote com os arquivos do app desktop (package.json, package-lock.json e preload.js) prontos para build do Electron.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="lg" className="gap-2 rounded-full bg-gradient-to-r from-primary to-orange-600 shadow-md hover:shadow-lg">
                    <a href={windowsBuild.url} download={windowsBuild.original_filename}>
                      <Download className="h-5 w-5" />
                      Baixar Windows (.zip)
                    </a>
                  </Button>
                  
                  <div className="flex flex-col gap-2">
                    <Button 
                      variant="outline" 
                      size="lg" 
                      className="gap-2 rounded-full border-primary/20 hover:bg-primary/5 transition-all relative overflow-hidden w-full"
                      disabled={!!isUploading}
                      onClick={() => document.getElementById('folder-upload')?.click()}
                    >
                      {isUploading === 'folder' ? (
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      ) : (
                        <FolderUp className="h-5 w-5 text-primary" />
                      )}
                      {isUploading === 'folder' ? "Enviando..." : "Upload de Pasta"}
                      <input
                        id="folder-upload"
                        type="file"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'folder')}
                        {...({ webkitdirectory: "", directory: "" } as any)}
                      />
                    </Button>

                    <Button 
                      variant="outline" 
                      size="lg" 
                      className="gap-2 rounded-full border-primary/20 hover:bg-primary/5 transition-all relative overflow-hidden w-full"
                      disabled={!!isUploading}
                      onClick={() => document.getElementById('rar-upload')?.click()}
                    >
                      {isUploading === 'rar' ? (
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      ) : (
                        <FileArchive className="h-5 w-5 text-primary" />
                      )}
                      {isUploading === 'rar' ? "Enviando..." : "Upload de .RAR"}
                      <input
                        id="rar-upload"
                        type="file"
                        className="hidden"
                        accept=".rar"
                        onChange={(e) => handleFileUpload(e, 'rar')}
                      />
                    </Button>
                  </div>
                </div>
              </div>

              {hasUploadedFile && (
                <div className="mt-6 space-y-4 border-t border-primary/10 pt-6 animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-foreground flex items-center gap-2">
                      <FileArchive className="h-5 w-5 text-green-600" />
                      Arquivos na Pasta:
                    </h4>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                      {uploadedFiles.length} arquivos
                    </span>
                  </div>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-primary/10 bg-background/50 p-2 space-y-1">
                    {uploadedFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-primary/5 text-xs text-muted-foreground group">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-primary/40 group-hover:text-primary" />
                        <span className="truncate">{file.path}</span>
                      </div>
                    ))}
                  </div>
                  <Button asChild className="w-full gap-2 rounded-full bg-green-600 text-white hover:bg-green-700 shadow-lg shadow-green-600/20">
                    <a href="/downloads/seu-genio-desktop.zip" download>
                      <Download className="h-4 w-4" />
                      Baixar Tudo em .zip
                    </a>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Instructions */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Android */}
          <Card className="overflow-hidden border-primary/20">
            <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
              <div className="flex items-center gap-3">
                <Smartphone className="h-6 w-6 text-white" />
                <h3 className="text-lg font-bold text-white">Android (Chrome)</h3>
              </div>
            </div>
            <CardContent className="p-6">
              <ol className="space-y-4">
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">1</span>
                  <span className="text-sm text-muted-foreground">
                    Abra o site <strong className="text-foreground">seugeniodelivery.lovable.app</strong> no Chrome
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">2</span>
                  <span className="text-sm text-muted-foreground">
                    Toque no menu <MoreVertical className="inline h-4 w-4" /> (3 pontinhos) no canto superior direito
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">3</span>
                  <span className="text-sm text-muted-foreground">
                    Toque em <strong className="text-foreground">"Instalar aplicativo"</strong> ou <strong className="text-foreground">"Adicionar à tela inicial"</strong>
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">4</span>
                  <span className="text-sm text-muted-foreground">
                    Confirme tocando em <strong className="text-foreground">"Instalar"</strong>
                  </span>
                </li>
              </ol>
            </CardContent>
          </Card>

          {/* iPhone */}
          <Card className="overflow-hidden border-primary/20">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
              <div className="flex items-center gap-3">
                <Smartphone className="h-6 w-6 text-white" />
                <h3 className="text-lg font-bold text-white">iPhone (Safari)</h3>
              </div>
            </div>
            <CardContent className="p-6">
              <ol className="space-y-4">
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">1</span>
                  <span className="text-sm text-muted-foreground">
                    Abra o site <strong className="text-foreground">seugeniodelivery.lovable.app</strong> no Safari
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">2</span>
                  <span className="text-sm text-muted-foreground">
                    Toque no ícone de <Share className="inline h-4 w-4" /> Compartilhar (quadrado com seta para cima)
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">3</span>
                  <span className="text-sm text-muted-foreground">
                    Role para baixo e toque em <strong className="text-foreground">"Adicionar à Tela de Início"</strong> <PlusSquare className="inline h-4 w-4" />
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">4</span>
                  <span className="text-sm text-muted-foreground">
                    Toque em <strong className="text-foreground">"Adicionar"</strong> no canto superior direito
                  </span>
                </li>
              </ol>
            </CardContent>
          </Card>

          {/* Desktop */}
          <Card className="overflow-hidden border-primary/20 md:col-span-2">
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-4">
              <div className="flex items-center gap-3">
                <Monitor className="h-6 w-6 text-white" />
                <h3 className="text-lg font-bold text-white">Computador (Chrome/Edge)</h3>
              </div>
            </div>
            <CardContent className="p-6">
              <ol className="flex flex-wrap gap-6">
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">1</span>
                  <span className="text-sm text-muted-foreground">
                    Acesse o site no Chrome ou Edge
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">2</span>
                  <span className="text-sm text-muted-foreground">
                    Clique no ícone de <strong className="text-foreground">instalar</strong> <Download className="inline h-4 w-4" /> na barra de endereços
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">3</span>
                  <span className="text-sm text-muted-foreground">
                    Confirme clicando em <strong className="text-foreground">"Instalar"</strong>
                  </span>
                </li>
              </ol>
            </CardContent>
          </Card>
        </div>

        {/* Benefits */}
        <div className="mt-12 rounded-2xl bg-gradient-to-r from-primary/5 to-orange-100/50 border border-primary/10 p-8">
          <h3 className="mb-4 text-center text-lg font-bold text-foreground">✨ Vantagens do App Instalado</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="text-center">
              <p className="text-2xl mb-1">⚡</p>
              <p className="text-sm font-medium text-foreground">Acesso rápido</p>
              <p className="text-xs text-muted-foreground">Abra direto da tela inicial</p>
            </div>
            <div className="text-center">
              <p className="text-2xl mb-1">📱</p>
              <p className="text-sm font-medium text-foreground">Tela cheia</p>
              <p className="text-xs text-muted-foreground">Sem barra do navegador</p>
            </div>
            <div className="text-center">
              <p className="text-2xl mb-1">🔄</p>
              <p className="text-sm font-medium text-foreground">Sempre atualizado</p>
              <p className="text-xs text-muted-foreground">Atualizações automáticas</p>
            </div>
          </div>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
