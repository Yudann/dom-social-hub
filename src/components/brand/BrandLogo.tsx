import Image from "next/image";
import { cn } from "@/lib/utils";

export default function BrandLogo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={cn("relative block aspect-[2/1] overflow-hidden rounded-lg bg-white", className)}
    >
      <Image
        src="/dom-social-hub-logo.png"
        alt="Dom Social Hub"
        fill
        priority={priority}
        sizes="(max-width: 640px) 70vw, 240px"
        className="object-cover"
      />
    </span>
  );
}
