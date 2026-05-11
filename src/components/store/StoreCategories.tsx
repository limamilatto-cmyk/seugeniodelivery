import { Button } from "@/components/ui/button";

 interface CategoryInfo {
   name: string;
   emoji: string | null;
 }
 
 interface StoreCategoriesProps {
   categories: CategoryInfo[];
   selectedCategory: string;
   onSelect: (cat: string) => void;
 }
 
 export function StoreCategories({ categories, selectedCategory, onSelect }: StoreCategoriesProps) {
   if (categories.length === 0) return null;
 
    const allCategories: CategoryInfo[] = [
      { name: "Todos", emoji: null },
      ...categories.map(cat => ({ ...cat, emoji: null }))
    ];
 
   return (
     <div className="sticky top-[57px] z-10 border-b bg-background/95 backdrop-blur-sm">
       <div className="mx-auto max-w-5xl px-4">
         <div className="flex gap-1 overflow-x-auto py-3 scrollbar-hide">
           {allCategories.map((cat) => (
             <button
               key={cat.name}
               onClick={() => onSelect(cat.name)}
               className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors flex items-center gap-2 ${
                 selectedCategory === cat.name
                   ? "bg-foreground text-background"
                   : "text-muted-foreground hover:bg-muted hover:text-foreground"
               }`}
             >
               <span>{cat.emoji || "🍴"}</span>
               {cat.name}
             </button>
           ))}
         </div>
       </div>
     </div>
   );
 }
