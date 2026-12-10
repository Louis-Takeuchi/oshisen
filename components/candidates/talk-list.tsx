"use client";
import Link from "next/link";
import { useState } from "react";
import {
  candidatesInDistrict,
  orderedVideosFor,
  videoTypeLabel,
} from "@/lib/candidates2026.ts";
import {
  districtLabels,
  districts,
  type District,
} from "@/lib/election2026.ts";
import { trackSiteEvent } from "@/lib/visitor-events";
import { talkPlaylistUrl, withYouTubeUtm } from "@/lib/talk-links";
import { useSavedDistrictDefault } from "@/components/questions/question-session";
import { CandidatePhoto } from "./candidate-photo";
import styles from "./candidates2026.module.css";

/**
 * インタビュー動画一覧（P3-5、仕様 v1.1 第5章）。選挙区の切り替え＋届出順のカード。
 * 動画はサイトに埋め込まず、候補者ごとに「本編」「1分間フラッシュ」「人となり」「政策」を
 * YouTubeへのリンク（別タブ）として並べる。動画が1本もない候補者は「動画なし」と
 * そのまま表示し、候補者のカードは消さない（届出順の位置を空けない）。
 */
export function TalkList() {
  const defaultDistrict = useSavedDistrictDefault();
  const [selected, setSelected] = useState<District | null>(null);
  const district = selected ?? defaultDistrict;
  const setDistrict = setSelected;
  const list = candidatesInDistrict(district);
  return (
    <section aria-label="候補者ごとのインタビュー動画">
      <div
        className={styles.districtTabs}
        role="group"
        aria-label="選挙区の切り替え"
      >
        {districts.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={district === value}
            className={district === value ? styles.activeTab : undefined}
            onClick={() => setDistrict(value)}
          >
            {districtLabels[value]}
          </button>
        ))}
      </div>
      <p className={styles.orderNote}>
        掲載は届出順です。動画はYouTubeの「オシセン公式チャンネル」で開きます。
      </p>
      <p>
        <a
          href={talkPlaylistUrl(district)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link"
        >
          {districtLabels[district]}の再生リスト（本編・届出順）をYouTubeで開く
          ↗<span className="sr-only">（新しいタブで開きます）</span>
        </a>
      </p>
      {list.length === 0 ? (
        <div className="empty-notice">
          <p>この選挙区の候補者情報は、確認でき次第掲載します。</p>
        </div>
      ) : (
        list.map((candidate) => {
          const videos = orderedVideosFor(candidate.id);
          return (
            <article
              key={candidate.id}
              id={candidate.id}
              className={styles.card}
              aria-label={`${candidate.name}のインタビュー動画`}
            >
              <div className={styles.cardHead}>
                <span
                  className={styles.filingBadge}
                  aria-label={`届出番号${candidate.filingOrder}`}
                >
                  {candidate.filingOrder}
                </span>
                <CandidatePhoto candidate={candidate} size={56} round />
                <div className={styles.cardBody}>
                  <p className={styles.kana}>
                    {candidate.nameKana || " "}
                  </p>
                  <h2 className={styles.cardName}>{candidate.name}</h2>
                </div>
              </div>
              <div className={styles.cardButtons}>
                {videos.length === 0 && (
                  <span className={styles.noLink}>動画なし</span>
                )}
                {videos.map((video) => (
                  <a
                    key={`${video.videoType}-${video.youtubeUrl}`}
                    href={withYouTubeUtm(video.youtubeUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.videoAction}
                    onClick={() =>
                      trackSiteEvent({
                        name: "candidate_video_click",
                        district: candidate.district,
                      })
                    }
                  >
                    {videoTypeLabel(video.videoType)}
                    {video.duration ? `（${video.duration}）` : ""} ↗
                    <span className="sr-only">
                      （YouTubeを新しいタブで開きます）
                    </span>
                  </a>
                ))}
                <Link
                  href={`/candidates/${candidate.id}`}
                  className={styles.primaryAction}
                >
                  回答を見る →
                </Link>
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
