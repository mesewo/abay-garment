import { Avatar, AvatarFallback } from "../ui/avatar";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
import { Separator } from "../ui/separator";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { useDispatch, useSelector } from "react-redux";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { addToBulkCart, fetchBulkCartItems } from "@/store/shop/bulkcart-slice"; // <-- import bulk cart actions
import { useToast } from "../ui/use-toast";
import { setProductDetails } from "@/store/shop/products-slice";
import { Label } from "../ui/label";
import StarRatingComponent from "../common/star-rating";
import { useEffect, useMemo, useState } from "react";
import { Store as StoreIcon } from "lucide-react";
import { addFeedback, getFeedbackDetails } from "@/store/shop/feedback-slice";
import { getAllOrdersByUserId } from "@/store/shop/order-slice";
import { fetchStoreProductStock } from "@/store/shop/products-slice";
import { useNavigate } from "react-router-dom";
import {
  formatPrice,
  getDiscountPercent,
  getEffectivePrice,
} from "@/lib/utils";

const MIN_BULK_QUANTITY = 10; // Minimum quantity for bulk requests

function ProductDetailsDialog({
  open,
  setOpen,
  productDetails,
  storeId,
  isBulk,
}) {
  const effectivePrice = getEffectivePrice(productDetails);
  const hasSale = effectivePrice > 0 && effectivePrice !== Number(productDetails?.price);
  const discountPercent = hasSale
    ? getDiscountPercent(productDetails?.price, effectivePrice)
    : 0;
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [rating, setRating] = useState(0);
  const dispatch = useDispatch();
  const [storeStock, setStoreStock] = useState(null);
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const { user } = useSelector((state) => state.auth);
  const { cartItems } = useSelector((state) => state.shopCart);
  const { feedbackDetails } = useSelector((state) => state.shopFeedback);
  const userOrders = useSelector((state) => state.shopOrder.orderList);
  const [bulkQuantity, setBulkQuantity] = useState(MIN_BULK_QUANTITY || 10);
  const { toast } = useToast();
  const { bulkCartItems } = useSelector((state) => state.bulkCart);
  const navigate = useNavigate();

  // A store is either fixed by the page (store page, bulk page) or chosen
  // here by the customer (home, search, landing: lists with no store context).
  const needsStorePicker = !storeId && !isBulk;
  const availability = useMemo(
    () =>
      Array.isArray(productDetails?.availability)
        ? productDetails.availability
        : [],
    [productDetails]
  );
  const activeStoreId = storeId || selectedStoreId || "";
  const activeStore = availability.find((s) => s.storeId === activeStoreId);

  // Reset the choice whenever a different product is opened.
  useEffect(() => {
    setSelectedStoreId("");
    setStoreStock(null);
  }, [productDetails?._id]);

  // Auto-select when only one store sells it.
  useEffect(() => {
    if (needsStorePicker && !selectedStoreId && availability.length === 1) {
      setSelectedStoreId(availability[0].storeId);
    }
  }, [needsStorePicker, selectedStoreId, availability]);

  // Handle rating change
  function handleRatingChange(getRating) {
    setRating(getRating);
  }

  // Add to cart logic (normal cart)
  function handleAddToCart(getCurrentProductId, getTotalStock) {
    if (!user?.id) {
      navigate("/auth/login");
      return;
    }
    if (!activeStoreId) {
      toast({
        title: "Choose a store first",
        description: "Pick the store you want to buy this product from.",
        variant: "destructive",
      });
      return;
    }
    let getCartItems = cartItems.items || [];
    if (getCartItems.length) {
      const indexOfCurrentItem = getCartItems.findIndex(
        (item) =>
          item.productId === getCurrentProductId &&
          String(item.storeId || "") === String(activeStoreId)
      );
      if (indexOfCurrentItem > -1) {
        const getQuantity = getCartItems[indexOfCurrentItem].quantity;
        if (
          typeof getTotalStock === "number" &&
          getQuantity + 1 > getTotalStock
        ) {
          toast({
            title: `Only ${getTotalStock} available for this item`,
            variant: "destructive",
          });
          return;
        }
      }
    }

    dispatch(
      addToCart({
        userId: user?.id,
        productId: getCurrentProductId,
        quantity: 1,
        storeId: activeStoreId,
        sellerId: productDetails?.sellerId,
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

  // Add to bulk cart logic (NEW)
  const handleBulkRequest = async (productId) => {
    if (!user?.id) {
      navigate("/auth/login"); 
      return;
    }
    const quantity = Number(bulkQuantity) || MIN_BULK_QUANTITY;
    const stock =
      typeof storeStock === "number"
        ? storeStock
        : typeof productDetails?.quantity === "number"
        ? productDetails.quantity
        : typeof productDetails?.totalStock === "number"
        ? productDetails.totalStock
        : null;

    if (quantity < MIN_BULK_QUANTITY) {
      toast({
        title: `Minimum order is ${MIN_BULK_QUANTITY} units.`,
        variant: "destructive",
      });
      return;
    }
    if (quantity > stock) {
      toast({
        title: `Only ${stock} units available in stock.`,
        variant: "destructive",
      });
      return;
    }
    // Use Redux bulk cart
    dispatch(
      addToBulkCart({
        userId: user?.id,
        productId,
        quantity,
      })
    )
      .then((res) => {
        if (res?.payload?.success) {
          dispatch(fetchBulkCartItems(user?.id));
          toast({ title: "Added to bulk cart." });
        } else {
          toast({
            title: res?.payload?.message || "Failed to add to bulk cart.",
            description: JSON.stringify(res?.payload, null, 2),
            variant: "destructive",
          });
        }
      })
      .catch((err) => {
        toast({
          title: "Error adding to bulk cart.",
          description: err?.message || JSON.stringify(err, null, 2),
          variant: "destructive",
        });
      });
  };

  // Handle dialog close
  function handleDialogClose() {
    setOpen(false);
    dispatch(setProductDetails());
    setRating(0);
    setFeedbackMsg("");
  }

  // Add feedback logic
  async function handleAddFeedback() {
    if (!user?.id) {
      navigate("/auth/login");
      return;
    }
    if (rating < 1) {
      toast({
        title: "Please select a star rating first.",
        variant: "destructive",
      });
      return;
    }
    if (!feedbackMsg.trim()) {
      toast({
        title: "Please write a short review.",
        variant: "destructive",
      });
      return;
    }
    const userOrder = userOrders?.find((order) => {
      const items = order?.orderItems?.length
        ? order.orderItems
        : order?.cartItems || [];
      return (
        ["delivered", "completed", "approved", "confirmed"].includes(
          order.orderStatus
        ) &&
        Array.isArray(items) &&
        items.some(
          (item) => String(item.productId) === String(productDetails?._id)
        )
      );
    });
    const orderId = userOrder?._id;

    if (!orderId) {
      toast({
        title:
          "You must purchase and try this product before leaving feedback.",
        variant: "destructive",
      });
      return;
    }

    const result = await dispatch(
      addFeedback({
        productId: productDetails?._id,
        userId: user?.id,
        orderId: orderId,
        userName: user?.userName,
        comment: feedbackMsg.trim(),
        rating: rating,
      })
    );

    const { success, message } = result?.payload || {};
    if (success) {
      setRating(0);
      setFeedbackMsg("");
      dispatch(getFeedbackDetails(productDetails?._id));
      toast({
        title: "Feedback submitted! It will be visible after approval.",
      });
      // Automatically close the dialog after a short delay
      setTimeout(() => {
        handleDialogClose();
      }, 1000);
    } else {
      toast({
        title: message || "Failed to submit feedback.",
        variant: "destructive",
      });
    }
  }

  // Fetch user orders on mount
  useEffect(() => {
    if (user?.id) {
      dispatch(getAllOrdersByUserId(user.id));
    }
  }, [user, dispatch]);

  // Fetch feedback details when product changes
  useEffect(() => {
    if (productDetails !== null)
      dispatch(getFeedbackDetails(productDetails?._id));
  }, [productDetails, dispatch]);

  // Fetch store stock when product or store changes
  useEffect(() => {
    if (!productDetails?._id || !activeStoreId) {
      setStoreStock(null);
      return;
    }
    let cancelled = false;
    dispatch(
      fetchStoreProductStock({
        productId: productDetails._id,
        storeId: activeStoreId,
      })
    ).then((res) => {
      if (!cancelled) setStoreStock(res?.payload?.quantity ?? 0);
    });
    return () => {
      cancelled = true;
    };
  }, [productDetails, activeStoreId, dispatch]);

  // Only show approved feedback
  const approvedFeedback =
    feedbackDetails && feedbackDetails.length > 0
      ? feedbackDetails.filter((item) => item.status === "approved")
      : [];

  const averageFeedback =
    approvedFeedback.length > 0
      ? approvedFeedback.reduce((sum, item) => sum + item.rating, 0) /
        approvedFeedback.length
      : 0;

  const stock =
    typeof storeStock === "number"
      ? storeStock
      : needsStorePicker
      ? activeStore?.quantity ?? null
      : typeof productDetails?.quantity === "number"
      ? productDetails.quantity
      : typeof productDetails?.totalStock === "number"
      ? productDetails.totalStock
      : null;

  const stockChipClass =
    stock === 0
      ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
      : stock !== null && stock < 10
      ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
      : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300";

  return (
    <Dialog open={open} onOpenChange={handleDialogClose}>
      <DialogContent className="max-h-[92vh] w-[95vw] max-w-[95vw] gap-6 overflow-y-auto p-5 sm:max-w-[90vw] sm:p-8 md:grid-cols-2 lg:max-w-5xl lg:gap-10 lg:p-10">
        <DialogTitle className="sr-only">
          {productDetails?.title || "Product details"}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Product details, pricing, availability, purchase options, and customer
          reviews.
        </DialogDescription>

        {/* Product Image */}
        <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-gray-50 shadow-sm dark:bg-gray-900">
          <img
            src={productDetails?.image}
            alt={productDetails?.title || "Product image"}
            width={600}
            height={600}
            className="aspect-square w-full rounded-xl object-cover"
          />
        </div>
        {/* Product Info & Actions */}
        <div className="flex h-full flex-col">
          <div>
            <h1 className="mb-2 text-2xl font-extrabold sm:text-3xl">
              {productDetails?.title}
            </h1>
            <p className="mb-4 text-base leading-relaxed text-muted-foreground">
              {productDetails?.description}
            </p>
          </div>
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-3xl font-bold text-primary">
              {formatPrice(effectivePrice)}
            </p>
            {hasSale && (
              <>
                <p className="text-lg text-muted-foreground line-through">
                  {formatPrice(productDetails?.price)}
                </p>
                {discountPercent > 0 && (
                  <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                    Save {discountPercent}%
                  </Badge>
                )}
              </>
            )}
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5">
              <StarRatingComponent rating={averageFeedback} />
            </div>
            <span className="text-sm text-muted-foreground">
              {approvedFeedback.length > 0
                ? `${averageFeedback.toFixed(1)} · ${approvedFeedback.length} review${
                    approvedFeedback.length > 1 ? "s" : ""
                  }`
                : "No reviews yet"}
            </span>
          </div>
          {/* Remaining Stock */}
          <div className="mb-4">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${stockChipClass}`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-current"
                aria-hidden="true"
              />
              {needsStorePicker && !activeStoreId
                ? availability.length === 0
                  ? "Not on sale in any store yet"
                  : `Available in ${availability.length} store${
                      availability.length > 1 ? "s" : ""
                    }`
                : stock === 0
                ? "Out of stock"
                : stock !== null
                ? stock < 10
                  ? `Only ${stock} left in stock`
                  : `In stock: ${stock}`
                : "Connecting to store stock..."}
            </span>
          </div>
          {needsStorePicker && availability.length > 0 && (
            <fieldset className="mb-4">
              <legend className="mb-2 text-sm font-semibold">
                Buy from which store?
              </legend>
              <div className="grid gap-2">
                {availability.map((s) => {
                  const checked = s.storeId === activeStoreId;
                  return (
                    <label
                      key={s.storeId}
                      className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors ${
                        checked
                          ? "border-primary bg-primary/5"
                          : "hover:bg-muted"
                      }`}
                    >
                      <input
                        type="radio"
                        name="store-choice"
                        value={s.storeId}
                        checked={checked}
                        onChange={() => setSelectedStoreId(s.storeId)}
                        className="h-4 w-4 accent-[hsl(var(--primary))]"
                      />
                      <StoreIcon
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {s.storeName}
                        </span>
                        {s.location && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {s.location}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {s.quantity < 10
                          ? `Only ${s.quantity} left`
                          : `${s.quantity} in stock`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
          {isBulk && (
            <div className="mb-3">
              <Label htmlFor="bulk-quantity">Quantity</Label>
              <Input
                id="bulk-quantity"
                type="number"
                min={MIN_BULK_QUANTITY || 1}
                max={stock}
                value={bulkQuantity}
                onChange={(e) => setBulkQuantity(e.target.value)}
                className="w-32"
              />
            </div>
          )}
          <div className="mb-5">
            {needsStorePicker && availability.length === 0 ? (
              <Button className="w-full" disabled>
                Not available in any store
              </Button>
            ) : stock === 0 ? (
              <Button className="w-full opacity-60 cursor-not-allowed" disabled>
                Out of Stock
              </Button>
            ) : isBulk ? (
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700"
                onClick={() => {
                  handleBulkRequest(productDetails?._id);
                }}
              >
                Add to Bulk Cart
              </Button>
            ) : (
              <Button
                className="w-full"
                disabled={needsStorePicker && !activeStoreId}
                onClick={() => handleAddToCart(productDetails?._id, stock)}
              >
                {needsStorePicker && !activeStoreId
                  ? "Choose a store first"
                  : activeStore
                  ? `Add to cart from ${activeStore.storeName}`
                  : "Add to Cart"}
              </Button>
            )}
          </div>
          <Separator className="my-4" />
          {/* Feedback Section */}
          <div className="mb-2 max-h-[320px] overflow-auto pr-1">
            <h2 className="mb-4 text-lg font-bold">
              Reviews ({approvedFeedback.length})
            </h2>
            <div className="grid gap-5">
              {approvedFeedback.length > 0 ? (
                approvedFeedback.map((feedbackItem) => (
                  <div className="flex gap-3" key={feedbackItem._id}>
                    <Avatar className="h-9 w-9 border">
                      <AvatarFallback>
                        {feedbackItem?.userName?.[0]?.toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid gap-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">
                          {feedbackItem?.userName}
                        </h3>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <StarRatingComponent rating={feedbackItem?.rating} />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {feedbackItem.comment}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No reviews yet. Be the first to share your experience.
                </p>
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <Label htmlFor="feedbackMsg">Write a review</Label>
            <div className="flex gap-1">
              <StarRatingComponent
                rating={rating}
                handleRatingChange={handleRatingChange}
              />
            </div>
            <Input
              id="feedbackMsg"
              name="feedbackMsg"
              value={feedbackMsg}
              maxLength={500}
              onChange={(event) => setFeedbackMsg(event.target.value)}
              placeholder="Share your experience with this product..."
            />
            <Button
              onClick={handleAddFeedback}
              disabled={rating < 1 || feedbackMsg.trim() === ""}
            >
              Submit review
            </Button>
            <span className="text-xs text-muted-foreground">
              {rating < 1
                ? "Select a star rating and write a short review to submit."
                : "Your review will be visible after approval."}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ProductDetailsDialog;
