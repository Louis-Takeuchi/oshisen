"use client";
import Image from "next/image";
import Link from "next/link";
import { districtLabels, districts } from "@/lib/election2026.ts";
import { currentDevice, trackSiteEvent } from "@/lib/visitor-events";
import { talkPlaylistUrl } from "@/lib/talk-links";
import { isArchive } from "@/lib/site-phase";
import styles from "./home-entry.module.css";

/**
 * 入口の2択（仕様 v1.1 3-2）。並びは常に 01 → 02。
 * 01 はカード全体が1つのリンク。02 は再生リストが選挙区ごとのため、カードの中で
 * 選挙区を選んで開く。画像は使わず CSS だけで描く（見出し横のきくまるを除く）。
 * 「あなたに合う候補」「おすすめ」などの言い方は使わない。
 */
export function HomeEntry() {
  return (
    <section className={styles.entry} aria-labelledby="entry-title">
      <h2 id="entry-title" className={styles.heading}>
        <Image
          src="/mascot/kikumaru.webp"
          alt=""
          width={48}
          height={30}
          className={styles.mascot}
          unoptimized
        />
        {/* 投票が終わったあとも、候補者の考えを知る入口として残す。当落に触れる見出しは使わない。 */}
        {isArchive ? "候補者の考えを知る" : "まず、どっちから知る？"}
      </h2>
      <div className={styles.cards}>
        <Link
          href="/diagnosis"
          className={`${styles.card} ${styles.voteCard}`}
          onClick={() =>
            trackSiteEvent({ name: "entry_vote_click", device: currentDevice() })
          }
        >
          <span className={styles.cardTop}>
            <span className={styles.cardNumber}>
              01<i aria-hidden="true" />
              政策で比べる
            </span>
            <span className={styles.cardBadge}>ボートマッチ</span>
          </span>
          <h3 className={styles.cardTitle}>質問に答える</h3>
          <p className={styles.cardText}>
            共通6問＋選挙区2問（計8問）。自分の答えと、候補者全員の答えを1問ずつ比べられます。
          </p>
          <span className={styles.cardBottom}>
            <span className={styles.chips}>
              <span>8問</span>
              {isArchive ? (
                <span>選挙時点の回答</span>
              ) : (
                <>
                  <span>7段階＋保留</span>
                  <span>理由も読める</span>
                </>
              )}
            </span>
            <span className={styles.circle} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </span>
        </Link>
        {/* 再生リストは選挙区ごと。選挙区を選んでから開く（並びは常に つくば市 → 土浦市）。 */}
        <div className={`${styles.card} ${styles.videoCard}`}>
          <span className={styles.cardTop}>
            <span className={styles.cardNumber}>
              02<i aria-hidden="true" />
              人柄を知る
            </span>
            <span className={styles.cardBadge}>YouTube</span>
          </span>
          <h3 className={styles.cardTitle}>対談動画を見る</h3>
          <p className={styles.cardText}>
            全員に同じ質問をした「オシセン！トーク」。本人が語る経験や考えを、動画で見られます。
          </p>
          <span className={styles.chips}>
            <span>本編 約35分</span>
            <span>1分間フラッシュ</span>
            <span>届出順</span>
          </span>
          <div
            className={styles.districtLinks}
            role="group"
            aria-label="選挙区を選んで再生リストを開く"
          >
            {districts.map((district) => (
              <a
                key={district}
                href={talkPlaylistUrl(district)}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.districtLink}
                onClick={() =>
                  trackSiteEvent({
                    name: "entry_video_click",
                    device: currentDevice(),
                  })
                }
              >
                {districtLabels[district]}
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
                <span className="sr-only">
                  の再生リスト（YouTubeを新しいタブで開きます）
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
      <p className={styles.note}>
        どちらから見ても、あとでもう一方に移れます。
      </p>
    </section>
  );
}
