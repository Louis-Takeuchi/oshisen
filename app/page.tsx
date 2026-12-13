import Link from "next/link";
import { pageMetadata, siteDescription, siteTitle } from "@/lib/seo";
import { WebSiteData } from "@/components/site/organization-data";
import { HomeTitle } from "@/components/home/home-title";
import { ServiceIntroduction } from "@/components/home/service-introduction";
import { NewsSection } from "@/components/home/news-section";
import { projectLabel } from "@/lib/project";
import {
  PREFECTURE_HUB_PATH,
  VOTEMATCH_PATH,
  districtElectionFacts,
} from "@/lib/election-facts";
import { HomeEntry } from "@/components/home/home-entry";
import { HomeCandidates } from "@/components/home/home-candidates";
import {
  ResultsBoard,
  showsResultsBoardOnHome,
} from "@/components/elections/results-board";
import { HomeAfterVote } from "@/components/home/home-after-vote";
import { isArchive } from "@/lib/site-phase";
import {
  candidates2026,
  isDemoData,
  publishedMainVideoCount,
} from "@/lib/candidates2026";
import styles from "./home-pop.module.css";

export const metadata = pageMetadata("/", {
  title: siteTitle,
  description: siteDescription,
  index: true,
});

export default function Home() {
  return (
    <main id="main" className={styles.home}>
      <WebSiteData />
      <HomeTitle />
      {/* 開票結果のボードは、アーカイブでもしばらくトップに残す（lib/site-phase.ts）。外すとカード3枚に戻る。 */}
      {showsResultsBoardOnHome() && <ResultsBoard wide />}
      {isArchive && <HomeAfterVote compact={showsResultsBoardOnHome()} />}
      <HomeEntry />
      <HomeCandidates />
      <NewsSection />
      <section
        className={`${styles.menuSection} ${styles.guideSection}`}
        aria-labelledby="guide-title"
      >
        <div className={styles.sectionHeading}>
          <h2 id="guide-title">はじめての選挙、どこから知る？</h2>
          <p>投票の基本と、地域の情報の調べ方から。</p>
        </div>
        <div className={`${styles.menuGrid} ${styles.guideGrid}`}>
          <Link href="/guides/high-school-election">
            <span className={styles.menuNumber}>はじめての方へ</span>
            <h3>高校生のための選挙ガイド</h3>
            <p>
              18歳になったら投票できる？
              投票の流れや、政策を読むときのポイントを紹介します。
            </p>
            <span className={styles.menuArrow} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </Link>
          <Link href="/tsukuba/elections">
            <span className={styles.menuNumber}>地域の選挙を調べる</span>
            <h3>つくば市の選挙・投票ガイド</h3>
            <p>
              県議選の期日前投票所
              {districtElectionFacts.tsukuba.earlyVotingSites.length}
              か所の場所と時間、当日の投票時間（午後6時まで）、持ち物をまとめています。
            </p>
            <span className={styles.menuArrow} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </Link>
          <Link href="/tsuchiura/elections">
            <span className={styles.menuNumber}>地域の選挙を調べる</span>
            <h3>土浦市の選挙・投票ガイド</h3>
            <p>
              県議選の期日前投票所
              {districtElectionFacts.tsuchiura.earlyVotingSites.length}
              か所の場所と時間、当日の投票時間（午後6時まで）、持ち物をまとめています。
            </p>
            <span className={styles.menuArrow} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </Link>
        </div>
        <Link href={PREFECTURE_HUB_PATH} className={styles.moreLink}>
          茨城県議選2026の日程・定数・選挙区 <span aria-hidden="true">→</span>
        </Link>
        <br />
        <Link href={VOTEMATCH_PATH} className={styles.moreLink}>
          茨城県議選2026 ボートマッチとは <span aria-hidden="true">→</span>
        </Link>
      </section>
      <ServiceIntroduction />
      <section className={styles.menuSection} aria-labelledby="menu-title">
        <div className={styles.sectionHeading}>
          <h2 id="menu-title">利用メニュー</h2>
          <p>現在公開している質問や、取材予定の項目を確認できます。</p>
        </div>
        <div className={styles.menuGrid}>
          <Link href="/diagnosis">
            <span className={styles.menuNumber}>01</span>
            <h3>政策の質問</h3>
            <p>共通6問＋選挙区2問（計8問）への回答と見直し</p>
            <span className={styles.menuArrow} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </Link>
          <Link href="/talk">
            <span className={styles.menuNumber}>02</span>
            <h3>インタビュー動画</h3>
            <p>全員に同じ6つの質問。「オシセン！トーク」</p>
            <span className={styles.menuArrow} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </Link>
          <Link href="/issues">
            <span className={styles.menuNumber}>03</span>
            <h3>質問の一覧</h3>
            <p>共通6問＋選挙区2問を1問ずつ見る</p>
            <span className={styles.menuArrow} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </Link>
        </div>
        <Link href="/interests" className={styles.moreLink}>
          関心のあるテーマの選択 <span aria-hidden="true">→</span>
        </Link>
      </section>
      <section className={styles.statusSection} aria-labelledby="status-title">
        <div className={styles.statusIntro}>
          <span className={styles.statusLabel}>
            {isArchive ? "アーカイブ" : "公開中"}
          </span>
          <h2 id="status-title">
            {isArchive ? "この選挙で掲載したもの" : "公開状況"}
          </h2>
          <p>{projectLabel}</p>
          <p>
            候補者の回答と対談動画を、選挙区ごとの立候補届出順に掲載しています。回答や動画がない方も、同じ順でそのまま掲載しています。
            {isArchive && "回答と動画の数は、12月12日の最終更新の時点のものです。"}
          </p>
          <Link href="/about#project" className={styles.moreLink}>
            つくば市・土浦市での取り組みの詳細 <span aria-hidden="true">→</span>
          </Link>
        </div>
        <dl className={styles.statusList}>
          <div>
            <dt>政策の質問</dt>
            <dd>
              <strong>8問</strong>
              <span>候補者と同じ質問</span>
            </dd>
          </div>
          <div>
            <dt>候補者情報</dt>
            <dd>
              <strong>{candidates2026.length}人</strong>
              <span>
                {isDemoData ? "デモ表示（架空）" : isArchive ? "届出順に掲載" : "掲載中"}
              </span>
            </dd>
          </div>
          <div>
            <dt>対談動画</dt>
            <dd>
              <strong>{publishedMainVideoCount}本</strong>
              <span>
                {isDemoData ? "デモ表示（架空）" : isArchive ? "YouTubeで公開" : "公開中"}
              </span>
            </dd>
          </div>
        </dl>
      </section>
      <section className={styles.policySection} aria-labelledby="policy-title">
        <h2 id="policy-title">掲載方針</h2>
        <p>
          本人の回答と出典を確認して掲載します。
          <br />
          利用者が自分で投票について考えるための材料として、政策の問いや情報の見方を紹介しています。
        </p>
        <p>
          取材・回答のご案内は、公開連絡先を確認できた方から順次お送りしています。
          連絡先の確認時期により、ご案内の時期が異なる場合があります。
        </p>
        <div>
          <Link href="/method">
            回答の比較方法 <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/neutrality">
            中立性ポリシー <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/neutrality#outreach">
            ご案内の順序・回答期間 <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/sources">
            情報源・掲載状況 <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/about">
            運営情報 <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
