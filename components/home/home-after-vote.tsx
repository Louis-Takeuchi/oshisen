import Link from "next/link";
import { districtLabels, districts, type District } from "@/lib/election2026";
import { candidatesInDistrict, isDemoData } from "@/lib/candidates2026";
import {
  districtElectionFacts,
  electionResultsPaths,
} from "@/lib/election-facts";
import {
  RESULTS_PENDING_LABEL,
  resultsStatusLabel,
} from "@/lib/election-results";
import {
  RECORDS_INDEX_PATH,
  currentElection,
  electionRecordPath,
} from "@/lib/elections";
import { publishedResults } from "@/components/elections/results-board";
import { TrackedLink } from "@/components/site/tracked-link";
import styles from "./home-after-vote.module.css";

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/**
 * トップの「投票が終わりました」（アーカイブ版仕様 v1.2 第4章 #4）。
 * 開票結果のページ2枚と、この選挙の記録への入口。候補者の名前・当選の印はここに出さない。
 */
export function HomeAfterVote({
  compact = false,
}: {
  /** 上に開票結果のボードを出しているとき：結果のカード2枚と見出しを省き、記録への入口だけにする。 */
  readonly compact?: boolean;
}) {
  // 結果を載せた選挙区（確定、または開票率100％の開票速報）のカードを先に出す。
  // 確定結果を確認中の選挙区が残っているあいだだけ。全部そろえば、いつもの並びに戻る。
  const isFinal = (district: District) => publishedResults(district) !== null;
  const ordered = [
    ...districts.filter(isFinal),
    ...districts.filter((district) => !isFinal(district)),
  ];
  return (
    <section
      className={`${styles.section} ${compact ? styles.compact : ""}`}
      aria-labelledby={compact ? undefined : "after-vote-title"}
      aria-label={compact ? "この選挙の記録" : undefined}
    >
      {!compact && (
        <h2 id="after-vote-title" className={styles.heading}>
          投票が終わりました
        </h2>
      )}
      <div className={styles.cards}>
        {(compact ? [] : ordered).map((district) => {
          const count = isDemoData ? 0 : candidatesInDistrict(district).length;
          const results = publishedResults(district);
          return (
            <TrackedLink
              key={district}
              href={electionResultsPaths[district]}
              className={styles.resultCard}
              event={{ name: "results_link_click", district }}
            >
              <span className={styles.cardText}>
                <span className={styles.label}>
                  開票結果<i aria-hidden="true" />
                  {results ? resultsStatusLabel(results) : RESULTS_PENDING_LABEL}
                </span>
                <strong>{districtLabels[district]}</strong>
                <span className={styles.sub}>
                  定数{districtElectionFacts[district].seats}
                  {count > 0 && `・${count}人が立候補`}
                </span>
              </span>
              <span className={styles.circle}>
                <Arrow />
              </span>
            </TrackedLink>
          );
        })}
        <Link
          href={electionRecordPath(currentElection.id)}
          className={styles.recordCard}
        >
          <span className={styles.cardText}>
            <span className={styles.label}>{currentElection.shortName}</span>
            <strong>オシセンの記録を見る</strong>
            <span className={styles.sub}>掲載したものと、使われ方の記録</span>
          </span>
          <span className={styles.circle}>
            <Arrow />
          </span>
        </Link>
      </div>
      <Link href={RECORDS_INDEX_PATH} className={styles.more}>
        オシセンのこれまでの記録（選挙の一覧） <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
