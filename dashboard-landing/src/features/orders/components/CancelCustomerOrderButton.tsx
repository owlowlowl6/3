"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, LoaderCircle, X, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  orderNumber: number;
};

export default function CancelCustomerOrderButton({ orderNumber }: Props) {
  const router = useRouter();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirmCancel() {
    setIsCancelling(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase
        .schema("ecommerce")
        .rpc("cancel_customer_order", { p_order_number: orderNumber });

      if (rpcError) throw rpcError;

      setIsConfirmOpen(false);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We could not cancel this order. Please try again.",
      );
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => {
          setError("");
          setIsConfirmOpen(true);
        }}
        disabled={isCancelling}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
      >
        <XCircle size={16} aria-hidden="true" />
        Cancel order
      </button>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      {isConfirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isCancelling) {
              setIsConfirmOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            aria-describedby="cancel-order-description"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
                <XCircle size={22} aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isCancelling}
                aria-label="Close dialog"
                className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <h2 id="cancel-order-title" className="text-lg font-semibold text-slate-950 dark:text-white">
              Cancel this order?
            </h2>
            <p id="cancel-order-description" className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Are you sure you want to cancel order #{orderNumber}? This action cannot be undone. The reserved product quantities will be returned to stock.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isCancelling}
                className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Keep order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCancelling && (
                  <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                )}
                {isCancelling ? "Cancelling…" : "Confirm cancellation"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
