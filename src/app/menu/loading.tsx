import CustomerBottomNav from "@/components/customer/CustomerBottomNav";

function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-brand-mint/80 motion-reduce:animate-none ${className}`}
    />
  );
}

export default function MenuLoading() {
  return (
    <main
      aria-busy="true"
      aria-labelledby="menu-loading-title"
      className="min-h-screen bg-brand-cream px-4 pb-32 pt-7 sm:px-6"
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div className="w-full">
            <SkeletonBlock className="h-4 w-44" />
            <h1 id="menu-loading-title" className="sr-only">Memuat menu</h1>
            <SkeletonBlock className="mt-3 h-9 w-32" />
          </div>
          <SkeletonBlock className="size-10 shrink-0 rounded-full" />
        </div>

        <div className="mt-6 flex h-12 items-center gap-3 rounded-full bg-white px-4 shadow-sm ring-1 ring-black/5">
          <SkeletonBlock className="size-5 rounded-full" />
          <SkeletonBlock className="h-4 w-48" />
        </div>

        <div className="mt-5 flex gap-2 overflow-hidden" aria-hidden="true">
          <SkeletonBlock className="h-9 w-20 shrink-0 rounded-full" />
          <SkeletonBlock className="h-9 w-16 shrink-0 rounded-full" />
          <SkeletonBlock className="h-9 w-24 shrink-0 rounded-full" />
          <SkeletonBlock className="h-9 w-20 shrink-0 rounded-full" />
        </div>

        <div className="mt-8 space-y-8" role="status" aria-live="polite">
          <span className="sr-only">Menu sedang dimuat. Sebentar ya.</span>
          {[0, 1].map((group) => (
            <section key={group}>
              <SkeletonBlock className="h-6 w-28" />
              <div className="mt-4 space-y-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
                    <SkeletonBlock className="size-20 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <SkeletonBlock className="h-4 w-2/3" />
                      <SkeletonBlock className="h-3 w-full" />
                      <SkeletonBlock className="h-3 w-4/5" />
                      <SkeletonBlock className="h-4 w-24" />
                    </div>
                    <SkeletonBlock className="size-9 shrink-0 rounded-full" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <CustomerBottomNav />
    </main>
  );
}
