import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Volume2 } from "lucide-react";
import {
  installAudioUnlockListeners,
  isAudioUnlocked,
  unlockAudio,
  previewAlertSound,
  getAlertSound,
} from "@/utils/notificationSound";

export function AudioUnlockBanner() {
  const [unlocked, setUnlocked] = useState<boolean>(isAudioUnlocked());

  useEffect(() => {
    installAudioUnlockListeners();
    const on = () => setUnlocked(true);
    window.addEventListener("audio-unlocked", on);
    return () => window.removeEventListener("audio-unlocked", on);
  }, []);

  if (unlocked) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] bg-primary text-primary-foreground shadow-lg rounded-full px-4 py-2 flex items-center gap-3">
      <Volume2 className="h-4 w-4" />
      <span className="text-sm">Ative o som para receber alertas de pedidos</span>
      <Button
        size="sm"
        variant="secondary"
        onClick={async () => {
          const ok = await unlockAudio();
          if (ok) {
            setUnlocked(true);
            const id = getAlertSound();
            if (id !== "off") previewAlertSound(id);
          }
        }}
      >
        Ativar som
      </Button>
    </div>
  );
}