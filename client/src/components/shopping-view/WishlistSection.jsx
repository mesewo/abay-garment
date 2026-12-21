import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchWishlist,
  removeWishlistProduct,
} from "@/store/shop/wishlist-slice";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { formatPrice, getEffectivePrice } from "@/lib/utils";

export default function WishlistSection() {
  const dispatch = useDispatch();
  const { products, status, error } = useSelector((state) => state.wishlist);
  const { toast } = useToast();

  useEffect(() => {
    if (status === "idle") dispatch(fetchWishlist());
  }, [dispatch, status]);

  async function handleRemove(productId) {
    try {
      await dispatch(removeWishlistProduct(productId)).unwrap();
      toast({ title: "Removed from wishlist" });
    } catch (requestError) {
      toast({
        title: "Could not update wishlist",
        description: requestError?.message || String(requestError),
        variant: "destructive",
      });
    }
  }

  if (status === "loading") {
    return <p className="text-muted-foreground">Loading your wishlist...</p>;
  }
  if (status === "failed" && products.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-destructive">{error || "Could not load your wishlist."}</p>
        <Button type="button" variant="outline" onClick={() => dispatch(fetchWishlist())}>
          Retry
        </Button>
      </div>
    );
  }
  if (products.length === 0) {
    return <p className="text-muted-foreground">Your wishlist is empty. Save products with the heart icon.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <article
          key={product._id}
          className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm"
        >
          <img
            src={product.image}
            alt={product.title}
            className="h-48 w-full object-cover"
          />
          <div className="space-y-3 p-4">
            <h3 className="font-semibold">{product.title}</h3>
            <p className="text-sm text-muted-foreground">
              {formatPrice(getEffectivePrice(product))}
            </p>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => handleRemove(product._id)}
            >
              Remove from wishlist
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}
