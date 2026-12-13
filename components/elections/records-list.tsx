"use client";
import { useState } from "react";
import Link from "next/link";
import {
  archivedElections,
  electionDateLabel,
  electionRecordPath,
  regionNames,
  regions,
  upcomingElections,
  type ElectionRecord,
  type Region,
} from "@/lib/elections";
import { trackSiteEvent } from "@/lib/visitor-events";
import styles from "./records.module.css";

export interface ElectionCounts {
  readonly candidates: number;
  readonly questions: number;
  readonly videos: number;
}

/** 次の選挙（準備中）。押せないカード。候補者・立候補予定者の情報は載せない。 */
export function UpcomingCard({ election }: { election: ElectionRecord }) {
  return (
    <div className={styles.nextCard}>
      <span className={styles.nextTop}>
        {election.whenLabel}
        <span className={styles.badgeSoft}>準備中</span>
      </span>
      <strong>{election.name}</strong>
      <p>選挙が終わったら、ここに記録が加わります。</p>
    </div>
  );
}

/**
 * 終わった選挙のカード。カード全体が1つのリンクで、その選挙の記録ページを同じタブで開く。
 * 候補者の名前・顔・当落は出さない。
 */
export function ElectionCard({
  election,
  counts,
}: {
  election: ElectionRecord;
  counts?: ElectionCounts;
}) {
  const path = electionRecordPath(election.id);
  return (
    <Link
      href={path}
      className={styles.electionCard}
      onClick={() =>
        trackSiteEvent({ name: "records_card_click", electionId: election.id })
      }
    >
      <span className={styles.cardTop}>
        {election.votingDate
          ? `${electionDateLabel(election.votingDate)} 投票`
          : election.whenLabel}
        <span className={styles.badgeInk}>記録</span>
      </span>
      <strong>{election.name}</strong>
      <span className={styles.districts}>{election.districts.join("・")}</span>
      <span className={styles.chips}>
        {counts && (
          <>
            <span>候補者{counts.candidates}人</span>
            <span>政策の質問{counts.questions}問</span>
            <span>対談動画{counts.videos}本</span>
          </>
        )}
        <span>開票結果</span>
      </span>
      <span className={styles.cardUrl}>oshisen.com{path}</span>
      <span className={styles.circleInk} aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}

/** 「これまでの記録」の一覧。地域でしぼれる。並びは投票日の新しい順。 */
export function RecordsList({
  counts,
}: {
  counts: Readonly<Record<string, ElectionCounts>>;
}) {
  const [region, setRegion] = useState<Region | null>(null);
  const inRegion = (election: ElectionRecord) =>
    region === null || election.regions.includes(region);
  const upcoming = upcomingElections().filter(inRegion);
  const archived = archivedElections().filter(inRegion);
  const years = [
    ...new Set(archived.map((election) => (election.votingDate ?? "").slice(0, 4))),
  ];
  return (
    <>
      <div className={styles.filters} role="group" aria-label="地域でしぼる">
        <button
          type="button"
          aria-pressed={region === null}
          onClick={() => setRegion(null)}
        >
          すべて
        </button>
        {regions.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={region === value}
            onClick={() => setRegion(value)}
          >
            {regionNames[value]}
          </button>
        ))}
      </div>

      {upcoming.length > 0 && (
        <>
          <h2 className={styles.groupLabel}>次の選挙</h2>
          <div className={styles.cardList}>
            {upcoming.map((election) => (
              <UpcomingCard key={election.id} election={election} />
            ))}
          </div>
        </>
      )}

      {years.map((year) => (
        <section key={year} aria-label={`${year}年の記録`}>
          <h2 className={styles.year}>{year}</h2>
          <div className={styles.cardList}>
            {archived
              .filter((election) => (election.votingDate ?? "").startsWith(year))
              .map((election) => (
                <ElectionCard
                  key={election.id}
                  election={election}
                  counts={counts[election.id]}
                />
              ))}
          </div>
        </section>
      ))}

      {archived.length === 0 && (
        <p className={styles.empty}>
          この地域の、終わった選挙の記録はまだありません。
        </p>
      )}
    </>
  );
}
