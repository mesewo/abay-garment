import { PackageOpen } from "lucide-react";
import ShoppingProductTile from "./product-tile";
import PaginationControls from "@/components/common/pagination-controls";
import { Skeleton } from "@/components/ui/skeleton";

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border bg-card p-0 shadow-sm"
        >
          <Skeleton className="h-64 w-full rounded-none sm:h-72" />
          <div className="space-y-3 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-10 w-full" />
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
  handleAddToCart,
}) {
  return (
    <section
      id="featured"
      className="scroll-mt-24 bg-white py-14 dark:bg-gray-950"
    >
      <div className="container mx-auto px-4">
        <div className="mb-8 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Shop now
          </p>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
            Featured Products
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
            Quality garments and more, straight from Abay Garment.
          </p>
        </div>

        {isLoading ? (
          <ProductGridSkeleton />
        ) : products.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-900">
            <PackageOpen className="mb-3 h-10 w-10 text-gray-400" aria-hidden="true" />
            <p className="font-semibold text-gray-800 dark:text-gray-100">
              No products are available yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              New arrivals are on the way. Please check back soon.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ShoppingProductTile
                  key={product._id}
                  product={product}
                  handleGetProductDetails={handleGetProductDetails}
                  handleAddToCart={handleAddToCart}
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
