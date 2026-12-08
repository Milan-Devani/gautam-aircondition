import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <li>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-ink transition-colors duration-150"
          >
            <Home aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            <span>Home</span>
          </Link>
        </li>
        {items.map((item, idx) => (
          <li key={idx} className="inline-flex items-center gap-2">
            <ChevronRight aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.5} />
            {item.href ? (
              <Link
                href={item.href}
                className="hover:text-ink transition-colors duration-150"
              >
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-ink" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
