import { useEffect, useState } from "react";
import { CheckCircle2, HandCoins } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { buildUpiUri, openNativeUpi } from "../../lib/upi";
import { formatCurrency } from "../../lib/utils";
import type { FundPayment } from "../../types";
import { Button, Input, Modal } from "../ui";

export function UpiPayModal({
  payment,
  onClose,
}: {
  payment: FundPayment | null;
  onClose: () => void;
}) {
  const { markFundPaymentPaid } = useStore();
  const { success, error } = useToast();
  const [upiReference, setUpiReference] = useState("");

  useEffect(() => {
    setUpiReference("");
  }, [payment?.id]);

  function openIntent() {
    if (!payment) return;
    const uri = buildUpiUri({
      upiId: payment.upiId,
      payeeName: payment.payeeName,
      amount: payment.amount,
      note: `${payment.reference} ${payment.purpose}`,
    });
    const native = openNativeUpi(uri);
    if (!native) {
      navigator.clipboard?.writeText(uri).catch(() => undefined);
    }
    success(
      native ? "Opening UPI app" : "UPI payment link ready",
      native
        ? "Complete the payment in your UPI app, then paste the transaction reference."
        : "On a phone or the Android field app this opens the UPI app. The payment link was copied for this browser.",
    );
  }

  function confirm() {
    if (!payment) return;
    const result = markFundPaymentPaid(payment.id, upiReference);
    if (!result.ok) {
      error("Couldn't record payment", result.error);
      return;
    }
    success(
      "UPI payment recorded",
      `${formatCurrency(payment.amount)} to ${payment.payeeName} synced to the organizer ledger and audit trail.`,
    );
    onClose();
  }

  return (
    <Modal
      open={Boolean(payment)}
      onClose={onClose}
      title={payment ? `Send ${formatCurrency(payment.amount)} via UPI` : "UPI payment"}
      description="Open your UPI app to pay, then add the transaction reference. Every record is synced to the organizer dashboard."
      size="md"
    >
      {payment ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-sand bg-cream/40 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-muted">Payee</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">{payment.payeeName}</p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{payment.upiId}</p>
              </div>
              <p className="text-lg font-semibold text-ink">{formatCurrency(payment.amount)}</p>
            </div>
            <p className="mt-3 text-[10.5px] leading-4 text-ink-muted">{payment.purpose}</p>
            <p className="mt-1 text-[10px] text-ink-muted">
              Requested by {payment.volunteerName} · {payment.reference}
            </p>
          </div>
          <Button
            variant="outline"
            fullWidth
            onClick={openIntent}
            leadingIcon={<HandCoins className="h-4 w-4" />}
          >
            Open or copy UPI payment link
          </Button>
          <Input
            label="UPI transaction reference"
            required
            value={upiReference}
            onChange={(event) => setUpiReference(event.target.value)}
            placeholder="e.g. UPI-928471 or the 12-digit UTR"
            hint="Stored on the payout, expenditure record and audit trail."
          />
          <p className="rounded-xl bg-amber-50 p-3 text-[10px] leading-4 text-amber-700">
            Demo note: no real money moves in this browser demo. Linking to a UPI app works on supported mobile devices; recording the reference completes the ledger entry.
          </p>
          <div className="flex justify-end gap-2 border-t border-sand pt-4">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button
              variant="primary"
              onClick={confirm}
              disabled={upiReference.trim().length < 4}
              leadingIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Confirm payment recorded
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
