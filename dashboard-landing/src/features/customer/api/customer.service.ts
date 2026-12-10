import { createClient } from "@/lib/supabase/client";

export type CustomerTicketStatus =
  | "open"
  | "in_progress"
  | "pending"
  | "resolved"
  | "closed";

export interface CustomerProfile {
  id: string;
  full_name: string;
  email: string;
}

export interface CustomerTicket {
  id: string;
  ticket_number: number;
  subject: string;
  status: CustomerTicketStatus;
  priority: "low" | "normal" | "high" | "urgent";
  created_at: string;
  updated_at: string;
}

export interface CustomerMessage {
  id: string;
  sender_type: "customer" | "agent" | "system";
  content: string;
  created_at: string;
}

export interface CustomerTicketDetails extends CustomerTicket {
  messages: CustomerMessage[];
}

export interface CustomerTicketList {
  items: CustomerTicket[];
  total: number;
  page: number;
  page_size: number;
}

export interface CustomerTicketCreated {
  ticket_id: string;
  ticket_number: number;
  conversation_id: string;
  message_id: string;
  message: string;
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_AI_API_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

async function customerRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const supabase = createClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;
  if (!session?.access_token) {
    throw new Error("Please sign in to access your support tickets.");
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/customer${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${session.access_token}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      typeof payload?.detail === "string"
        ? payload.detail
        : "The support service could not complete your request.";
    throw new Error(detail);
  }

  return payload as T;
}

export const customerQueryKeys = {
  profile: ["customer", "profile"] as const,
  tickets: () => ["customer", "tickets"] as const,
  ticketList: (status: CustomerTicketStatus | "") =>
    ["customer", "tickets", "list", status] as const,
  ticket: (ticketId: string) => ["customer", "tickets", ticketId] as const,
};

export const customerService = {
  getProfile: () => customerRequest<CustomerProfile>("/me"),

  listTickets: (status?: CustomerTicketStatus | "") => {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return customerRequest<CustomerTicketList>(`/tickets${query}`);
  },

  getTicket: (ticketId: string) =>
    customerRequest<CustomerTicketDetails>(
      `/tickets/${encodeURIComponent(ticketId)}`,
    ),

  createTicket: (subject: string, message: string) =>
    customerRequest<CustomerTicketCreated>("/tickets", {
      method: "POST",
      body: JSON.stringify({ subject, message }),
    }),

  sendMessage: (ticketId: string, content: string) =>
    customerRequest<CustomerMessage>(
      `/tickets/${encodeURIComponent(ticketId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ content }),
      },
    ),
};
