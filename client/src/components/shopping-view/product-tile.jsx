import { useState } from "react";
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
          className="h-3.5 w-3.5 text-gold"
          fill="currentColor"
          aria-hidden="true"
        />
      );
    } else if (i - 0.5 === rounded) {
      stars.push(
        <Star
          key={i}
          className="h-3.5 w-3.5 text-gold"
          style={{ clipPath: "inset(0 50% 0 0)" }}
          fill="currentColor"
          aria-hidden="true"
        />
      );
    } else {
      stars.push(
        <Star
          key={i}
          className="h-3.5 w-3.5 text-muted-foreground/40"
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
    <article className="group flex h-full w-full flex-col">
      <div className="relative overflow-hidden rounded-md bg-muted">
        <button
          type="button"
          onClick={openDetails}
          aria-label={`View details for ${product?.title || "product"}`}
          className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {imageError || !product?.image ? (
            <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 text-muted-foreground">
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
                "aspect-[4/5] w-full object-cover",
                isOutOfStock && "opacity-50 grayscale"
              )}
            />
          )}
        </button>

        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          {isOutOfStock ? (
            <span className="rounded-sm bg-foreground px-2 py-0.5 text-xs font-medium text-background">
              Out of stock
            </span>
          ) : (
            <>
              {discountPercent > 0 && (
                <span className="rounded-sm bg-gold px-2 py-0.5 text-xs font-semibold text-foreground">
                  -{discountPercent}%
                </span>
              )}
              {isLowStock && !needsStoreChoice && (
                <span className="rounded-sm bg-background/90 px-2 py-0.5 text-xs font-medium text-clay">
                  Only {stock} left
                </span>
              )}
            </>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
          disabled={wishlist.status === "loading"}
          className="absolute right-2 top-2 h-8 w-8 rounded-md bg-background/90 text-foreground hover:bg-background"
          onClick={handleWishlistClick}
        >
          <Heart
            className={cn("h-4 w-4", isWishlisted && "fill-clay text-clay")}
          />
        </Button>

        {/* Woven stripe appears on hover or keyboard focus */}
        <div
          className="tilet-thin absolute inset-x-0 bottom-0 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <button
          type="button"
          onClick={openDetails}
          className="line-clamp-2 min-h-[2.5rem] text-left text-sm font-medium leading-snug text-foreground hover:underline hover:decoration-gold hover:decoration-2 hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {product?.title}
        </button>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-lg text-primary">
            {formatPrice(hasSale ? effectivePrice : originalPrice)}
          </span>
          {hasSale && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(originalPrice)}
            </span>
          )}
        </div>

        <div
          className="mt-1.5 flex items-center gap-1"
          aria-label={
            avgRating > 0
              ? `Rated ${avgRating.toFixed(1)} out of 5${
                  feedbackCount > 0 ? ` from ${feedbackCount} review${feedbackCount > 1 ? "s" : ""}` : ""
                }`
              : "No reviews yet"
          }
        >
          {avgRating > 0 ? (
            <>
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {renderStars(avgRating)}
              </div>
              <span className="ml-1 text-xs text-muted-foreground">
                {feedbackCount > 0
                  ? `${avgRating.toFixed(1)} (${feedbackCount})`
                  : avgRating.toFixed(1)}
              </span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">No reviews yet</span>
          )}
        </div>

        {needsStoreChoice && !isOutOfStock && (
          <p className="mt-1 text-xs text-muted-foreground">
            {storeCount > 0
              ? `Sold in ${storeCount} store${storeCount > 1 ? "s" : ""}`
              : "Choose a store to see stock"}
          </p>
        )}

        <div className="mt-auto pt-3">
          <Button
            type="button"
            variant={needsStoreChoice ? "outline" : "default"}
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
      </div>
    </article>
  );
}

export default ShoppingProductTile;
