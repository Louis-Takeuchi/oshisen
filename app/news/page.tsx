import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { formatNewsDate, newsItems } from "@/lib/news";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/home/news.module.css";

export const metadata = pageMetadata("/news", {
  title: "News・お知らせ",
  description:
    "オシセンからのお知らせと、サイトの更新情報を日付順にご紹介します。",
  index: true,
});

export default function NewsPage() {
  return (
    <main id="main" className="container document-page">
      <Breadcrumbs
        items={[
          { label: "ホーム", href: "/" },
          { label: "News", href: "/news" },
        ]}
      />
      <p className="eyebrow">オシセンからのお知らせ</p>
      <h1>News</h1>
      <p className="lead">
        オシセンのお知らせや、サイトの更新情報をお届けします。
      </p>
      {newsItems.length ? (
        <ul className={styles.list}>
          {newsItems.map((item) => (
            <li key={item.id}>
              <article
                id={item.id}
                className={styles.article}
                aria-labelledby={`${item.id}-title`}
              >
                <div className={styles.meta}>
                  <time dateTime={item.date}>{formatNewsDate(item.date)}</time>
                  <span className={styles.category}>{item.category}</span>
                </div>
                <h2 id={`${item.id}-title`}>{item.title}</h2>
                {item.body.split("\n\n").map((paragraph, index) =>
                  paragraph.startsWith("> ") ? (
                    <blockquote key={index} className={styles.quote}>
                      <p>{paragraph.slice(2)}</p>
                    </blockquote>
                  ) : (
                    <p key={index}>{paragraph}</p>
                  ),
                )}
                {item.image && (
                  <figure className={styles.figure}>
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      width={item.image.width}
                      height={item.image.height}
                      className={styles.photo}
                      unoptimized
                    />
                    <figcaption>{item.image.caption}</figcaption>
                  </figure>
                )}
                {[item.link, ...(item.extraLinks ?? [])].some(Boolean) && (
                  <div className={styles.links}>
                    {[item.link, ...(item.extraLinks ?? [])].map((link) =>
                      !link ? null : link.href.startsWith("http") ? (
                        <a
                          key={link.href}
                          href={link.href}
                          className={styles.moreLink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {link.label} <span aria-hidden="true">↗</span>
                        </a>
                      ) : (
                        <Link
                          key={link.href}
                          href={link.href}
                          className={styles.moreLink}
                        >
                          {link.label} <span aria-hidden="true">→</span>
                        </Link>
                      ),
                    )}
                  </div>
                )}
                {item.author && (
                  <footer className={styles.byline}>
                    記事執筆：{item.author}
                  </footer>
                )}
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>お知らせは準備中です。</p>
      )}
      <Link href="/#news" className={styles.moreLink}>
        トップページへ <span aria-hidden="true">→</span>
      </Link>
    </main>
  );
}
