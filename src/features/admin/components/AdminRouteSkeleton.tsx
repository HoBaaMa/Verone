/**
 * Loading placeholder for lazily loaded admin routes. Deliberately free of
 * admin imports (i18n, stores) so it ships with the storefront bundle at no cost.
 */
export function AdminRouteSkeleton({ variant = "page" }: { variant?: "page" | "shell" }) {
  const blocks = (
    <div className="space-y-6" aria-hidden>
      <div className="space-y-2.5">
        <div className="h-3 w-24 animate-pulse rounded-full bg-cream-200" />
        <div className="h-8 w-56 animate-pulse rounded-full bg-cream-200" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[132px] animate-pulse rounded-[20px] border border-cream-200 bg-white" />
        ))}
      </div>
      <div className="h-[320px] animate-pulse rounded-[20px] border border-cream-200 bg-white" />
    </div>
  );
  return (
    <div role="status" aria-busy="true" aria-label="Loading">
      {variant === "shell" ? (
        <div className="min-h-screen bg-cream-50">
          <div className="fixed inset-y-0 start-0 hidden w-60 border-e border-cream-200 bg-white lg:block" />
          <div className="lg:ps-60">
            <div className="h-16 border-b border-cream-200/80 bg-cream-50" />
            <div className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8">{blocks}</div>
          </div>
        </div>
      ) : (
        blocks
      )}
    </div>
  );
}
