import { useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
import { SheetContent, SheetHeader, SheetTitle } from "../ui/sheet";
import BulkCartItemsContent from "./bulk-cart-items-content";
import { formatPrice, getEffectivePrice } from "@/lib/utils";

function BulkCartWrapper({ bulkCartItems, setOpenBulkCartSheet }) {
  const navigate = useNavigate();

  const totalBulkCartAmount =
    bulkCartItems && bulkCartItems.length > 0
      ? bulkCartItems.reduce(
          (sum, currentItem) =>
            sum + getEffectivePrice(currentItem) * currentItem?.quantity,
          0
        )
      : 0;

  return (
    <SheetContent className="overflow-y-auto sm:max-w-md">
      <SheetHeader>
        <SheetTitle>Your Bulk Cart</SheetTitle>
      </SheetHeader>
      <div className="mt-8 space-y-4">
        {bulkCartItems && bulkCartItems.length > 0
          ? bulkCartItems.map((item) => (
              <BulkCartItemsContent key={item._id || item.productId} cartItem={item} />
            ))
          : <div className="text-center text-sm text-muted-foreground py-8">Bulk cart is empty.</div>}
      </div>
      <div className="mt-8 space-y-4">
        <div className="flex justify-between">
          <span className="font-bold">Total</span>
          <span className="font-bold">{formatPrice(totalBulkCartAmount)}</span>
        </div>
      </div>

      <Button
        onClick={() => {
          navigate("/shop/bulk-checkout");
          setOpenBulkCartSheet(false);
        }}
        className="w-full mt-6"
      >
        Bulk Checkout
      </Button>
    </SheetContent>
  );
}

export default BulkCartWrapper;
