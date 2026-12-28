import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("skeleton", className)} />;
}

function TextLines() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

type PageLayout = "content" | "catalogue" | "product" | "contact" | "services";

function PageBody({ layout }: { layout: PageLayout }) {
  if (layout === "services") {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="surface-card space-y-5 p-7">
            <Skeleton className="h-8 w-2/3" />
            <TextLines />
            <Skeleton className="h-11 w-36" />
          </div>
        ))}
      </div>
    );
  }
  if (layout === "product") {
    return (
      <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
        <Skeleton className="aspect-[4/3] w-full !rounded-panel" />
        <div className="space-y-6">
          <Skeleton className="h-9 w-4/5" />
          <TextLines />
          <Skeleton className="h-28 w-full !rounded-panel" />
          <Skeleton className="h-12 w-40" />
        </div>
      </div>
    );
  }

  if (layout === "catalogue") {
    return (
      <div className="grid overflow-hidden rounded-panel border border-rule bg-plate lg:grid-cols-12">
        <Skeleton className="aspect-[3/2] w-full !rounded-none lg:col-span-7" />
        <div className="space-y-6 p-6 sm:p-8 lg:col-span-5">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-24" />
          </div>
          <Skeleton className="h-7 w-2/3" />
          <TextLines />
        </div>
      </div>
    );
  }

  if (layout === "contact") {
    return (
      <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-6 lg:col-span-5">
          <Skeleton className="h-9 w-3/4" />
          <TextLines />
          <Skeleton className="h-24 w-full !rounded-panel" />
        </div>
        <div className="space-y-5 rounded-panel border border-rule bg-plate p-5 sm:p-8 lg:col-span-7 lg:p-10">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-12 w-full" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-36" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <div className="space-y-6">
        <Skeleton className="h-8 w-3/4" />
        <TextLines />
      </div>
      <Skeleton className="aspect-[5/4] w-full !rounded-panel" />
    </div>
  );
}

export function PageSkeleton({ layout = "content" }: { layout?: PageLayout }) {
  return (
    <div role="status" className="bg-paper pt-28 pb-16">
      <span className="sr-only">Loading page</span>
      <div className="container-shell">
        <Skeleton className="mb-5 h-3 w-32" />
        {layout !== "product" && (
          <div className="mb-10 space-y-4">
            <Skeleton className="h-10 w-4/5 max-w-xl sm:h-14" />
            <Skeleton className="h-4 w-3/4 max-w-lg" />
          </div>
        )}
        <PageBody layout={layout} />
      </div>
    </div>
  );
}
