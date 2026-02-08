import { Card, CardContent } from "@/components/ui/card";

interface AdminStubPageProps {
  title: string;
  description: string;
  icon: string;
}

export function AdminStubPage({ title, description, icon }: AdminStubPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <span className="text-6xl mb-4">{icon}</span>
          <h2 className="font-display text-xl font-semibold mb-2">{title}</h2>
          <p className="text-muted-foreground text-center max-w-md">
            Esta seção será implementada em breve. Aqui você poderá gerenciar tudo relacionado a {title.toLowerCase()}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
