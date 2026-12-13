"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ARCHIVE_BANNER_BADGE,
  ARCHIVE_BANNER_FROZEN_TEXT,
  ARCHIVE_BANNER_LINK_LABEL,
  ARCHIVE_BANNER_TEXT,
  ARCHIVE_RECORD_PATH,
  archiveBannerIsFrozen,
  archiveBannerPageKind,
  showsArchiveBanner,
} from "@/lib/site-phase.ts";
import { trackSiteEvent } from "@/lib/visitor-events";
import styles from "./archive-banner.module.css";

/** 12/14以降、全ページ上部に出すアーカイブ帯（仕様 v1.2 第3章。lib/elections.ts の status で切り替え）。 */
export function ArchiveBanner() {
  const pathname = usePathname();
  if (!pathname || !showsArchiveBanner(pathname)) return null;
  return (
    <p className={styles.banner} role="note">
      <span className={styles.badge}>{ARCHIVE_BANNER_BADGE}</span>
      <span>
        {ARCHIVE_BANNER_TEXT}
        {archiveBannerIsFrozen(pathname) && ARCHIVE_BANNER_FROZEN_TEXT}{" "}
        {pathname !== ARCHIVE_RECORD_PATH && (
          <Link
            href={ARCHIVE_RECORD_PATH}
            className={styles.link}
            onClick={() =>
              trackSiteEvent({
                name: "archive_banner_click",
                page: archiveBannerPageKind(pathname),
              })
            }
          >
            {ARCHIVE_BANNER_LINK_LABEL} <span aria-hidden="true">→</span>
          </Link>
        )}
      </span>
    </p>
  );
}
