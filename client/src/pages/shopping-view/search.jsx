import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, SearchX, X } from "lucide-react";
import ProductDetailsDialog from "@/components/shopping-view/product-details";
import ShoppingProductTile from "@/components/shopping-view/product-tile";
import ShoppingHeader from "@/components/shopping-view/header";
import ShoppingFooter from "@/components/shopping-view/footer";
import PaginationControls from "@/components/common/pagination-controls";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getSearchResults,
  resetSearchResults,
} from "@/store/shop/search-slice";
import { fetchProductDetails } from "@/store/shop/products-slice";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { useToast } from "@/components/ui/use-toast";

function SearchResultsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border bg-card shadow-sm"
        >
          <Skeleton className="h-64 w-full rounded-none sm:h-72" />
          <div className="space-y-3 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SearchProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialKeyword = searchParams.get("keyword") || "";
  const [keyword, setKeyword] = useState(initialKeyword);
  const [page, setPage] = useState(1);
  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
  const dispatch = useDispatch();
  const { searchResults, pagination, isLoading } = useSelector(
    (state) => state.shopSearch
  );
  const { productDetails } = useSelector((state) => state.shopProducts);
  const { user } = useSelector((state) => state.auth);
  const { toast } = useToast();
  const activeKeyword = searchParams.get("keyword") || "";

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalizedKeyword = keyword.trim().slice(0, 50);
      setSearchParams(
        normalizedKeyword ? { keyword: normalizedKeyword } : {},
        { replace: true }
      );
      setPage(1);
      if (normalizedKeyword) {
        dispatch(getSearchResults({ keyword: normalizedKeyword, page: 1 }));
      } else {
        dispatch(resetSearchResults());
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [dispatch, keyword, setSearchParams]);

  useEffect(() => {
    const normalizedKeyword = searchParams.get("keyword") || "";
    if (normalizedKeyword && page > 1) {
      dispatch(getSearchResults({ keyword: normalizedKeyword, page }));
    }
  }, [dispatch, page, searchParams]);

  useEffect(() => {
    if (productDetails) setOpenDetailsDialog(true);
  }, [productDetails]);

  function handleAddToCart(productId) {
    if (!user?.id) {
      toast({
        title: "Please log in to add to cart",
        description: "Login is required to add items to cart.",
      });
      navigate("/auth/login");
      return Promise.resolve();
    }
    return dispatch(
      addToCart({ userId: user.id, productId, quantity: 1 })
    ).then((result) => {
      if (result?.payload?.success) {
        dispatch(fetchCartItems(user.id));
        toast({ title: "Product is added to cart" });
      } else {
        toast({
          title: result?.payload?.message || "Could not add to cart",
          variant: "destructive",
        });
      }
    });
  }

  const showInitialState = !activeKeyword && !isLoading;
  const showEmptyResults =
    !isLoading && activeKeyword && searchResults.length === 0;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <ShoppingHeader />
      <main className="container mx-auto flex-1 px-4 py-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Search products
            </h1>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              Find garments by name, category, or brand.
            </p>
          </div>

          <div className="relative mb-6 max-w-2xl">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={keyword}
              maxLength={50}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="h-12 bg-white pl-10 pr-10 text-base dark:bg-gray-900"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {showInitialState ? (
            <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center dark:border-gray-700 dark:bg-gray-900">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                <Search className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Start searching
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter a product name, category (men, women, kids), or brand to
                find what you need.
              </p>
            </div>
          ) : isLoading ? (
            <div aria-busy="true" aria-live="polite">
              <p className="sr-only">Searching products...</p>
              <SearchResultsSkeleton />
            </div>
          ) : showEmptyResults ? (
            <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center dark:border-gray-700 dark:bg-gray-900">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                <SearchX className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                No products found for “{activeKeyword}”
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Try a different keyword, check your spelling, or search by
                category such as “men” or “kids”.
              </p>
            </div>
          ) : (
            <>
              {activeKeyword && (
                <p className="mb-4 text-sm text-muted-foreground">
                  Showing {searchResults.length} of {pagination.total} result
                  {pagination.total === 1 ? "" : "s"} for “{activeKeyword}”
                </p>
              )}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {searchResults.map((product) => (
                  <ShoppingProductTile
                    key={product._id}
                    product={product}
                    handleGetProductDetails={(id) =>
                      dispatch(fetchProductDetails(id))
                    }
                    handleAddToCart={handleAddToCart}
                  />
                ))}
              </div>
              <PaginationControls
                {...pagination}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
        <ProductDetailsDialog
          open={openDetailsDialog}
          setOpen={setOpenDetailsDialog}
          productDetails={productDetails}
        />
      </main>
      <ShoppingFooter />
    </div>
  );
}

export default SearchProducts;
