import { useState } from "react";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { Heart, ImageOff, ShoppingCart, Star } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  cn,
  formatPrice,
  getDiscountPercent,
  getEffectivePrice,
} from "@/lib/utils";
import { Button } from "../ui/button";
import {
  addWishlistProduct,
  removeWishlistProduct,
} from "@/store/shop/wishlist-slice";
import { useToast } from "../ui/use-toast";

// Helper to render stars
function renderStars(rating) {
  const stars = [];
  const rounded = Math.round(rating * 2) / 2;
  for (let i = 1; i <= 5; i++) {
    if (i <= rounded) {
      stars.push(
        <Star
          key={i}
          className="h-3.5 w-3.5 text-primary"
          fill="currentColor"
          aria-hidden="true"
        />
      );
    } else if (i - 0.5 === rounded) {
      stars.push(
        <Star
          key={i}
          className="h-3.5 w-3.5 text-primary"
          style={{ clipPath: "inset(0 50% 0 0)" }}
          fill="currentColor"
          aria-hidden="true"
        />
      );
    } else {
      stars.push(
        <Star
          key={i}
          className="h-3.5 w-3.5 text-gray-300 dark:text-gray-600"
          aria-hidden="true"
        />
      );
    }
  }
  return stars;
}

function ShoppingProductTile({
  product,
  handleGetProductDetails,
  handleAddToCart,
}) {
  const { feedbackList } = useSelector((state) => state.shopFeedback);
  const { user } = useSelector((state) => state.auth);
  const wishlist = useSelector((state) => state.wishlist);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [imageError, setImageError] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const isWishlisted = wishlist.products.some(
    (item) => String(item._id) === String(product?._id)
  );

  async function handleWishlistClick(event) {
    event.stopPropagation();
    if (user?.role !== "buyer") {
      navigate("/auth/login");
      return;
    }

    try {
      await dispatch(
        isWishlisted
          ? removeWishlistProduct(product._id)
          : addWishlistProduct(product._id)
      ).unwrap();
      toast({
        title: isWishlisted ? "Removed from wishlist" : "Added to wishlist",
      });
    } catch (error) {
      toast({
        title: "Wishlist could not be updated",
        description: error?.message || String(error),
        variant: "destructive",
      });
    }
  }

  function openDetails() {
    handleGetProductDetails?.(product?._id);
  }

  async function handleAddToCartClick() {
    if (needsStoreChoice) {
      openDetails();
      return;
    }
    if (stock === 0 || isAdding) return;
    setIsAdding(true);
    try {
      await Promise.resolve(handleAddToCart(product?._id));
    } finally {
      setIsAdding(false);
    }
  }

  const approvedFeedback = Array.isArray(feedbackList)
    ? feedbackList.filter(
        (item) =>
          item.status === "approved" &&
          String(item.product) === String(product._id)
      )
    : [];

  const feedbackCount = approvedFeedback.length;
  const computedRating =
    feedbackCount > 0
      ? approvedFeedback.reduce((sum, item) => sum + item.rating, 0) /
        feedbackCount
      : 0;
  const storedRating = Number(product?.averageReview) || 0;
  const avgRating =
    computedRating > 0 ? computedRating : Math.min(5, Math.max(0, storedRating));

  const originalPrice = Number(product?.price);
  const effectivePrice = getEffectivePrice(product);
  const hasSale = effectivePrice > 0 && effectivePrice !== originalPrice;
  const discountPercent = hasSale
    ? getDiscountPercent(originalPrice, effectivePrice)
    : 0;

  // Lists with no store context (home, search, landing) pass no add-to-cart
  // handler: the customer must pick a store in the details dialog first.
  const needsStoreChoice = !handleAddToCart;
  const storeCount = Number(product?.storeCount) || 0;

  const stock =
    typeof product?.storeStock === "number"
      ? product.storeStock
      : typeof product?.totalStock === "number"
      ? product.totalStock
      : typeof product?.quantity === "number"
      ? product.quantity
      : typeof product?.stock === "number"
      ? product.stock
      : null;
  const isOutOfStock = stock === 0;
  const isLowStock = stock !== null && stock > 0 && stock < 10;

  return (
    <Card className="group flex h-full w-full flex-col overflow-hidden rounded-lg border bg-card">
      <div className="relative overflow-hidden bg-gray-100 dark:bg-gray-800">
        <button
          type="button"
          onClick={openDetails}
          aria-label={`View details for ${product?.title || "product"}`}
          className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {imageError || !product?.image ? (
            <div className="flex h-64 w-full flex-col items-center justify-center gap-2 text-gray-400 sm:h-72">
              <ImageOff className="h-8 w-8" aria-hidden="true" />
              <span className="text-xs">Image unavailable</span>
            </div>
          ) : (
            <img
              src={product.image}
              alt={product?.title || "Product image"}
              loading="lazy"
              onError={() => setImageError(true)}
              className={cn(
                "h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105 sm:h-72",
                isOutOfStock && "opacity-60 grayscale-[35%]"
              )}
            />
          )}
        </button>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {isOutOfStock ? (
            <Badge variant="destructive">
              Out of stock
            </Badge>
          ) : (
            <>
              {discountPercent > 0 && (
                <Badge className="bg-primary text-primary-foreground hover:bg-primary">
                  -{discountPercent}%
                </Badge>
              )}
              {isLowStock && !needsStoreChoice && (
                <Badge variant="secondary">
                  Only {stock} left
                </Badge>
              )}
            </>
          )}
        </div>

        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
          disabled={wishlist.status === "loading"}
          className="absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 text-gray-700 shadow-sm backdrop-blur hover:bg-white dark:bg-gray-900/80 dark:text-gray-100 dark:hover:bg-gray-900"
          onClick={handleWishlistClick}
        >
          <Heart
            className={cn(
              "h-4 w-4",
              isWishlisted && "fill-red-500 text-red-500"
            )}
          />
        </Button>
      </div>

      <CardContent className="flex flex-1 flex-col p-4">
        <button
          type="button"
          onClick={openDetails}
          className="line-clamp-2 min-h-[2.75rem] text-left text-base font-semibold leading-snug text-card-foreground transition-colors hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {product?.title}
        </button>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-lg font-bold text-primary">
            {formatPrice(hasSale ? effectivePrice : originalPrice)}
          </span>
          {hasSale && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(originalPrice)}
            </span>
          )}
        </div>

        <div
          className="mt-2 flex items-center gap-1"
          aria-label={
            avgRating > 0
              ? `Rated ${avgRating.toFixed(1)} out of 5${
                  feedbackCount > 0 ? ` from ${feedbackCount} review${feedbackCount > 1 ? "s" : ""}` : ""
                }`
              : "No reviews yet"
          }
        >
          <div className="flex items-center gap-0.5" aria-hidden="true">
            {renderStars(avgRating)}
          </div>
          <span className="ml-1 truncate text-xs text-muted-foreground">
            {avgRating > 0
              ? feedbackCount > 0
                ? `${avgRating.toFixed(1)} (${feedbackCount})`
                : avgRating.toFixed(1)
              : "No reviews yet"}
          </span>
        </div>

        {needsStoreChoice && !isOutOfStock && (
          <p className="mt-2 text-xs text-muted-foreground">
            {storeCount > 0
              ? `Sold in ${storeCount} store${storeCount > 1 ? "s" : ""}`
              : "Choose a store to see stock"}
          </p>
        )}

        <div className="mt-auto pt-4">
          <Button
            type="button"
            className="w-full"
            disabled={isOutOfStock || isAdding}
            onClick={handleAddToCartClick}
          >
            <ShoppingCart className="mr-2 h-4 w-4" aria-hidden="true" />
            {isOutOfStock
              ? "Out of stock"
              : needsStoreChoice
              ? "Choose store"
              : isAdding
              ? "Adding..."
              : "Add to cart"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default ShoppingProductTile;
