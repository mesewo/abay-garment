import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import ShoppingProductTile from "@/components/shopping-view/product-tile";
import {
  fetchPublicStoreProducts,
  fetchProductDetails,
} from "@/store/shop/products-slice";
import { fetchStoreById } from "@/store/shop/store-slice";
import ProductDetailsDialog from "@/components/shopping-view/product-details";
import { useToast } from "@/components/ui/use-toast";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { getAllFeedback } from "@/store/shop/feedback-slice";
import ShoppingHeader from "@/components/shopping-view/header";
import ShoppingFooter from "@/components/shopping-view/footer";
import CategoryChips from "@/components/shopping-view/category-chips";
import PaginationControls from "@/components/common/pagination-controls";

function StorePage() {
  const { storeId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { storeProducts, isLoading, productDetails, storePagination } = useSelector(
    (state) => state.shopProducts
  );
  const { storeInfo, status: storeStatus } = useSelector(
    (state) => state.stores
  );
  const { user } = useSelector((state) => state.auth);
  const { toast } = useToast();
  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({ category: [] });
  const [searchValue, setSearchValue] = useState("");

  useEffect(() => {
    if (storeId) {
      dispatch(fetchStoreById(storeId));
      dispatch(fetchPublicStoreProducts({
        storeId,
        page,
        category: filters.category.join(","),
        keyword: searchValue.trim(),
      }));
    }
  }, [dispatch, storeId, page, filters.category, searchValue]);

  useEffect(() => {
    if (productDetails !== null) setOpenDetailsDialog(true);
  }, [productDetails]);

  useEffect(() => {
    if (storeId) {
      dispatch(getAllFeedback());
    }
  }, [dispatch, storeId]);

  function uniqueById(arr) {
    const seen = new Set();
    return arr.filter((item) => {
      if (seen.has(item._id)) return false;
      seen.add(item._id);
      return true;
    });
  }

  const currentStoreProducts = uniqueById(
    storeProducts.filter((product) => product.storeId === storeId)
  );
  const intersectionProducts = currentStoreProducts;

  function handleGetProductDetails(productId) {
    dispatch(fetchProductDetails(productId));
  }

  function handleAddtoCart(getCurrentProductId) {
    if (!user?.id) {
      toast({
        title: "Please log in to add to cart",
        description: "Login is required to add items to cart.",
      });
      navigate("/auth/login");
      return;
    }

    // Find the product object from the current store's products
    const productObj = currentStoreProducts.find(
      (p) => p._id === getCurrentProductId || p.id === getCurrentProductId
    );
    if (!productObj) return;

    dispatch(
      addToCart({
        userId: user.id,
        productId: getCurrentProductId,
        quantity: 1,
        sellerId: productObj.seller || productObj.sellerId,
        storeId: productObj.store || productObj.storeId,
      })
    ).then((data) => {
      if (data?.payload?.success) {
        dispatch(fetchCartItems(user.id));
        toast({ title: "Product is added to cart" });
      } else {
        toast({
          title: data?.payload?.message || "Could not add to cart",
          variant: "destructive",
        });
      }
    });
  }

  if (storeStatus === "loading") {
    return (
      <div className="flex flex-col min-h-screen">
        <ShoppingHeader />
        <div className="p-8 text-center flex-1">Loading store...</div>
        <ShoppingFooter />
      </div>
    );
  }
  if (storeStatus === "failed" || !storeInfo) {
    return (
      <div className="flex flex-col min-h-screen">
        <ShoppingHeader />
        <div className="p-8 text-center text-red-600 flex-1">
          Store not found.
        </div>
        <ShoppingFooter />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <ShoppingHeader />
      <div className="container mx-auto px-4 py-8 flex-1">
        {/* Store Banner */}
        <div className="relative mb-8 h-56 overflow-hidden rounded-md sm:h-64">
          <img
            src={
              storeInfo.image ||
              "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80"
            }
            alt={storeInfo.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 to-transparent p-6">
            <div>
              <h1 className="font-display text-3xl text-white sm:text-4xl">
                {storeInfo.name}
              </h1>
              <p className="text-gray-200 mt-2">{storeInfo.description}</p>
            </div>
          </div>
          <div className="tilet-thin absolute inset-x-0 bottom-0" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-6">
          {/* Main content */}
          <div className="flex-1">
            <CategoryChips
              className="mb-4"
              value={filters.category}
              onChange={(next) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, category: next }));
              }}
            />
            <div className="mb-6">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchValue}
                  maxLength={50}
                  onChange={(e) => {
                    setPage(1);
                    setSearchValue(e.target.value.slice(0, 50));
                  }}
                  className="w-full p-3 pl-10 rounded-md border border-border bg-background text-foreground focus:ring-2 focus:ring-ring focus:border-ring"
                />
                <svg
                  className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            {/* Product Grid */}
            {isLoading ? (
              <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-muted border-t-primary"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {intersectionProducts.length > 0 ? (
                  intersectionProducts.map((productItem) => (
                    <ShoppingProductTile
                      key={productItem._id || productItem.id}
                      product={productItem}
                      handleGetProductDetails={handleGetProductDetails}
                      handleAddToCart={handleAddtoCart}
                    />
                  ))
                ) : (
                  <div className="col-span-full py-12 text-center text-muted-foreground">
                    <p>No products found</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Product Details Modal */}
      <PaginationControls {...storePagination} onPageChange={setPage} />
      <ProductDetailsDialog
          open={openDetailsDialog}
          setOpen={setOpenDetailsDialog}
          storeId={storeId}
          productDetails={productDetails}
        />
      </div>
      <ShoppingFooter />
    </div>
  );

}

export default StorePage;
