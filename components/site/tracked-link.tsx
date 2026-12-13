"use client";
import Link from "next/link";
import { trackSiteEvent, type SiteEventInput } from "@/lib/visitor-events";

/** 押した回数だけを数えるサイト内リンク（送る項目は lib/visitor-events.ts で決めたものだけ）。 */
export function TrackedLink({
  href,
  event,
  className,
  children,
}: {
  readonly href: string;
  readonly event: SiteEventInput;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <Link href={href} className={className} onClick={() => trackSiteEvent(event)}>
      {children}
    </Link>
  );
}
