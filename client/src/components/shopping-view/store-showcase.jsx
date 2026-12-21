import { useState } from "react";
import { ArrowRight, Store } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

function StoreCard({ store, onSelect }) {
  const [imageError, setImageError] = useState(false);
  const hasImage = Boolean(store?.image) && !imageError;

  return (
    <button
      type="button"
      onClick={() => onSelect?.(store)}
      aria-label={`Browse ${store?.name || "store"}`}
      className="group relative block h-64 w-full overflow-hidden rounded-2xl border border-transparent bg-white text-left shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:bg-gray-900 sm:h-80"
    >
      {hasImage ? (
        <img
          src={store.image}
          alt={store.name}
          loading="lazy"
          onError={() => setImageError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-100 via-sky-50 to-indigo-100 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800">
          <Store className="h-16 w-16 text-blue-300 dark:text-gray-700" aria-hidden="true" />
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
        <div className="min-w-0">
          <h3 className="truncate text-2xl font-bold text-white drop-shadow-md sm:text-3xl">
            {store.name}
          </h3>
          {store.description && (
            <p className="mt-1 line-clamp-1 text-sm text-gray-200">
              {store.description}
            </p>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm transition-colors group-hover:bg-white">
          Visit
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}

function StoreShowcase({ stores = [], status = "idle", onSelectStore }) {
  const isLoading = status === "loading";

  return (
    <section
      id="stores"
      className="scroll-mt-24 bg-gradient-to-b from-blue-50/80 to-white py-14 dark:from-gray-900 dark:to-gray-950"
    >
      <div className="container mx-auto px-4">
        <div className="mb-8 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Visit us
          </p>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
            Our Stores
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
            Browse products available at each Abay Garment store.
          </p>
        </div>

        {isLoading ? (
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 md:grid-cols-2">
            {[0, 1].map((item) => (
              <Skeleton key={item} className="h-64 w-full rounded-2xl sm:h-80" />
            ))}
          </div>
        ) : stores.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white/70 px-6 py-10 text-center dark:border-gray-700 dark:bg-gray-900/60">
            <Store className="mb-3 h-10 w-10 text-gray-400" aria-hidden="true" />
            <p className="font-semibold text-gray-800 dark:text-gray-100">
              No stores are available right now
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Please check back soon — new stores are added regularly.
            </p>
          </div>
        ) : (
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 md:grid-cols-2">
            {stores.map((store) => (
              <StoreCard
                key={store._id}
                store={store}
                onSelect={onSelectStore}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default StoreShowcase;
