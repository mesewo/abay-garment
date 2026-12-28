import { PackageOpen } from "lucide-react";
import ShoppingProductTile from "./product-tile";
import PaginationControls from "@/components/common/pagination-controls";
import { Skeleton } from "@/components/ui/skeleton";
import CategoryChips from "./category-chips";

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
        >
          <Skeleton className="aspect-[4/5] w-full rounded-md" />
          <div className="space-y-2 pt-3">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-2 h-10 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function FeaturedProducts({
  products = [],
  isLoading = false,
  pagination = { page: 1, limit: 20, total: 0 },
  onPageChange,
  handleGetProductDetails,
  category = [],
  onCategoryChange,
  sort = "price-lowtohigh",
  onSortChange,
}) {
  return (
    <section
      id="featured"
      className="scroll-mt-24 bg-background py-14"
    >
      <div className="container mx-auto px-4">
        <div className="mb-6">
          <h2 className="font-display text-3xl text-primary md:text-4xl">
            Featured products
          </h2>
          <div className="tilet-thin mt-3 w-16" aria-hidden="true" />
          <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            Quality garments and more, straight from Abay Garment.
          </p>
        </div>

        {(onCategoryChange || onSortChange) && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            {onCategoryChange && (
              <CategoryChips value={category} onChange={onCategoryChange} />
            )}
            {onSortChange && (
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                Sort by
                <select
                  value={sort}
                  onChange={(e) => onSortChange(e.target.value)}
                  className="rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="price-lowtohigh">Price: low to high</option>
                  <option value="price-hightolow">Price: high to low</option>
                  <option value="title-atoz">Name: A to Z</option>
                  <option value="title-ztoa">Name: Z to A</option>
                </select>
              </label>
            )}
          </div>
        )}

        {isLoading ? (
          <ProductGridSkeleton />
        ) : products.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-col items-center rounded-md border border-dashed border-border bg-muted/40 px-6 py-12 text-center">
            <PackageOpen className="mb-3 h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <p className="font-semibold text-foreground">
              {category.length > 0
                ? "No products in this category"
                : "No products are available yet"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {category.length > 0
                ? "Choose All to see everything."
                : "New arrivals are on the way. Please check back soon."}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ShoppingProductTile
                  key={product._id}
                  product={product}
                  handleGetProductDetails={handleGetProductDetails}
                />
              ))}
            </div>
            <PaginationControls {...pagination} onPageChange={onPageChange} />
          </>
        )}
      </div>
    </section>
  );
}

export default FeaturedProducts;
