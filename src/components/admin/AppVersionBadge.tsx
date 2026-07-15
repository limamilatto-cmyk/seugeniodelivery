import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, Download, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type UpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "not-available"
  | "downloading"
  | "downloaded"
  | "error";

declare global {
  interface Window {
    electronAPI?: {
      isElectron?: boolean;
      getAppVersion?: () => Promise<string>;
      checkForUpdates?: () => Promise<{ success: boolean; version?: string; error?: string }>;
      installUpdateNow?: () => Promise<{ success: boolean; error?: string }>;
      onUpdateStatus?: (cb: (payload: { status: UpdateStatus; version?: string; percent?: number; error?: string }) => void) => () => void;
    };
  }
}

export function AppVersionBadge() {
  const { toast } = useToast();
  const isElectron = typeof window !== "undefined" && !!window.electronAPI?.isElectron;
  const [version, setVersion] = useState<string>("");
  const [status, setStatus] = useState<UpdateStatus>("idle");
  const [newVersion, setNewVersion] = useState<string>("");
  const [percent, setPercent] = useState<number>(0);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!isElectron) return;
    window.electronAPI?.getAppVersion?.().then((v) => setVersion(v || ""));
    const off = window.electronAPI?.onUpdateStatus?.((payload) => {
      setStatus(payload.status);
      if (payload.version) setNewVersion(payload.version);
      if (typeof payload.percent === "number") setPercent(payload.percent);
      if (payload.status === "available") {
        toast({ title: "Nova versão disponível", description: `Baixando ${payload.version || ""}...` });
      }
      if (payload.status === "downloaded") {
        toast({ title: "Atualização pronta!", description: "O app vai reiniciar em instantes." });
      }
      if (payload.status === "error") {
        toast({ title: "Erro ao atualizar", description: payload.error || "Tente novamente.", variant: "destructive" });
      }
    });
    return () => { off && off(); };
  }, [isElectron, toast]);

  if (!isElectron) return null;

  const handleCheck = async () => {
    setChecking(true);
    const res = await window.electronAPI?.checkForUpdates?.();
    setChecking(false);
    if (!res?.success) {
      toast({ title: "Não foi possível verificar", description: res?.error || "Tente novamente mais tarde.", variant: "destructive" });
      return;
    }
    if (status === "not-available" || (!res.version)) {
      toast({ title: "Tudo em dia!", description: `Você já está na versão ${version}.` });
    }
  };

  const handleInstall = async () => {
    await window.electronAPI?.installUpdateNow?.();
  };

  const isUpdateReady = status === "downloaded";
  const isDownloading = status === "downloading" || status === "available";

  return (
    <div className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 ring-1 ring-slate-800 shadow-sm">
      <span className="text-[11px] font-medium text-slate-400">
        v{version || "?"}
      </span>
      {isUpdateReady ? (
        <Button
          size="sm"
          onClick={handleInstall}
          className="h-6 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] px-3 gap-1"
        >
          <Download className="h-3 w-3" />
          Instalar {newVersion}
        </Button>
      ) : isDownloading ? (
        <span className="text-[11px] font-medium text-amber-400 flex items-center gap-1">
          <RefreshCw className="h-3 w-3 animate-spin" />
          Baixando {percent}%
        </span>
      ) : (
        <Button
          size="sm"
          variant="ghost"
          onClick={handleCheck}
          disabled={checking}
          className="h-6 rounded-full text-slate-300 hover:text-white hover:bg-white/10 text-[11px] px-2 gap-1"
          title="Verificar atualizações"
        >
          {checking ? (
            <RefreshCw className="h-3 w-3 animate-spin" />
          ) : status === "not-available" ? (
            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
          ) : (
            <RefreshCw className="h-3 w-3" />
          )}
          Verificar
        </Button>
      )}
    </div>
  );
}