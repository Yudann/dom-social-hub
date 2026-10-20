import CustomerBottomNav from "@/components/customer/CustomerBottomNav";

export type CustomerSkeletonVariant =
  | "home"
  | "menu"
  | "product"
  | "cart"
  | "checkout"
  | "payment"
  | "success"
  | "orders"
  | "order-detail"
  | "account"
  | "settings"
  | "help";

function Block({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-brand-blush/80 motion-reduce:animate-none ${className}`}
    />
  );
}

function ProductRows({ count = 3 }: { count?: number }) {
  return (
    <div className="mt-4 space-y-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
          <Block className="size-20 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Block className="h-4 w-2/3" />
            <Block className="h-3 w-full" />
            <Block className="h-3 w-4/5" />
            <Block className="h-4 w-24" />
          </div>
          <Block className="size-9 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function AccountRows({ count = 4 }: { count?: number }) {
  return (
    <div className="mt-6 rounded-3xl bg-white px-5 shadow-sm ring-1 ring-black/5">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-4 border-b border-black/5 py-5 last:border-0">
          <Block className="size-5 rounded-full" />
          <Block className="h-4 flex-1" />
          <Block className="size-4 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function Content({ variant }: { variant: CustomerSkeletonVariant }) {
  if (variant === "home") {
    return (
      <>
        <div className="flex items-start justify-between">
          <div className="space-y-2"><Block className="h-4 w-16" /><Block className="h-8 w-48" /><Block className="h-4 w-56" /></div>
          <Block className="size-10 rounded-full" />
        </div>
        <Block className="mt-7 h-52 rounded-[1.75rem] sm:h-60" />
        <div className="mt-6 grid grid-cols-4 gap-3">{[0, 1, 2, 3].map((item) => <div key={item} className="flex flex-col items-center gap-2"><Block className="size-14 rounded-full" /><Block className="h-3 w-12" /></div>)}</div>
        <div className="mt-8 flex items-center justify-between"><Block className="h-6 w-36" /><Block className="h-4 w-20" /></div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="overflow-hidden rounded-2xl bg-white p-2 shadow-sm"><Block className="aspect-square" /><Block className="mt-3 h-4 w-3/4" /><Block className="mt-2 h-4 w-1/2" /></div>)}</div>
      </>
    );
  }

  if (variant === "menu") {
    return (
      <>
        <Header titleWidth="w-32" />
        <Block className="mt-6 h-12 rounded-full" />
        <div className="mt-5 flex gap-2 overflow-hidden"><Block className="h-12 w-28 shrink-0 rounded-full" /><Block className="h-12 w-24 shrink-0 rounded-full" /><Block className="h-12 w-32 shrink-0 rounded-full" /><Block className="h-12 w-28 shrink-0 rounded-full" /></div>
        <div className="mt-8 space-y-8">{[0, 1].map((group) => <section key={group}><Block className="h-6 w-28" /><ProductRows /></section>)}</div>
      </>
    );
  }

  if (variant === "product") {
    return (
      <>
        <Block className="-mx-4 -mt-7 h-[42vh] min-h-72 rounded-none sm:mx-0 sm:mt-0 sm:rounded-3xl" />
        <section className="relative -mt-8 rounded-t-3xl bg-brand-paper px-5 pb-8 pt-7 sm:mt-6 sm:rounded-3xl">
          <Block className="h-8 w-48" /><Block className="mt-3 h-6 w-32" />
          <Block className="mt-6 h-4 w-full" /><Block className="mt-2 h-4 w-4/5" /><Block className="mt-2 h-4 w-3/5" />
          <div className="mt-6 flex gap-2"><Block className="h-9 w-20 rounded-full" /><Block className="h-9 w-20 rounded-full" /><Block className="h-9 w-28 rounded-full" /></div>
          <div className="mt-8 flex items-center justify-between"><Block className="h-5 w-16" /><Block className="h-11 w-32 rounded-full" /></div>
          <Block className="mt-7 h-14 rounded-full" />
        </section>
      </>
    );
  }

  if (variant === "cart") {
    return (
      <>
        <Header titleWidth="w-40" />
        <div className="mt-7 space-y-4">{[0, 1, 2].map((item) => <div key={item} className="flex gap-4 rounded-3xl bg-white p-4 shadow-sm"><Block className="size-20 shrink-0 rounded-2xl" /><div className="flex-1 space-y-3"><Block className="h-4 w-2/3" /><Block className="h-3 w-1/3" /><Block className="h-4 w-1/2" /></div></div>)}</div>
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-white/95 p-4"><div className="mx-auto max-w-3xl"><div className="mb-3 flex justify-between"><Block className="h-4 w-32" /><Block className="h-6 w-28" /></div><Block className="h-12 rounded-2xl" /></div></div>
      </>
    );
  }

  if (variant === "checkout") {
    return <div className="mx-auto max-w-xl space-y-5 rounded-3xl bg-white p-6 shadow-sm"><Block className="h-4 w-48" /><Block className="h-8 w-40" /><Block className="h-20 rounded-2xl" /><Block className="h-12" /><div className="space-y-2">{[0, 1, 2].map((item) => <Block key={item} className="h-14 rounded-2xl" />)}</div><Block className="h-16 rounded-2xl" /><Block className="h-12 rounded-full" /></div>;
  }

  if (variant === "payment") {
    return <><Header titleWidth="w-44" /><div className="mt-6 grid gap-6 lg:grid-cols-2"><div className="space-y-6"><Block className="h-44 rounded-3xl" /><Block className="h-64 rounded-3xl" /></div><Block className="h-72 rounded-3xl" /></div><Block className="fixed inset-x-4 bottom-4 mx-auto h-14 max-w-2xl rounded-full" /></>;
  }

  if (variant === "success") {
    return <div className="mx-auto mt-12 max-w-md rounded-3xl bg-white p-8 text-center shadow-sm"><Block className="mx-auto size-20 rounded-full" /><Block className="mx-auto mt-6 h-8 w-56" /><Block className="mx-auto mt-3 h-4 w-64 max-w-full" /><Block className="mt-7 h-36 rounded-2xl" /><Block className="mt-6 h-12 rounded-full" /></div>;
  }

  if (variant === "orders") {
    return <><Header titleWidth="w-52" /><Block className="mt-3 h-4 w-72 max-w-full" /><div className="mt-8 rounded-3xl bg-brand-blush p-6"><Block className="size-12 rounded-full" /><Block className="mt-5 h-6 w-44" /><div className="mt-4 flex flex-col gap-3 sm:flex-row"><Block className="h-12 flex-1 rounded-full" /><Block className="h-12 w-36 rounded-full" /></div></div></>;
  }

  if (variant === "order-detail") {
    return <><Header titleWidth="w-48" /><Block className="mt-6 h-28 rounded-3xl" /><div className="mt-6 rounded-3xl bg-white p-5"><Block className="h-4 w-28" /><div className="mt-6 flex justify-between">{[0, 1, 2, 3].map((item) => <Block key={item} className="size-10 rounded-full" />)}</div><Block className="mt-7 h-4 w-40" /><Block className="mt-3 h-4 w-52" /></div><div className="mt-6"><ProductRows count={2} /></div></>;
  }

  if (variant === "account") {
    return <><Header titleWidth="w-32" /><div className="mt-8 flex items-center gap-4 rounded-3xl bg-white p-5"><Block className="size-16 rounded-full" /><div className="flex-1 space-y-2"><Block className="h-5 w-32" /><Block className="h-4 w-48 max-w-full" /></div></div><AccountRows count={4} /><Block className="mt-6 h-12 rounded-full" /></>;
  }

  if (variant === "settings" || variant === "help") {
    return <><Block className="h-4 w-32" /><Block className="mt-6 h-9 w-48" /><Block className="mt-3 h-4 w-64 max-w-full" /><AccountRows count={variant === "help" ? 3 : 4} /></>;
  }

  return null;
}

function Header({ titleWidth }: { titleWidth: string }) {
  return <div className="flex items-center justify-between"><div className="w-full space-y-2"><Block className="h-4 w-44" /><Block className={`h-9 ${titleWidth}`} /></div><Block className="size-10 shrink-0 rounded-full" /></div>;
}

export default function CustomerRouteSkeleton({ variant }: { variant: CustomerSkeletonVariant }) {
  const showBottomNav = ["home", "menu", "orders", "account"].includes(variant);
  const padding = variant === "product" ? "pt-7" : "pt-8";

  return (
    <main aria-busy="true" aria-label="Memuat halaman" className={`min-h-screen bg-brand-paper px-4 pb-32 ${padding} sm:px-6`}>
      <div className="mx-auto max-w-3xl" role="status" aria-live="polite">
        <span className="sr-only">Halaman sedang dimuat. Sebentar ya.</span>
        <Content variant={variant} />
      </div>
      {showBottomNav && <CustomerBottomNav />}
    </main>
  );
}
