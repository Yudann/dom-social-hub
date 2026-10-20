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
      className={cn("relative block aspect-[2/1]", className)}
    >
      <Image
        src="/dom-social-hub-logo-transparent.png"
        alt="Dom Social Hub"
        fill
        priority={priority}
        sizes="(max-width: 640px) 70vw, 240px"
        className="object-contain"
      />
    </span>
  );
}
