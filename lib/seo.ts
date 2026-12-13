import type { Metadata } from "next";
import { resolveSiteOrigin } from "./site-origin.ts";

export const PUBLIC_SITE_URL = "https://www.oshisen.com";
export const siteTitle = "オシセン｜高校生にもわかる選挙と政策・つくば市・土浦市から";
export const siteDescription =
  "高校生のはじめての選挙から、つくば市・土浦市での取り組みまで。オシセンは投票の基本と政策の見方を紹介し、2026年茨城県議会議員選挙・つくば市選挙区・土浦市選挙区の候補者の回答と対談動画を、立候補届出順に掲載しています。";

/** Canonicals never follow a preview host or an untrusted Host header. */
export function publicSiteOrigin(): URL {
  return resolveSiteOrigin(
    new Headers(),
    process.env.SITE_URL || PUBLIC_SITE_URL,
  );
}

export function isSearchIndexingEnabled(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.VERCEL_ENV !== "preview" &&
    process.env.VERCEL_ENV !== "development"
  );
}

export const publicPagePaths = [
  "/",
  "/news",
  "/about",
  "/method",
  "/sources",
  "/neutrality",
  "/privacy",
  "/issues",
  "/stories",
  "/talk",
  "/policy-register",
  "/guides/high-school-election",
  "/tsukuba/elections",
  "/tsuchiura/elections",
  "/ibaraki-2026",
  "/ibaraki-2026/votematch",
  "/ibaraki-2026/tsukuba",
  "/ibaraki-2026/tsuchiura",
  "/ibaraki-2026/tsukuba/results",
  "/ibaraki-2026/tsuchiura/results",
  // アーカイブ版（仕様 v1.2）で足したページ。
  "/archive",
  "/ibaraki-2026/archive",
  "/tsukuba",
  "/tsuchiura",
] as const;

/**
 * 選挙区ごとの回答比較表。実在の候補者を掲載しているあいだだけ検索に載せる
 * （架空データのデモ表示中は、候補者ページと同じく載せない）。
 */
export const candidateDataPagePaths = [
  "/ibaraki-2026/tsukuba/answers",
  "/ibaraki-2026/tsuchiura/answers",
] as const;

export function pageMetadata(
  path: string,
  options: {
    title: string;
    description: string;
    index?: boolean;
    image?: string;
  },
): Metadata {
  const origin = publicSiteOrigin();
  const url = new URL(path, origin).href;
  const title = options.title.includes("オシセン")
    ? options.title
    : `${options.title}｜オシセン`;
  const image = new URL(options.image || "/og.png?v=logo-2", origin).href;
  return {
    title: { absolute: title },
    description: options.description,
    alternates: { canonical: url },
    // Indexable pages inherit the request-time deployment policy from the root.
    // This prevents a page from overriding noindex on a Vercel preview.
    ...(options.index ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: "website",
      locale: "ja_JP",
      siteName: "オシセン",
      url,
      title,
      description: options.description,
      images: [
        {
          url: image,
          alt: title,
          ...(!options.image ? { width: 1733, height: 907 } : {}),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: options.description,
      images: [image],
    },
  };
}

/** Escape '<' so authored content cannot close a JSON-LD script element. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
