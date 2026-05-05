import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Upload, FileDown, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Papa from "papaparse";

interface ProductImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  categories: { id: string; name: string }[];
  onImported: () => void;
}

export function ProductImportDialog({
  open,
  onOpenChange,
  storeId,
  categories,
  onImported,
}: ProductImportDialogProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<{ success: number; errors: string[] } | null>(null);

  const downloadTemplate = () => {
    const headers = ["Nome", "Descricao", "Preco", "Categoria", "Destaque", "Ativo", "Tag_Promocional"];
    const rows = [
      ["Coca-Cola 350ml", "Geladinha", "6.50", categories[0]?.name || "Bebidas", "nao", "sim", "novo"],
      ["Hambúrguer Gourmet", "Pão brioche, carne 180g", "32.00", categories[1]?.name || "Lanches", "sim", "sim", "promocao"],
    ];

    const csvContent = Papa.unparse({ fields: headers, data: rows });
    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "modelo_importacao_produtos.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setResults(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data as any[];
        const errors: string[] = [];
        let successCount = 0;

        // Map categories for easier lookup
        const catMap = new Map<string, string>();
        categories.forEach(c => catMap.set(c.name.toLowerCase(), c.id));

        const productsToInsert = [];

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const name = row["Nome"] || row["nome"];
          const price = parseFloat(String(row["Preco"] || row["preco"]).replace(",", "."));

          if (!name) {
            errors.push(`Linha ${i + 1}: Nome é obrigatório.`);
            continue;
          }

          if (isNaN(price)) {
            errors.push(`Linha ${i + 1} (${name}): Preço inválido.`);
            continue;
          }

          const categoryName = row["Categoria"] || row["categoria"];
          const categoryId = categoryName ? catMap.get(categoryName.toLowerCase()) : null;
          
          const isFeatured = String(row["Destaque"] || row["destaque"]).toLowerCase() === "sim";
          const isActive = String(row["Ativo"] || row["ativo"]).toLowerCase() !== "nao";
          const tag = row["Tag_Promocional"] || row["tag_promocional"];

          productsToInsert.push({
            store_id: storeId,
            name: name.trim(),
            description: (row["Descricao"] || row["descricao"] || "").trim() || null,
            price: price,
            category_id: categoryId,
            is_featured: isFeatured,
            is_active: isActive,
            promotional_tag: tag ? String(tag).trim() : null,
            emoji: "🍽️",
          });
        }

        if (productsToInsert.length > 0) {
          const { error } = await supabase.from("store_products").insert(productsToInsert);
          if (error) {
            errors.push(`Erro no banco de dados: ${error.message}`);
          } else {
            successCount = productsToInsert.length;
          }
        }

        setResults({ success: successCount, errors });
        setImporting(false);
        if (successCount > 0) {
          onImported();
          toast({ title: "Importação concluída!", description: `${successCount} produtos adicionados.` });
        } else if (errors.length > 0) {
          toast({ title: "Erro na importação", description: "Verifique os detalhes abaixo.", variant: "destructive" });
        }
      },
      error: (error) => {
        setImporting(false);
        toast({ title: "Erro ao ler arquivo", description: error.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Importar Produtos</DialogTitle>
          <DialogDescription>
            Adicione múltiplos produtos de uma vez usando um arquivo CSV.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {!results && !importing && (
            <div className="flex flex-col gap-4">
              <Button variant="outline" onClick={downloadTemplate} className="w-full gap-2">
                <FileDown className="h-4 w-4" />
                Baixar Planilha Modelo
              </Button>
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary/50 hover:bg-slate-50 transition-all"
              >
                <Upload className="h-8 w-8 text-slate-400" />
                <p className="text-sm font-medium text-slate-600 text-center">
                  Clique para selecionar ou arraste o arquivo CSV aqui
                </p>
                <input 
                  ref={fileInputRef}
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  onChange={handleFileUpload}
                />
              </div>
            </div>
          )}

          {importing && (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm font-medium text-slate-600">Processando planilha...</p>
            </div>
          )}

          {results && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100">
                <CheckCircle2 className="h-5 w-5" />
                <p className="text-sm font-bold">{results.success} produtos importados com sucesso!</p>
              </div>

              {results.errors.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
                    <AlertCircle className="h-4 w-4" />
                    Erros encontrados ({results.errors.length}):
                  </div>
                  <div className="max-h-32 overflow-y-auto text-xs text-red-500 space-y-1 bg-red-50 p-2 rounded border border-red-100 font-mono">
                    {results.errors.map((err, i) => (
                      <p key={i}>• {err}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {results ? "Fechar" : "Cancelar"}
          </Button>
          {results && (
            <Button onClick={() => { setResults(null); fileInputRef.current?.click(); }}>
              Importar outro
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}