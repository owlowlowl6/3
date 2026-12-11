"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, LoaderCircle, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  orderNumber: number;
};

export default function CancelCustomerOrderButton({ orderNumber }: Props) {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");

  async function handleCancel() {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order? The reserved product quantities will be returned to stock.",
    );
    if (!confirmed) return;

    setIsCancelling(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase
        .schema("ecommerce")
        .rpc("cancel_customer_order", { p_order_number: orderNumber });

      if (rpcError) throw rpcError;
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
        onClick={handleCancel}
        disabled={isCancelling}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
      >
        {isCancelling ? (
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        ) : (
          <XCircle size={16} aria-hidden="true" />
        )}
        {isCancelling ? "Cancelling…" : "Cancel order"}
      </button>
      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
