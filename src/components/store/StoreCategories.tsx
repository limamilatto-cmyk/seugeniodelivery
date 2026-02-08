import { Button } from "@/components/ui/button";

interface StoreCategoriesProps {
  categories: string[];
  selectedCategory: string;
  onSelect: (cat: string) => void;
}

export function StoreCategories({ categories, selectedCategory, onSelect }: StoreCategoriesProps) {
  if (categories.length === 0) return null;

  const allCategories = ["Todos", ...categories];

  return (
    <div className="sticky top-[57px] z-10 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto max-w-5xl px-4">
        <div className="flex gap-1 overflow-x-auto py-3 scrollbar-hide">
          {allCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => onSelect(cat)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                selectedCategory === cat
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
