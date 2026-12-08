import Link from "next/link";
import type { FaqItem } from "@/lib/election-faq";
import { publicSiteOrigin, serializeJsonLd } from "@/lib/seo";
import styles from "./election-facts.module.css";

/**
 * よくある質問。画面の文と構造化データ（FAQPage）に、同じ質問・同じ答えを出す。
 * 答えの中身は lib/election-faq.ts（公式発表で確かめた値だけ）で作る。
 */
export function Faq({
  items,
  className = "document-section",
  headingId = "faq",
  title = "よくある質問",
}: {
  readonly items: readonly FaqItem[];
  readonly className?: string;
  readonly headingId?: string;
  readonly title?: string;
}) {
  if (items.length === 0) return null;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  return (
    <section className={className} aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      <dl className={styles.faq}>
        {items.map((item) => (
          <div key={item.question}>
            <dt>{item.question}</dt>
            <dd>
              {item.answer}
              {item.links && item.links.length > 0 && (
                <span className={styles.faqLinks}>
                  {item.links.map((link) =>
                    link.href.startsWith("/") ? (
                      <Link key={link.href} href={link.href}>
                        {link.label} →
                      </Link>
                    ) : (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {link.label} ↗
                      </a>
                    ),
                  )}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
    </section>
  );
}

/**
 * ページ末尾の「出典・確認日」。見えている確認日と、構造化データの dateModified を
 * 同じ値から出す（食い違わないようにするため）。
 */
export function SourceNote({
  path,
  pageName,
  checkedOn,
  checkedOnLabel,
  sources,
  note,
}: {
  readonly path: string;
  readonly pageName: string;
  /** YYYY-MM-DD */
  readonly checkedOn: string;
  readonly checkedOnLabel: string;
  readonly sources: readonly { readonly label: string; readonly href: string }[];
  readonly note?: string;
}) {
  const origin = publicSiteOrigin();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: new URL(path, origin).href,
    name: pageName,
    inLanguage: "ja",
    dateModified: checkedOn,
    publisher: { "@id": new URL("/#organization", origin).href },
  };
  return (
    <footer className={styles.sources} aria-labelledby="sources-heading">
      <h2 id="sources-heading">出典・確認日</h2>
      <p>
        このページの日付・時刻・場所・人数は、次の公式発表を
        <time dateTime={checkedOn}>{checkedOnLabel}</time>
        に確認したものです。発表が更新されることがあるので、投票の前に公式ページも確かめてください。
      </p>
      <ul>
        {sources.map((source) => (
          <li key={source.href}>
            <a href={source.href} target="_blank" rel="noopener noreferrer">
              {source.label} ↗
            </a>
          </li>
        ))}
      </ul>
      {note && <p>{note}</p>}
      <p>
        まちがいに気づいたときは、<Link href="/about#contact">お問い合わせ</Link>
        からお知らせください。掲載の基準は
        <Link href="/neutrality">中立性ポリシー</Link>にまとめています。
      </p>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
    </footer>
  );
}
