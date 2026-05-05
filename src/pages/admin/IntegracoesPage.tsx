import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function IntegracoesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">🔌 Integrações</h1>
        <p className="text-muted-foreground">Marketplaces e sistemas externos</p>
      </div>

      {/* Marketplace Integrations - Em breve */}
      <div>
        <h2 className="font-display text-xl font-bold mb-3">🛒 Marketplaces</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { 
              name: "iFood", 
              logo: "https://logodownload.org/wp-content/uploads/2017/05/ifood-logo-0.png", 
              color: "bg-red-500/5" 
            },
            { 
              name: "99Food", 
              logo: "https://logodownload.org/wp-content/uploads/2019/12/99-food-logo.png", 
              color: "bg-yellow-500/5" 
            },
          ].map((mp) => (
            <Card key={mp.name} className="border-dashed opacity-75">
              <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                <div className={`flex h-16 w-32 items-center justify-center rounded-xl p-2 ${mp.color}`}>
                  <img src={mp.logo} alt={mp.name} className="h-full w-full object-contain" />
                </div>
                <div>
                  <span className="font-display font-bold text-lg">{mp.name}</span>
                  <Badge variant="outline" className="ml-2 text-[10px]">Em breve</Badge>
                </div>
                <p className="text-xs text-muted-foreground">Integração com {mp.name} em desenvolvimento</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
