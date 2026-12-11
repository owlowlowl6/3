"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { customerQueryKeys, customerService, type CustomerTicketStatus } from "@/features/customer/api/customer.service";
import PortalLoading from "@/features/customer/components/PortalLoading";
import pageBackground from "@/features/storefront/assets/bg-ticket.jpg";

const statuses: { label: string; value: CustomerTicketStatus | "" }[] = [
  { label: "All tickets", value: "" }, { label: "Open", value: "open" }, { label: "In progress", value: "in_progress" }, { label: "Pending", value: "pending" }, { label: "Resolved", value: "resolved" }, { label: "Closed", value: "closed" },
];
const pretty = (value: string) => value.replace("_", " ");

export default function MyTicketsPage() {
  const [status, setStatus] = useState<CustomerTicketStatus | "">("");
  const [search, setSearch] = useState("");
  const { data, isPending: loading, isError } = useQuery({
    queryKey: customerQueryKeys.ticketList(status),
    queryFn: () => customerService.listTickets(status),
    staleTime: 60 * 1000,
  });
  const tickets = data?.items ?? [];
  const error = isError ? "Unable to load your tickets. Please try again." : "";

  const filtered = useMemo(() => tickets.filter((ticket) => `#${ticket.ticket_number} ${ticket.subject}`.toLowerCase().includes(search.toLowerCase())), [tickets, search]);

  return (
    <div className="relative isolate min-h-screen w-full min-w-0 overflow-x-clip space-y-6 px-3 pb-10 pt-24 sm:px-8" style={{ backgroundImage: `url(${pageBackground.src})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-medium text-brand-600">Support center</p><h1 className="mt-1 text-2xl font-semibold">My tickets</h1><p className="mt-1 text-sm text-neutral-300">View and follow up on your support requests.</p></div><Link href="/portal/tickets/new" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">New ticket</Link></div>
      <section className="rounded-2xl border border-border bg-white/90 p-4 text-[#191916] shadow-sm backdrop-blur-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by ticket number or subject…" className="min-w-0 flex-1 rounded-xl border border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-border dark:bg-background" /><select value={status} onChange={(e) => setStatus(e.target.value as CustomerTicketStatus | "")} className="w-full min-w-0 rounded-xl border border-border bg-card px-4 py-2.5 text-sm capitalize outline-none focus:border-brand-500 sm:w-auto dark:border-border dark:bg-background">{statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        {loading ? <PortalLoading compact message="Loading your tickets" /> : filtered.length === 0 ? <div className="py-14 text-center"><p className="font-medium">No matching tickets</p><p className="mt-1 text-sm text-gray-500">{search ? "Try a different search." : "Your support requests will appear here."}</p></div> : (
          <div className="mt-4 divide-y divide-border dark:divide-border">
            {filtered.map((ticket) => <Link key={ticket.id} href={`/portal/tickets/${ticket.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-4 hover:bg-muted dark:hover:bg-card/[0.02]"><div className="min-w-0"><p className="text-xs text-gray-500">Ticket #{ticket.ticket_number}</p><p className="mt-1 truncate text-sm font-semibold">{ticket.subject}</p><p className="mt-1 text-xs text-gray-500">Last updated {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(ticket.updated_at))}</p></div><div className="flex items-center gap-3"><span className="rounded-full bg-gray-100 px-3 py-1 text-xs capitalize text-neutral-600 dark:bg-muted dark:text-muted-foreground">{pretty(ticket.status)}</span></div></Link>)}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
