import { Minus, Plus, Trash } from "lucide-react";
import { Button } from "../ui/button";
import { useDispatch, useSelector } from "react-redux";
import { deleteCartItem, updateCartQuantity } from "@/store/shop/cart-slice";
import { useToast } from "../ui/use-toast";
import { formatPrice, getEffectivePrice } from "@/lib/utils";

function UserCartItemsContent({ cartItem }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const { toast } = useToast();

  const available =
    typeof cartItem?.availableStock === "number" ? cartItem.availableStock : null;
  const outOfStock = available === 0;
  const overStock = available !== null && cartItem?.quantity > available;
  const atLimit = available !== null && cartItem?.quantity >= available;

  function handleUpdateQuantity(getCartItem, typeOfAction) {
    if (typeOfAction === "plus" && atLimit) {
      toast({
        title:
          available === 0
            ? "This item is out of stock"
            : `Only ${available} available for this item`,
        variant: "destructive",
      });
      return;
    }

    dispatch(
      updateCartQuantity({
        userId: user?.id,
        productId: getCartItem?.productId,
        storeId: getCartItem?.storeId,
        quantity:
          typeOfAction === "plus"
            ? getCartItem?.quantity + 1
            : getCartItem?.quantity - 1,
      })
    ).then((data) => {
      if (data?.payload?.success) return;
      toast({
        title:
          data?.payload?.message ||
          data?.error?.message ||
          "Could not update the cart",
        variant: "destructive",
      });
    });
  }

  function handleCartItemDelete(getCartItem) {
    dispatch(
      deleteCartItem({ userId: user?.id, productId: getCartItem?.productId, storeId: getCartItem?.storeId })
    ).then((data) => {
      if (data?.payload?.success) {
        toast({
          title: "Cart item is deleted successfully",
        });
      } else {
        toast({
          title:
            data?.payload?.message ||
            data?.error?.message ||
            "Could not remove the item",
          variant: "destructive",
        });
      }
    });
  }

  const effectivePrice = getEffectivePrice(cartItem);
  const hasSale = Number(cartItem?.salePrice) > 0 && Number(cartItem?.salePrice) !== Number(cartItem?.price);

  return (
    <div className="flex items-center space-x-4">
      <img
        src={cartItem?.image}
        alt={cartItem?.title || "Product image"}
        className="w-20 h-20 rounded object-cover"
      />
      <div className="flex-1">
        <h3 className="font-extrabold">{cartItem?.title}</h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
          <span>{formatPrice(effectivePrice)} each</span>
          {hasSale && (
            <span className="line-through">{formatPrice(cartItem.price)}</span>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <Button
            variant="outline"
            className="h-8 w-8 rounded-full"
            size="icon"
            disabled={cartItem?.quantity <= 1}
            onClick={() => handleUpdateQuantity(cartItem, "minus")}
            aria-label={`Decrease quantity for ${cartItem?.title || "item"}`}
          >
            <Minus className="w-4 h-4" />
            <span className="sr-only">Decrease</span>
          </Button>
          <span className="font-semibold">{cartItem?.quantity}</span>
          <Button
            variant="outline"
            className="h-8 w-8 rounded-full"
            size="icon"
            disabled={atLimit}
            onClick={() => handleUpdateQuantity(cartItem, "plus")}
            aria-label={`Increase quantity for ${cartItem?.title || "item"}`}
          >
            <Plus className="w-4 h-4" />
            <span className="sr-only">Increase</span>
          </Button>
        </div>
        {outOfStock ? (
          <p className="mt-1 text-xs text-red-600">
            Out of stock - remove this item to check out
          </p>
        ) : overStock ? (
          <p className="mt-1 text-xs text-red-600">
            Only {available} left - lower the quantity to check out
          </p>
        ) : available !== null && available <= 5 ? (
          <p className="mt-1 text-xs text-amber-600">Only {available} left</p>
        ) : null}
      </div>
      <div className="flex flex-col items-end">
        <p className="font-semibold">
          {formatPrice(effectivePrice * cartItem?.quantity)}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => handleCartItemDelete(cartItem)}
          className="h-8 w-8 mt-1 text-muted-foreground hover:text-destructive"
          aria-label={`Remove ${cartItem?.title || "item"} from cart`}
        >
          <Trash className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export default UserCartItemsContent;
