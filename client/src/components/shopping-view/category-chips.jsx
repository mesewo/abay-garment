import { cn } from "@/lib/utils";

export const SHOP_CATEGORIES = [
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
  { id: "kids", label: "Kids" },
];

// Multi-select filter chips. `value` is an array of category ids.
function CategoryChips({ value = [], onChange, className }) {
  const allActive = value.length === 0;

  function toggle(id) {
    onChange(
      value.includes(id) ? value.filter((c) => c !== id) : [...value, id]
    );
  }

  const base =
    "rounded-md border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
  const on = "border-primary bg-primary text-primary-foreground";
  const off = "border-border bg-background text-foreground hover:bg-muted";

  return (
    <div
      role="group"
      aria-label="Filter by category"
      className={cn("flex flex-wrap gap-2", className)}
    >
      <button
        type="button"
        aria-pressed={allActive}
        onClick={() => onChange([])}
        className={cn(base, allActive ? on : off)}
      >
        All
      </button>
      {SHOP_CATEGORIES.map((cat) => {
        const active = value.includes(cat.id);
        return (
          <button
            key={cat.id}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(cat.id)}
            className={cn(base, active ? on : off)}
          >
            {cat.label}
          </button>
        );
      })}
    </div>
  );
}

export default CategoryChips;
