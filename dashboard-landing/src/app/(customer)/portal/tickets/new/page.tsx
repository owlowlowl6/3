"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { customerQueryKeys, customerService } from "@/features/customer/api/customer.service";
import pageBackground from "@/features/storefront/assets/bg-ticket.jpg";
import ScrollReveal from "@/features/storefront/components/ScrollReveal";

const glassFieldClass =
  "w-full rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm text-white shadow-inner shadow-black/10 outline-none backdrop-blur-md transition placeholder:text-white/50 focus:border-white/60 focus:bg-white/15 focus:ring-2 focus:ring-white/15";

export default function CreateTicketPage() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: ({ title, description }: { title: string; description: string }) =>
      customerService.createTicket(title, description),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: customerQueryKeys.tickets() });
    },
  });
  const submitting = createMutation.isPending;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (subject.trim().length < 3 || !message.trim()) {
      setError("Please enter a subject (at least 3 characters) and describe your issue.");
      return;
    }
    try {
      const ticket = await createMutation.mutateAsync({
        title: subject.trim(),
        description: message.trim(),
      });
      router.replace(`/portal/tickets/${ticket.ticket_id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "We couldn't create your ticket. Please try again.");
    }
  };

  return (
    <main
      className="relative isolate min-h-screen w-full overflow-x-clip px-3 pb-12 pt-24 text-white sm:px-8 sm:pt-28"
      style={{
        backgroundImage: `url(${pageBackground.src})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="pointer-events-none absolute inset-0 -z-10 bg-black/10" aria-hidden="true" />
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <ScrollReveal y={26}>
          <header className="rounded-2xl border border-white/25 bg-black/35 p-5 text-white shadow-lg backdrop-blur-lg sm:p-6">
            <Link
              href="/portal/tickets"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:border-white/55 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowLeft size={15} />
              Back to my tickets
            </Link>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-white/65">
              Support center
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Create a support ticket
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
              Tell us what you need help with. Our team will respond as soon as possible.
            </p>
          </header>
        </ScrollReveal>

        <ScrollReveal y={34} delay={0.08}>
          <form
            onSubmit={submit}
            className="min-w-0 space-y-6 rounded-2xl border border-white/25 bg-black/35 p-4 text-white shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
          >
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-300/40 bg-red-950/45 p-3 text-sm text-red-100 backdrop-blur-md"
              >
                {error}
              </p>
            )}

            <div>
              <label htmlFor="subject" className="mb-2 block text-sm font-semibold text-white">
                Subject
              </label>
              <input
                id="subject"
                required
                minLength={3}
                maxLength={200}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Briefly describe your issue"
                className={glassFieldClass}
              />
              <p className="mt-2 text-xs text-white/55">
                Keep it short and specific so our team can route your request.
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="message" className="block text-sm font-semibold text-white">
                  Description
                </label>
                <span className="text-xs tabular-nums text-white/55">
                  {message.length}/5000
                </span>
              </div>
              <textarea
                id="message"
                required
                maxLength={5000}
                rows={8}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Include any details that will help us understand the issue…"
                className={`${glassFieldClass} min-h-44 resize-y leading-6`}
              />
            </div>

            <div className="flex flex-col-reverse justify-between gap-3 border-t border-white/15 pt-5 sm:flex-row sm:items-center">
              <Link
                href="/portal/tickets"
                className="inline-flex items-center justify-center rounded-full border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:border-white/60 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/35 bg-white/15 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/10 backdrop-blur-md transition hover:border-white/65 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Send size={15} />
                {submitting ? "Submitting…" : "Submit ticket"}
              </button>
            </div>
          </form>
        </ScrollReveal>
      </div>
    </main>
  );
}
