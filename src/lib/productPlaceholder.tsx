import placeholderAsset from "@/assets/produto-placeholder.jpeg.asset.json";

export const PRODUCT_PLACEHOLDER_URL = placeholderAsset.url;

export const isPlaceholderEmoji = (e?: string | null) =>
  !e || e.trim() === "" || e === "🍽️" || e === "🍽";

interface ProductEmojiProps {
  emoji?: string | null;
  className?: string;
  imgClassName?: string;
}

/** Renders the product emoji, or the Gênio image when the emoji is empty / default plate. */
export function ProductEmoji({ emoji, className, imgClassName }: ProductEmojiProps) {
  if (isPlaceholderEmoji(emoji)) {
    return (
      <img
        src={PRODUCT_PLACEHOLDER_URL}
        alt=""
        className={imgClassName ?? "h-8 w-8 object-contain"}
      />
    );
  }
  return <span className={className}>{emoji}</span>;
}