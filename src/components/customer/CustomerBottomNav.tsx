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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(20,43,31,0.06)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {items.map(({ label, href, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2 ${
                active ? "text-brand-green" : "text-neutral-400 hover:text-brand-green"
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
