import { StarIcon } from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "@/lib/utils";

const STARS = [1, 2, 3, 4, 5];

function StarRatingComponent({ rating = 0, handleRatingChange }) {
  const normalized = Math.min(5, Math.max(0, Number(rating) || 0));
  const isInteractive = typeof handleRatingChange === "function";

  if (!isInteractive) {
    const rounded = Math.round(normalized);
    return (
      <div
        role="img"
        aria-label={
          normalized > 0
            ? `Rated ${normalized.toFixed(1)} out of 5 stars`
            : "Not rated yet"
        }
        className="flex items-center gap-0.5"
      >
        {STARS.map((star) => (
          <StarIcon
            key={star}
            aria-hidden="true"
            className={cn(
              "h-4 w-4",
              star <= rounded
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-gray-300 dark:text-gray-600"
            )}
          />
        ))}
      </div>
    );
  }

  return (
    <div role="group" aria-label="Select a star rating" className="flex items-center gap-1">
      {STARS.map((star) => (
        <Button
          key={star}
          type="button"
          aria-label={`Rate ${star} ${star === 1 ? "star" : "stars"}`}
          aria-pressed={star <= normalized}
          className={cn(
            "h-9 w-9 rounded-full p-0",
            star <= normalized
              ? "border-amber-300 bg-amber-50 text-amber-500 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:hover:bg-amber-950"
              : "text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300"
          )}
          variant="outline"
          size="icon"
          onClick={() => handleRatingChange(star)}
        >
          <StarIcon
            className={cn(
              "h-5 w-5",
              star <= normalized
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent"
            )}
          />
        </Button>
      ))}
    </div>
  );
}

export default StarRatingComponent;
