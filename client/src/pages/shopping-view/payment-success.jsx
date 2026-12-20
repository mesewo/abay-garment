import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import { clearCart } from "@/store/shop/cart-slice";
import { clearBulkCart } from "@/store/shop/bulkcart-slice";
import { Button } from "@/components/ui/button";
import { QRCode } from "react-qr-code";
import StoreLocationsMap from "@/components/shopping-view/StoreLocationsMap";

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [status, setStatus] = useState("Verifying payment...");
  const [error, setError] = useState(null);
  const [orderIds, setOrderIds] = useState([]);
  const [refundOrderIds, setRefundOrderIds] = useState([]);
  const [storeLocations, setStoreLocations] = useState([]);
  const [storeLocationsLoading, setStoreLocationsLoading] = useState(false);
  const [storeLocationsError, setStoreLocationsError] = useState("");
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (verificationStarted.current) return;
    verificationStarted.current = true;
    const verify = async () => {
      // Chapa may return an HTML-escaped query separator as a literal "amp;" key.
      const reference =
        searchParams.get("tx_ref") ||
        searchParams.get("amp;tx_ref") ||
        searchParams.get("trx_ref") ||
        searchParams.get("amp;trx_ref") ||
        localStorage.getItem("last_tx_ref");
      const savedOrderIds = sessionStorage.getItem("currentOrderIds");
      let savedOrderIdsList = [];
      try {
        const parsedOrderIds = JSON.parse(savedOrderIds || "[]");
        savedOrderIdsList = Array.isArray(parsedOrderIds)
          ? parsedOrderIds
          : parsedOrderIds
          ? [parsedOrderIds]
          : [];
      } catch {
        if (savedOrderIds) savedOrderIdsList = [savedOrderIds];
      }

      if (!savedOrderIdsList.length) {
        const savedOrderId = sessionStorage.getItem("currentOrderId");
        try {
          const parsedOrderId = savedOrderId ? JSON.parse(savedOrderId) : null;
          if (parsedOrderId) savedOrderIdsList = [parsedOrderId];
        } catch {
          if (savedOrderId) savedOrderIdsList = [savedOrderId];
        }
      }

      try {
        const { data } = await axios.post("/api/payment/verify", {
          ...(reference
            ? { reference }
            : savedOrderIdsList.length
              ? { orderId: savedOrderIdsList[0] }
              : { latest: true }),
        });
        if (!data.success || !data.orderIds?.length) {
          setError(data.message || "We could not verify this payment.");
          setStatus(null);
          return;
        }

        setOrderIds(data.orderIds);
        setRefundOrderIds(data.refundOrderIds || []);
        const refundedIds = new Set((data.refundOrderIds || []).map(String));
        const confirmedOrderIds = data.orderIds.filter((id) => !refundedIds.has(String(id)));
        if (confirmedOrderIds.length) {
          setStoreLocationsLoading(true);
          try {
            const orderDetails = await Promise.all(
              confirmedOrderIds.map((id) => axios.get(`/api/shop/order/details/${id}`))
            );
            const uniqueStores = new Map();
            for (const response of orderDetails) {
              const store = response.data.data.storeLocation;
              if (store?._id) uniqueStores.set(String(store._id), store);
            }
            setStoreLocations([...uniqueStores.values()]);
          } catch {
            setStoreLocationsError("Your store location could not be loaded. You can find it in your order details.");
          } finally {
            setStoreLocationsLoading(false);
          }
        }
        setStatus(null);
        localStorage.removeItem("last_tx_ref");
        sessionStorage.removeItem("currentOrderIds");
        sessionStorage.removeItem("currentOrderId");
        dispatch(clearCart());
        dispatch(clearBulkCart());
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to verify payment. Please contact support."
        );
        setStatus(null);
      }
    };

    verify();
  }, [dispatch, searchParams]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Payment verification failed</h1>
        <p className="mt-3 text-muted-foreground">{error}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => navigate("/shop/checkout")}>Try again</Button>
          <Button variant="outline" onClick={() => navigate("/shop/account?section=orders")}>
            View my orders
          </Button>
        </div>
      </div>
    );
  }

  if (status) {
    return <div className="p-8 text-center text-muted-foreground">{status}</div>;
  }

  const refundSet = new Set(refundOrderIds.map(String));
  const confirmedIds = orderIds.filter((id) => !refundSet.has(String(id)));
  const allRefund = confirmedIds.length === 0;

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <h1 className={`mb-2 text-2xl font-bold ${allRefund ? "text-destructive" : ""}`}>
        {allRefund ? "Payment received, but your items are unavailable" : "Payment Successful!"}
      </h1>

      {refundSet.size > 0 && (
        <p className="mb-6 max-w-md rounded-md border border-destructive/30 bg-destructive/5 p-3 text-center text-sm">
          {allRefund
            ? "Your payment arrived after the items were released and they are no longer in stock. "
            : "Some of the items in your checkout are no longer in stock. "}
          Your refund is being processed by the shop for {allRefund ? "this order" : "those orders"}. Keep the order number
          {refundSet.size > 1 ? "s" : ""}:{" "}
          <span className="font-mono">
            {[...refundSet].map((id) => id.slice(-8)).join(", ")}
          </span>
          .
        </p>
      )}

      {!allRefund && (
        <>
          <p className="mb-6 max-w-md text-center text-muted-foreground">
            Show this QR code at the branch to collect your order. You can also find it
            later under Account &gt; Orders.
          </p>
          <div className="rounded-xl bg-white p-4 shadow-md">
            <div className="flex flex-wrap justify-center gap-4">
              {confirmedIds.map((id) => (
                <div key={id} className="flex flex-col items-center gap-2">
                  <QRCode
                    value={String(id)}
                    style={{ height: "auto", maxWidth: "220px", width: "100%" }}
                  />
                  <span className="font-mono text-xs text-muted-foreground">
                    Order {String(id).slice(-8)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-8 w-full max-w-3xl">
            {storeLocationsLoading && (
              <p className="text-center text-sm text-muted-foreground">Loading your store location...</p>
            )}
            {storeLocationsError && (
              <p role="alert" className="text-center text-sm text-destructive">{storeLocationsError}</p>
            )}
            {storeLocations.length > 0 && (
              <StoreLocationsMap
                title="Your order's store location"
                locations={storeLocations}
                includeFactory={false}
                mapHeightClassName="h-72"
              />
            )}
          </div>
        </>
      )}

      <div className="mt-6 flex gap-3">
        <Button onClick={() => navigate("/shop/account?section=orders")}>View my orders</Button>
        <Button variant="outline" onClick={() => navigate("/shop/home")}>
          Continue shopping
        </Button>
      </div>
    </div>
  );
}
