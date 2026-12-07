import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import ProductDetailsDialog from "@/components/shopping-view/product-details";
import ShoppingProductTile from "@/components/shopping-view/product-tile";
import ShoppingHeader from "@/components/shopping-view/header";
import ShoppingFooter from "@/components/shopping-view/footer";
import PaginationControls from "@/components/common/pagination-controls";
import { Input } from "@/components/ui/input";
import { getSearchResults } from "@/store/shop/search-slice";
import { fetchProductDetails } from "@/store/shop/products-slice";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { useToast } from "@/components/ui/use-toast";

function SearchProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialKeyword = searchParams.get("keyword") || "";
  const [keyword, setKeyword] = useState(initialKeyword);
  const [page, setPage] = useState(1);
  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
  const dispatch = useDispatch();
  const { searchResults, pagination, isLoading } = useSelector((state) => state.shopSearch);
  const { productDetails } = useSelector((state) => state.shopProducts);
  const { user } = useSelector((state) => state.auth);
  const { toast } = useToast();

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalizedKeyword = keyword.trim().slice(0, 50);
      setSearchParams(normalizedKeyword ? { keyword: normalizedKeyword } : {});
      setPage(1);
      if (normalizedKeyword) dispatch(getSearchResults({ keyword: normalizedKeyword, page: 1 }));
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
      toast({ title: "Please log in to add to cart" });
      navigate("/auth/login");
      return;
    }
    dispatch(addToCart({ userId: user.id, productId, quantity: 1 })).then((result) => {
      if (result?.payload?.success) {
        dispatch(fetchCartItems(user.id));
        toast({ title: "Product is added to cart" });
      } else {
        toast({ title: result?.payload?.message || "Could not add to cart", variant: "destructive" });
      }
    });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ShoppingHeader />
      <main className="container mx-auto flex-1 px-4 py-8">
        <Input
          value={keyword}
          maxLength={50}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Search products..."
          aria-label="Search products"
          className="mb-6"
        />
        {isLoading ? (
          <p className="py-10 text-center">Searching products...</p>
        ) : searchResults.length === 0 ? (
          <p className="py-10 text-center">No products found.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {searchResults.map((product) => (
              <ShoppingProductTile
                key={product._id}
                product={product}
                handleGetProductDetails={(id) => dispatch(fetchProductDetails(id))}
                handleAddtoCart={handleAddToCart}
              />
            ))}
          </div>
        )}
        <PaginationControls {...pagination} onPageChange={setPage} />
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
