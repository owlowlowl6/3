import Link from "next/link";

export const metadata = {
  title: "Storefront | ShZ",
  description: "Discover the latest collection.",
};

export default function StorefrontPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f5f1] px-6 py-20 text-[#171717]">
      <section className="mx-auto w-full max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">
          ShZ · Curated Collection
        </p>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-6xl">
          A new shopping experience is taking shape.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-neutral-600">
          Our storefront is being prepared. Soon you will be able to explore
          collections, discover products, and manage your orders in one place.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signin"
            className="rounded-full bg-neutral-950 px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-700"
          >
            Sign in
          </Link>
          <Link
            href="/admin"
            className="rounded-full border border-neutral-300 px-6 py-3 text-sm font-medium text-neutral-800 transition hover:border-neutral-500"
          >
            Admin workspace
          </Link>
        </div>
      </section>
    </main>
  );
}
