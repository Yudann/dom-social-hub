"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Coffee, House, UserRound } from "lucide-react";

const items = [
  { label: "Home", href: "/", icon: House },
  { label: "Menu", href: "/menu", icon: Coffee },
  { label: "Pesanan", href: "/orders", icon: ClipboardList },
  { label: "Akun", href: "/account", icon: UserRound },
] as const;

export default function CustomerBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi customer"
      className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 z-40 mx-auto max-w-[22rem]"
    >
      <div className="pointer-events-auto grid grid-cols-4 gap-1 rounded-full border border-white/80 bg-white/95 p-1.5 shadow-[0_4px_16px_rgba(20,43,31,0.10)] backdrop-blur-md">
        {items.map(({ label, href, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2 ${
                active
                  ? "bg-brand-mint text-brand-green"
                  : "text-neutral-400 hover:bg-brand-cream hover:text-brand-green"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="size-5" strokeWidth={active ? 2.5 : 1.8} />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
