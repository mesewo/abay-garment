// ShoppingHome.jsx
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import {
  fetchAllFilteredProducts,
  fetchProductDetails,
} from "@/store/shop/products-slice";
import { getFeatureImages } from "@/store/common-slice";
import { fetchAllStores } from "@/store/shop/store-slice";
import { useToast } from "@/components/ui/use-toast";
import HeroCarousel from "@/components/shopping-view/hero-carousel";
import StoreShowcase from "@/components/shopping-view/store-showcase";
import FeaturedProducts from "@/components/shopping-view/featured-products";
import ProductDetailsDialog from "@/components/shopping-view/product-details";

const bulkHighlights = [
  "Volume discounts available",
  "Dedicated account manager",
  "Custom packaging options",
];

function ShoppingHome() {
  const [page, setPage] = useState(1);
  const {
    productList,
    productDetails,
    listPagination,
    isLoading: productsLoading,
  } = useSelector((state) => state.shopProducts);
  const { featureImageList } = useSelector((state) => state.commonFeature);
  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const { stores, status: storesStatus } = useSelector((state) => state.stores);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function handleNavigateToStore(store) {
    navigate(`/shop/store/${store._id || store.storeId}`);
  }

  function handleGetProductDetails(getCurrentProductId) {
    dispatch(fetchProductDetails(getCurrentProductId));
  }

  function handleAddtoCart(getCurrentProductId) {
    if (!user?.id) {
      toast({
        title: "Please log in to add to cart",
        description: "Login is required to add items to cart.",
      });
      navigate("/auth/login");
      return Promise.resolve();
    }

    return dispatch(
      addToCart({
        userId: user?.id,
        productId: getCurrentProductId,
        quantity: 1,
      })
    ).then((data) => {
      if (data?.payload?.success) {
        dispatch(fetchCartItems(user?.id));
        toast({
          title: "Product is added to cart",
        });
      } else {
        toast({
          title: data?.payload?.message || "Could not add to cart",
          variant: "destructive",
        });
      }
    });
  }

  useEffect(() => {
    if (productDetails !== null) setOpenDetailsDialog(true);
  }, [productDetails]);

  useEffect(() => {
    dispatch(
      fetchAllFilteredProducts({
        filterParams: {},
        sortParams: "price-lowtohigh",
        page,
      })
    );
  }, [dispatch, page]);

  useEffect(() => {
    dispatch(getFeatureImages());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchAllStores());
  }, [dispatch]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="container mx-auto px-4 pt-6">
        <HeroCarousel slides={featureImageList} />
      </div>

      <StoreShowcase
        stores={stores}
        status={storesStatus}
        onSelectStore={handleNavigateToStore}
      />

      <FeaturedProducts
        products={productList}
        isLoading={productsLoading}
        pagination={listPagination}
        onPageChange={setPage}
        handleGetProductDetails={handleGetProductDetails}
        handleAddToCart={handleAddtoCart}
      />

      {/* Bulk Request Section */}
      <div className="tilet" />
      <section
        id="bulk-orders"
        className="scroll-mt-24 bg-primary py-16 text-primary-foreground"
      >
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-4xl">
            <div className="mb-10 text-center">
              <h2 className="mb-2 font-display text-3xl">
                Bulk and corporate orders
              </h2>
              <p className="mx-auto max-w-2xl text-primary-foreground/80">
                Special pricing and dedicated support for large quantity
                purchases
              </p>
            </div>
            <Card className="w-full overflow-hidden border-primary-foreground/15 bg-primary text-primary-foreground">
              <CardContent className="flex flex-col p-0 md:flex-row">
                <div className="h-56 md:h-auto md:w-1/2">
                  <img
                    src="https://img.freepik.com/free-photo/textiles-sale_1398-3775.jpg"
                    alt="Colourful fabric rolls in a textile shop"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center p-8 md:w-1/2">
                  <h3 className="mb-3 text-2xl font-bold">
                    Request Bulk Products
                  </h3>
                  <p className="mb-6 text-primary-foreground/80">
                    Get wholesale pricing and priority processing when ordering
                    in large quantities. Perfect for businesses, events, and
                    organizations.
                  </p>
                  <ul className="mb-6 space-y-2">
                    {bulkHighlights.map((highlight) => (
                      <li key={highlight} className="flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={() => navigate("/shop/bulk-request")}
                    className="mt-2 w-full bg-primary-foreground px-8 py-6 text-base font-bold text-primary hover:bg-primary-foreground/90 md:w-auto"
                    size="lg"
                  >
                    Request Bulk Order
                    <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Product Details Modal */}
      <ProductDetailsDialog
        open={openDetailsDialog}
        setOpen={setOpenDetailsDialog}
        productDetails={productDetails}
      />
    </div>
  );
}

export default ShoppingHome;
