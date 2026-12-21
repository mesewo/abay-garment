import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ShoppingCart } from "lucide-react";
import { Button } from "../ui/button";
import { SheetContent, SheetHeader, SheetTitle } from "../ui/sheet";
import UserCartItemsContent from "./cart-items-content";
import { formatPrice, getEffectivePrice } from "@/lib/utils";

function UserCartWrapper({ cartItems, setOpenCartSheet }) {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const totalCartAmount =
    cartItems && cartItems.length > 0
      ? cartItems.reduce(
          (sum, currentItem) =>
            sum + getEffectivePrice(currentItem) * currentItem?.quantity,
          0
        )
      : 0;

  const hasStockProblem =
    cartItems?.some(
      (item) =>
        typeof item?.availableStock === "number" &&
        item.quantity > item.availableStock
    ) || false;

  return (
    <SheetContent className="overflow-y-auto sm:max-w-md">
      <SheetHeader>
        <SheetTitle className="text-left">Your Cart</SheetTitle>
      </SheetHeader>
      <div className="mt-8 space-y-4">
        {cartItems && cartItems.length > 0 ? (
          cartItems.map((item) => (
            <UserCartItemsContent
              key={`${item.productId}:${item.storeId}`}
              cartItem={item}
            />
          ))
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed px-4 py-10 text-center">
            <ShoppingCart
              className="mb-3 h-10 w-10 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-medium">Your cart is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add products to see them here.
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setOpenCartSheet(false);
                navigate(user?.id ? "/shop/home" : "/");
              }}
            >
              Continue shopping
            </Button>
          </div>
        )}
      </div>
      <div className="mt-8 space-y-4">
        <div className="flex justify-between">
          <span className="font-bold">Total</span>
          <span className="font-bold">{formatPrice(totalCartAmount)}</span>
        </div>
      </div>
      <Button
        disabled={hasStockProblem || !cartItems?.length}
        onClick={() => {
          navigate(user?.id ? "/shop/checkout" : "/auth/login");
          setOpenCartSheet(false);
        }}
        className="w-full mt-6"
      >
        Checkout
      </Button>
      {hasStockProblem && (
        <p className="mt-4 text-sm text-red-600">
          Some items are out of stock or above what is available. Fix them to
          continue.
        </p>
      )}
    </SheetContent>
  );
}

export default UserCartWrapper;
