"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { customerQueryKeys, customerService, type CustomerTicketStatus } from "@/features/customer/api/customer.service";
import PortalLoading from "@/features/customer/components/PortalLoading";
import pageBackground from "@/features/storefront/assets/bg-ticket.jpg";
import ScrollReveal from "@/features/storefront/components/ScrollReveal";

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
      <ScrollReveal y={26}><div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/25 bg-black/35 p-5 text-white shadow-lg backdrop-blur-lg"><div><p className="text-sm font-medium text-brand-600">Support center</p><h1 className="mt-1 text-2xl font-semibold">My tickets</h1><p className="mt-1 text-sm text-neutral-300">View and follow up on your support requests.</p></div><Link href="/portal/tickets/new" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">New ticket</Link></div></ScrollReveal>
      <ScrollReveal y={34}>
      <section className="rounded-2xl border border-white/25 bg-black/35 p-4 text-white shadow-lg backdrop-blur-lg sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by ticket number or subject…" className="min-w-0 flex-1 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/55 outline-none focus:border-white/60 focus:ring-2 focus:ring-white/15" /><select value={status} onChange={(e) => setStatus(e.target.value as CustomerTicketStatus | "")} className="w-full min-w-0 rounded-xl border border-white/25 bg-[#171714]/70 px-4 py-2.5 text-sm capitalize text-white outline-none focus:border-white/60 sm:w-auto">{statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        {loading ? <PortalLoading compact message="Loading your tickets" /> : filtered.length === 0 ? <div className="py-14 text-center"><p className="font-medium">No matching tickets</p><p className="mt-1 text-sm text-gray-500">{search ? "Try a different search." : "Your support requests will appear here."}</p></div> : (
          <div className="mt-4 divide-y divide-border dark:divide-border">
            {filtered.map((ticket) => <Link key={ticket.id} href={`/portal/tickets/${ticket.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-4 text-white backdrop-blur-md transition hover:border-white/30 hover:bg-white/10"><div className="min-w-0"><p className="text-xs text-white/60">Ticket #{ticket.ticket_number}</p><p className="mt-1 truncate text-sm font-semibold text-white">{ticket.subject}</p><p className="mt-1 text-xs text-gray-500">Last updated {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(ticket.updated_at))}</p></div><div className="flex items-center gap-3"><span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs capitalize text-white">{pretty(ticket.status)}</span></div></Link>)}
          </div>
        )}
      </section>
      </ScrollReveal>
      </div>
    </div>
  );
}
