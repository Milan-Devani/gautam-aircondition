import Link from "next/link";
import { ArrowLeft, Snowflake } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-[80vh] flex items-center justify-center bg-gradient-to-b from-ice-blue/40 via-white to-white px-4 pt-28 pb-20">
      <div className="max-w-lg text-center">
        <div className="mx-auto mb-6 inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-deep-navy text-electric-blue shadow-glass">
          <Snowflake className="h-8 w-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-electric-blue mb-2">
          Error 404
        </p>
        <h1 className="text-4xl font-extrabold text-deep-navy sm:text-5xl mb-4">
          Page Not Found
        </h1>
        <p className="text-base text-slate-600 mb-8 leading-relaxed">
          The page you are looking for may have moved or is unavailable. Return to the Gautam Aircondition showroom or browse our AC catalog.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-deep-navy px-6 py-3 text-sm font-semibold text-white hover:bg-[#0d2d57] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-full border border-deep-navy/20 bg-white px-6 py-3 text-sm font-semibold text-deep-navy hover:bg-ice-blue/40 transition-colors"
          >
            <span>Browse AC Products</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
