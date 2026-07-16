import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, X, Eye } from "lucide-react";
import { buildReceiptHTML } from "@/utils/printSystem";
import { subscribeReceiptPreview, type ReceiptPreviewRequest } from "@/utils/receiptPreview";

export function ReceiptPreviewDialog() {
  const [req, setReq] = useState<ReceiptPreviewRequest | null>(null);

  useEffect(() => {
    return subscribeReceiptPreview((r) => setReq(r));
  }, []);

  const close = (confirmed: boolean) => {
    if (req) req.resolve(confirmed);
    setReq(null);
  };

  if (!req) return null;

  const html = buildReceiptHTML(req.order, req.paperWidth);
  const widthPx = Math.round((req.paperWidth / 80) * 320);

  return (
    <Dialog open={!!req} onOpenChange={(o) => !o && close(false)}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" />
            {req.title || "Prévia da comanda"}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Confira antes de enviar para a impressora ({req.paperWidth}mm).
          </p>
        </DialogHeader>

        <div className="bg-slate-100 dark:bg-slate-900 px-4 py-4 max-h-[60vh] overflow-y-auto flex justify-center">
          <div
            className="bg-white text-black shadow-md rounded-sm p-3"
            style={{ width: widthPx, minHeight: 200 }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>

        {req.showActions !== false ? (
          <DialogFooter className="px-5 py-3 border-t gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => close(false)} className="gap-2">
              <X className="h-4 w-4" /> Cancelar
            </Button>
            <Button onClick={() => close(true)} className="gap-2">
              <Printer className="h-4 w-4" /> Imprimir agora
            </Button>
          </DialogFooter>
        ) : (
          <DialogFooter className="px-5 py-3 border-t">
            <Button variant="outline" onClick={() => close(false)}>Fechar</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}