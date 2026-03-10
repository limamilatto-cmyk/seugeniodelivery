import { createContext, useContext, type ReactNode } from "react";
import { useThermalPrinterInternal } from "@/hooks/useThermalPrinter";

type ThermalPrinterReturn = ReturnType<typeof useThermalPrinterInternal>;

const ThermalPrinterContext = createContext<ThermalPrinterReturn | null>(null);

export function ThermalPrinterProvider({ children }: { children: ReactNode }) {
  const printer = useThermalPrinterInternal();
  return (
    <ThermalPrinterContext.Provider value={printer}>
      {children}
    </ThermalPrinterContext.Provider>
  );
}

export function useThermalPrinter(): ThermalPrinterReturn {
  const ctx = useContext(ThermalPrinterContext);
  if (!ctx) {
    // Return a safe no-op fallback instead of throwing (prevents crashes outside provider)
    return {
      connected: false,
      connecting: false,
      printerInfo: null,
      error: null,
      isSupported: false,
      autoPrint: false,
      baudRate: 9600,
      pairedPorts: [],
      connect: async () => {},
      connectToPairedPort: async () => {},
      disconnect: async () => {},
      toggleAutoPrint: async () => {},
      changeBaudRate: async () => {},
      refreshPairedPorts: async () => {},
      printOrder: async () => false,
      printTest: async () => false,
    };
  }
  return ctx;
}
