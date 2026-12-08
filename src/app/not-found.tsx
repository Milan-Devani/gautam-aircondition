import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-[75dvh] flex items-center justify-center bg-paper px-4 pt-28 pb-20">
      <div className="surface-card max-w-lg w-full p-8 sm:p-10 text-left">
        <p className="font-mono text-xs text-muted mb-3">404</p>
        <h1 className="text-3xl font-medium text-ink sm:text-4xl mb-4">
          Page not found
        </h1>
        <p className="text-base text-ink-2 mb-8 leading-relaxed">
          The page you requested could not be found. Return to the{" "}
          {`Gautam Air Condition`} home page or browse our cooling systems.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="btn-primary">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Back to home</span>
          </Link>
          <Link href="/products" className="btn-secondary">
            <span>Browse AC categories</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
