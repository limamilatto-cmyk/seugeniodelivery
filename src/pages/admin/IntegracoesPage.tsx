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
            { name: "iFood", emoji: "🍔", color: "bg-red-500/10 text-red-500" },
            { name: "99Food", emoji: "🛵", color: "bg-yellow-500/10 text-yellow-600" },
          ].map((mp) => (
            <Card key={mp.name} className="border-dashed opacity-75">
              <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${mp.color}`}>
                  <span className="text-2xl">{mp.emoji}</span>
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
