import { useState } from "react";
import { usePhase4 } from "@/contexts/Phase4Context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Star, MessageSquare, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`h-4 w-4 ${i <= rating ? "fill-warning text-warning" : "text-muted-foreground/30"}`} />
      ))}
    </div>
  );
}

export default function AvaliacoesPage() {
  const { reviews, addReviewReply } = usePhase4();
  const { toast } = useToast();
  const [replyOpen, setReplyOpen] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
  const ratingDist = [5, 4, 3, 2, 1].map((r) => ({
    rating: r,
    count: reviews.filter((rev) => rev.rating === r).length,
    pct: reviews.length > 0 ? (reviews.filter((rev) => rev.rating === r).length / reviews.length) * 100 : 0,
  }));
  const withComment = reviews.filter((r) => r.comment).length;
  const replied = reviews.filter((r) => r.reply).length;

  const handleReply = (reviewId: string) => {
    if (!replyText.trim()) { toast({ title: "Escreva uma resposta", variant: "destructive" }); return; }
    addReviewReply(reviewId, replyText.trim());
    setReplyOpen(null);
    setReplyText("");
    toast({ title: "Resposta enviada!" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">⭐ Avaliações</h1>
        <p className="text-muted-foreground">Notas e comentários dos clientes</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Nota Média</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold font-display">{avgRating.toFixed(1)}</span>
              <StarRating rating={Math.round(avgRating)} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">{reviews.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Com Comentário</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display">{withComment}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Respondidas</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold font-display text-success">{replied}/{reviews.length}</div></CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="font-display text-base">Distribuição</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {ratingDist.map((d) => (
              <div key={d.rating} className="flex items-center gap-2">
                <span className="text-sm w-12 flex items-center gap-1">{d.rating} <Star className="h-3 w-3 fill-warning text-warning" /></span>
                <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-warning transition-all" style={{ width: `${d.pct}%` }} />
                </div>
                <span className="text-xs text-muted-foreground w-8 text-right">{d.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          {reviews.map((review) => (
            <Card key={review.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{review.customer}</span>
                      <Badge variant="outline" className="text-xs">Pedido #{review.orderNumber}</Badge>
                    </div>
                    <StarRating rating={review.rating} />
                    {review.comment && <p className="text-sm text-muted-foreground mt-2">{review.comment}</p>}
                    <p className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString("pt-BR")}</p>

                    {review.reply && (
                      <div className="mt-3 ml-4 p-3 rounded-lg bg-muted/50 border-l-2 border-primary">
                        <p className="text-xs font-medium text-primary mb-1">Sua resposta:</p>
                        <p className="text-sm">{review.reply}</p>
                      </div>
                    )}
                  </div>
                  {!review.reply && (
                    <Dialog open={replyOpen === review.id} onOpenChange={(v) => { setReplyOpen(v ? review.id : null); setReplyText(""); }}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm"><MessageSquare className="mr-1 h-3 w-3" />Responder</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Responder {review.customer}</DialogTitle></DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="p-3 rounded-lg bg-muted/50">
                            <StarRating rating={review.rating} />
                            {review.comment && <p className="text-sm mt-2">{review.comment}</p>}
                          </div>
                          <Textarea placeholder="Escreva sua resposta..." value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={3} />
                          <Button onClick={() => handleReply(review.id)} className="w-full">Enviar Resposta</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
