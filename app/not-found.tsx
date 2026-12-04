import { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <div className="text-5xl mb-4">📉</div>
        <h1 className="mb-2 text-xl font-semibold text-white">
          Page Not Found
        </h1>
        <p className="mx-auto max-w-sm text-zinc-400">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
          >
            Go Home
          </Link>
          <Link
            href="/market-movers"
            className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 transition-colors hover:bg-zinc-700"
          >
            Market Movers
          </Link>
        </div>
      </main>
    </div>
  );
}
