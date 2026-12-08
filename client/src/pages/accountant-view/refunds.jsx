import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { completeAccountantRefund, fetchAccountantRefunds } from "@/store/admin/accountant-slice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate, shortId } from "@/components/accountant-view/format";

export default function AccountantRefunds() {
  const dispatch = useDispatch();
  const { refunds, refundsLoading, error } = useSelector((state) => state.accountant);
  const [status, setStatus] = useState("due");
  const [selected, setSelected] = useState(null);
  const [providerReference, setProviderReference] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => dispatch(fetchAccountantRefunds({ status }));
  useEffect(() => { load(); }, [status]);

  const markRefunded = async (event) => {
    event.preventDefault();
    if (!selected || !providerReference.trim()) return;
    setSaving(true);
    const result = await dispatch(completeAccountantRefund({ id: selected._id, providerReference: providerReference.trim(), note: note.trim() }));
    setSaving(false);
    if (completeAccountantRefund.fulfilled.match(result)) {
      setSelected(null);
      setProviderReference("");
      setNote("");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Refunds</h1>
        <p className="text-sm text-muted-foreground">Track manual refunds processed through the Chapa dashboard.</p>
      </div>
      <div className="flex gap-2">
        {["due", "refunded"].map((tab) => (
          <Button key={tab} variant={status === tab ? "default" : "outline"} onClick={() => setStatus(tab)} className="capitalize">{tab}</Button>
        ))}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Card>
        <CardHeader><CardTitle>{status === "due" ? "Refunds due" : "Completed refunds"}</CardTitle></CardHeader>
        <CardContent>
          {refundsLoading ? <p className="text-sm text-muted-foreground">Loading refunds...</p> : refunds.length === 0 ? <p className="text-sm text-muted-foreground">No {status} refunds.</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Chapa reference</TableHead><TableHead>Reason</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {refunds.map((refund) => (
                  <TableRow key={refund._id}>
                    <TableCell className="font-mono text-xs">{shortId(refund.order?._id || refund.order)}</TableCell>
                    <TableCell>{refund.txRef || "—"}</TableCell>
                    <TableCell>{refund.reason}</TableCell>
                    <TableCell>{formatCurrency(Number(refund.amount || 0) / 100)}</TableCell>
                    <TableCell><Badge variant={refund.status === "due" ? "destructive" : "default"}>{refund.status}</Badge></TableCell>
                    <TableCell>{formatDate(refund.refundedAt || refund.createdAt)}</TableCell>
                    <TableCell>{refund.status === "due" ? <Button size="sm" onClick={() => setSelected(refund)}>Mark refunded</Button> : refund.providerReference || ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Record manual refund</DialogTitle></DialogHeader>
          <form onSubmit={markRefunded} className="space-y-4">
            <p className="text-sm text-muted-foreground">After refunding in Chapa, enter the reference shown in the Chapa dashboard.</p>
            <Input autoFocus required value={providerReference} onChange={(event) => setProviderReference(event.target.value)} placeholder="Chapa dashboard reference" />
            <textarea className="w-full rounded-md border bg-background px-3 py-2 text-sm" maxLength={1000} rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note" />
            <Button type="submit" disabled={saving || !providerReference.trim()}>{saving ? "Saving..." : "Confirm refunded"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
