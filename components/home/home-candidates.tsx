"use client";
import Link from "next/link";
import { useState } from "react";
import {
  candidatesInDistrict,
  hasPolicyAnswers,
  hasPublishedCandidates,
  mainVideoFor,
  type Candidate2026,
} from "@/lib/candidates2026.ts";
import {
  districtLabels,
  districts,
  type District,
} from "@/lib/election2026.ts";
import { trackSiteEvent } from "@/lib/visitor-events";
import { withYouTubeUtm } from "@/lib/talk-links";
import { CandidatePhoto } from "@/components/candidates/candidate-photo";
import { useSavedDistrictDefault } from "@/components/questions/question-session";
import { isArchive } from "@/lib/site-phase";
import styles from "./home-candidates.module.css";

function CandidateLine({ candidate }: { candidate: Candidate2026 }) {
  const video = mainVideoFor(candidate.id);
  const meta = [
    candidate.age !== null ? `${candidate.age}歳` : "",
    candidate.partyLabel,
  ].filter(Boolean);
  return (
    <li className={styles.row}>
      <span
        className={styles.number}
        aria-label={`届出番号${candidate.filingOrder}`}
      >
        {String(candidate.filingOrder).padStart(2, "0")}
      </span>
      <CandidatePhoto candidate={candidate} size={44} round />
      <div className={styles.person}>
        <Link href={`/candidates/${candidate.id}`} className={styles.name}>
          {candidate.name}
        </Link>
        <p className={styles.meta}>{meta.join("・") || " "}</p>
      </div>
      <div className={styles.actions}>
        {hasPolicyAnswers(candidate.id) ? (
          <Link
            href={`/candidates/${candidate.id}#policy`}
            className={styles.answerButton}
            aria-label={`${candidate.name}の回答を見る`}
          >
            回答<span className={styles.wide}>を見る</span>
          </Link>
        ) : (
          <span className={styles.none}>未回答</span>
        )}
        {video ? (
          <a
            href={withYouTubeUtm(video.youtubeUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.videoButton}
            aria-label={`${candidate.name}の対談動画（本編）をYouTubeで見る（新しいタブで開きます）`}
            onClick={() =>
              trackSiteEvent({
                name: "candidate_video_click",
                district: candidate.district,
              })
            }
          >
            動画<span className={styles.wide}>を見る</span>
          </a>
        ) : (
          <span className={styles.none}>動画なし</span>
        )}
      </div>
    </li>
  );
}

/**
 * トップの候補者一覧（仕様 v1.1 3-3）。
 * スマホは選挙区タブ、PCは2選挙区を横に並べる。並びは常に届出順。
 * 未回答・動画なしの候補者も同じ順に載せ、ボタンの代わりに文字でそのまま表示する。
 */
export function HomeCandidates() {
  const defaultDistrict = useSavedDistrictDefault();
  const [selected, setSelected] = useState<District | null>(null);
  const district = selected ?? defaultDistrict;
  return (
    <section
      id="candidates"
      className={styles.section}
      aria-labelledby="home-candidates-title"
    >
      <div className={styles.heading}>
        <h2 id="home-candidates-title">候補者</h2>
        <p className={styles.orderNote}>掲載は届出順</p>
        <Link href="/candidates" className={styles.moreLink}>
          候補者一覧へ <span aria-hidden="true">→</span>
        </Link>
      </div>
      {!hasPublishedCandidates ? (
        <p className={styles.empty}>
          候補者情報は、立候補届出の確認後に、届出順で掲載します。
        </p>
      ) : (
        <>
          <div
            className={styles.tabs}
            role="group"
            aria-label="選挙区の切り替え"
          >
            {districts.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={district === value}
                className={district === value ? styles.activeTab : undefined}
                onClick={() => setSelected(value)}
              >
                {districtLabels[value]}
              </button>
            ))}
          </div>
          <div className={styles.columns}>
            {districts.map((value) => {
              const list = candidatesInDistrict(value);
              return (
                <div
                  key={value}
                  className={`${styles.column} ${
                    district === value ? styles.activeColumn : ""
                  }`}
                >
                  <h3 className={styles.districtName}>
                    {districtLabels[value]}
                    <span>掲載は届出順</span>
                  </h3>
                  {list.length ? (
                    <ol className={styles.list}>
                      {list.map((candidate) => (
                        <CandidateLine key={candidate.id} candidate={candidate} />
                      ))}
                    </ol>
                  ) : (
                    <p className={styles.empty}>
                      この選挙区の候補者情報は、確認でき次第掲載します。
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      {isArchive && hasPublishedCandidates && (
        <p className={styles.archiveNote}>
          当落の印はここには付けません。結果は、開票結果のページ（
          <Link href="/ibaraki-2026/tsukuba/results">つくば市選挙区</Link>・
          <Link href="/ibaraki-2026/tsuchiura/results">土浦市選挙区</Link>
          ）で見られます。
        </p>
      )}
      <Link href="/candidates" className={styles.moreLinkBottom}>
        候補者一覧へ <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
