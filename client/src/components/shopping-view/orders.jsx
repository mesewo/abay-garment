import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Dialog } from "../ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import ShoppingOrderDetailsView from "./order-details";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllOrdersByUserId,
  getOrderDetails,
  resetOrderDetails,
} from "@/store/shop/order-slice";
import { Badge } from "../ui/badge";
import axios from "axios";
import { useToast } from "@/components/ui/use-toast";
import { formatPrice } from "@/lib/utils";

function ShoppingOrders() {
  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { orderList, orderDetails } = useSelector((state) => state.shopOrder);
  const { toast } = useToast();

  function handleFetchOrderDetails(getId) {
    dispatch(getOrderDetails(getId));
  }

  async function handleCheckPayment(order) {
    try {
      const { data } = await axios.post("/api/payment/verify", {
        reference: order.tx_ref,
      });
      toast({ title: data.message || "Payment confirmed." });
      if (user?.id) dispatch(getAllOrdersByUserId(user.id));
    } catch (error) {
      toast({
        title: error.response?.data?.message || "Could not confirm this payment.",
        variant: "destructive",
      });
    }
  }

  useEffect(() => {
    if (user?.id) {
      dispatch(getAllOrdersByUserId(user.id)).then((result) => {
        if (result.meta.requestStatus === "rejected") {
          toast({
            title: result.payload?.message || "Could not load your orders",
            variant: "destructive",
          });
        }
      });
    }
  }, [dispatch, toast, user?.id]);

  useEffect(() => {
    if (orderDetails !== null) setOpenDetailsDialog(true);
  }, [orderDetails]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Order History</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Order Date</TableHead>
              <TableHead>Order Status</TableHead>
              <TableHead>Payment Status</TableHead>
              <TableHead>Order Price</TableHead>
              <TableHead>
                <span className="sr-only">Details</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orderList && orderList.length > 0
              ? [...orderList]
                  .sort(
                    (a, b) =>
                      new Date(b.orderDate || b.createdAt) -
                      new Date(a.orderDate || a.createdAt)
                  )
                  .map((orderItem) => (
                    <TableRow key={orderItem?._id}>
                      <TableCell>{orderItem?._id}</TableCell>
                      <TableCell>
                        {String(orderItem?.orderDate || orderItem?.createdAt || "").split("T")[0]}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`py-1 px-3 ${
                            orderItem?.orderStatus === "confirmed"
                              ? "bg-green-500"
                              : orderItem?.orderStatus === "rejected"
                              ? "bg-red-600"
                              : "bg-black"
                          }`}
                        >
                          {orderItem?.orderStatus}
                        </Badge>
                        {orderItem?.needsRefund && <p className="mt-1 text-xs text-amber-700">Refund being processed by the shop</p>}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`py-1 px-3 ${
                            orderItem?.paymentStatus === "paid"
                              ? "bg-green-500"
                              : "bg-amber-500"
                          }`}
                        >
                          {orderItem?.paymentStatus || "pending"}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatPrice(orderItem?.totalAmount)}</TableCell>
                      <TableCell className="flex gap-2">
                        <Button onClick={() => handleFetchOrderDetails(orderItem?._id)}>
                          View Details
                        </Button>
                        {orderItem?.paymentMethod === "chapa" &&
                          orderItem?.paymentStatus === "pending" &&
                          orderItem?.orderStatus === "pending" &&
                          orderItem?.tx_ref && (
                            <Button
                              variant="outline"
                              onClick={() => handleCheckPayment(orderItem)}
                            >
                              Check payment
                            </Button>
                          )}
                      </TableCell>
                    </TableRow>
                  ))
              : null}
          </TableBody>
        </Table>
        <Dialog
          open={openDetailsDialog}
          onOpenChange={() => {
            setOpenDetailsDialog(false);
            dispatch(resetOrderDetails());
          }}
        >
          {orderDetails && <ShoppingOrderDetailsView orderDetails={orderDetails} />}
        </Dialog>
      </CardContent>
    </Card>
  );
}

export default ShoppingOrders;
