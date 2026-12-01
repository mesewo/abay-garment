import { Minus, Plus, Trash } from "lucide-react";
import { Button } from "../ui/button";
import { useDispatch, useSelector } from "react-redux";
import { deleteCartItem, updateCartQuantity } from "@/store/shop/cart-slice";
import { useToast } from "../ui/use-toast";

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
      deleteCartItem({ userId: user?.id, productId: getCartItem?.productId })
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

  return (
    <div className="flex items-center space-x-4">
      <img
        src={cartItem?.image}
        alt={cartItem?.title}
        className="w-20 h-20 rounded object-cover"
      />
      <div className="flex-1">
        <h3 className="font-extrabold">{cartItem?.title}</h3>
        <div className="flex items-center gap-2 mt-1">
          <Button
            variant="outline"
            className="h-8 w-8 rounded-full"
            size="icon"
            disabled={cartItem?.quantity <= 1}
            onClick={() => handleUpdateQuantity(cartItem, "minus")}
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
          Br
          {(
            (cartItem?.salePrice > 0 ? cartItem?.salePrice : cartItem?.price) *
            cartItem?.quantity
          ).toFixed(2)}
        </p>
        <Trash
          onClick={() => handleCartItemDelete(cartItem)}
          className="cursor-pointer mt-1"
          size={20}
        />
      </div>
    </div>
  );
}

export default UserCartItemsContent;
