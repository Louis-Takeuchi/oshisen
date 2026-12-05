"use client";
import Link from "next/link";
import {
  backgroundItems,
  candidateAnswerStateLabel,
  correctionsFor,
  getBackgroundAnswer,
  getCandidatePolicyAnswer,
  videoTypeLabel,
  orderedVideosFor,
  type Candidate2026,
} from "@/lib/candidates2026.ts";
import {
  districtLabels,
  questionPath,
  questionTagLabel,
  questionsForDistrict,
  scaleLabels,
} from "@/lib/election2026.ts";
import { CandidatePhoto } from "./candidate-photo";
import { CandidateSaveButton } from "./candidate-actions";
import { ScaleSevenDots } from "@/components/questions/scale-seven";
import { trackSiteEvent } from "@/lib/visitor-events";
import { withYouTubeUtm } from "@/lib/talk-links";
import { MessageButton } from "@/components/messages/message-button";
import { isMessageReceptionOpen } from "@/lib/messages/config.ts";
import { sitePhase } from "@/lib/site-phase.ts";
import styles from "./candidates2026.module.css";

const officialLinkLabels = [
  ["official", "公式サイト"],
  ["x", "X"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["facebook", "Facebook"],
] as const;

/** 候補者ページ（P3-2）。全員同じ構成・同じ並び順。 */
export function CandidateDetail({ candidate }: { candidate: Candidate2026 }) {
  const questions = questionsForDistrict(candidate.district);
  const videos = orderedVideosFor(candidate.id);
  const mainVideo = videos.find((video) => videoTypeLabel(video.videoType) === "本編");
  const corrections = correctionsFor(candidate.id);
  const officialLinks: { key: string; label: string; href: string }[] = [];
  for (const [key, label] of officialLinkLabels) {
    const href = candidate.urls[key];
    if (href) officialLinks.push({ key, label, href });
  }
  return (
    <main id="main" className="container detail-page">
      <Link href="/candidates" className="quiet-link">
        ← 候補者一覧
      </Link>
      <section className={styles.detailHero} aria-label="候補者の基本情報">
        <span
          className={styles.filingBadge}
          aria-label={`届出番号${candidate.filingOrder}`}
        >
          {candidate.filingOrder}
        </span>
        <CandidatePhoto candidate={candidate} size={140} />
        <div className={styles.detailHeroBody}>
          <p className={styles.kana}>{candidate.nameKana || " "}</p>
          <h1 className={styles.detailName}>{candidate.name}</h1>
          <p className={styles.cardMeta}>
            <span>
              {candidate.age !== null
                ? `${candidate.age}歳（投票日時点）`
                : "年齢：確認中"}
            </span>
            <span>{candidate.partyLabel || "党派：確認中"}</span>
            <span>{candidate.incumbency}</span>
            <span>{districtLabels[candidate.district]}</span>
          </p>
          <span className={styles.statusLabel}>
            {candidate.participationStatus}
          </span>
          <div className={styles.cardButtons}>
            <CandidateSaveButton candidate={candidate} />
            <MessageButton candidate={candidate} source="profile" />
          </div>
        </div>
      </section>

      <section className="detail-section" id="policy">
        <p className="eyebrow">P / 政策への回答（8問）</p>
        <h2>政策の回答</h2>
        <p>
          候補者に送った質問の原文と、本人の回答（7段階の位置と理由の全文）をそのまま掲載しています。
        </p>
        {questions.map((question) => {
          const answer = getCandidatePolicyAnswer(candidate.id, question.id);
          return (
            <article
              key={question.id}
              id={`policy-${question.id}`}
              className={styles.policyItem}
            >
              <p className="eyebrow">{questionTagLabel(question)}</p>
              <h3 className={styles.policyQuestionText}>{question.text}</h3>
              {answer && answer.value !== null ? (
                <>
                  <div className={styles.policyPosition}>
                    <ScaleSevenDots
                      value={answer.value}
                      candidateName={candidate.name}
                      size="large"
                    />
                    <span className={styles.policyPositionLabel}>
                      {scaleLabels[answer.value]}（{answer.value}）
                    </span>
                  </div>
                  {answer.reason && (
                    <p className={styles.reasonFull}>{answer.reason}</p>
                  )}
                </>
              ) : (
                <>
                  <p className={styles.policyNonAnswer}>
                    {candidateAnswerStateLabel(answer)}
                  </p>
                  {/* 7段階以外を選んだ場合も、本人が書いた理由はそのまま掲載する。 */}
                  {answer?.reason && (
                    <p className={styles.reasonFull}>{answer.reason}</p>
                  )}
                </>
              )}
              <Link
                href={questionPath(question)}
                className={styles.compareLink}
              >
                この質問でほかの候補者と比べる →
              </Link>
            </article>
          );
        })}
      </section>

      <section className="detail-section" id="background">
        <p className="eyebrow">H / 経験と判断の背景</p>
        <h2>経験と判断の背景・最優先にすること</h2>
        {backgroundItems.map((item) => {
          const answer = getBackgroundAnswer(candidate.id, item.id);
          const oral = answer?.answerType.includes("口頭");
          return (
            <article
              key={item.id}
              id={`background-${item.id}`}
              className={styles.backgroundItem}
            >
              <h3>
                {item.id === "F01" ? "最優先にすること" : item.title}
                <span className="caption">（{item.id}）</span>
              </h3>
              {item.text && (
                <p className={styles.backgroundQuestion}>{item.text}</p>
              )}
              {answer && answer.text ? (
                <p className={styles.reasonFull}>{answer.text}</p>
              ) : oral ? (
                <p className={styles.policyNonAnswer}>
                  口頭回答のため記入なし。インタビュー動画で話しています。
                </p>
              ) : (
                <p className={styles.policyNonAnswer}>未回答</p>
              )}
            </article>
          );
        })}
      </section>

      <section className="detail-section" id="video">
        <p className="eyebrow">インタビュー動画</p>
        <h2>オシセン！トーク</h2>
        {videos.length > 0 ? (
          <>
            <p>
              動画はYouTubeの「オシセン公式チャンネル」で開きます（新しいタブ）。
            </p>
            <div className={styles.officialLinks}>
              {videos.map(
                (video) => (
                  <a
                    key={`${video.videoType}-${video.youtubeUrl}`}
                    href={withYouTubeUtm(video.youtubeUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackSiteEvent({
                        name: "candidate_video_click",
                        district: candidate.district,
                      })
                    }
                  >
                    {videoTypeLabel(video.videoType)}
                    {video.title ? `：${video.title}` : ""} ↗
                  </a>
                ),
              )}
            </div>
            {mainVideo && mainVideo.chapters.length > 0 && (
              <ul className={styles.corrections} aria-label="本編の章">
                {mainVideo.chapters.map((chapter) => (
                  <li key={`${chapter.time}-${chapter.label}`}>
                    <strong>{chapter.time}</strong> {chapter.label}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className={styles.policyNonAnswer}>動画なし</p>
        )}
      </section>

      <section className="detail-section" id="official">
        <h2>本人の公式情報</h2>
        {officialLinks.length ? (
          <div className={styles.officialLinks}>
            {officialLinks.map((link) => (
              <a
                key={link.key}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label} ↗
              </a>
            ))}
          </div>
        ) : (
          <p className={styles.policyNonAnswer}>
            確認済みの公式リンクはまだありません。
          </p>
        )}
      </section>

      {corrections.length > 0 && (
        <section className="detail-section" id="corrections">
          <h2>訂正・本人追記の履歴</h2>
          <p>元の回答は消さずに残し、変更の内容と日付をここに記録します。</p>
          <ul className={styles.corrections}>
            {corrections.map((correction, index) => (
              <li key={`${correction.date}-${index}`}>
                <strong>{correction.date}</strong>（{correction.type}／
                {correction.target}）：{correction.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isMessageReceptionOpen && (
        // 回答と動画を見終わった位置。全候補者のページに同じ文言・同じ形で出す。
        <section className={styles.messageCard} aria-labelledby="message-title">
          <h2 id="message-title">この人に伝えたいことはありますか？</h2>
          <p>
            政策への意見や、対談動画の感想を送れます。オシセンの運営が確認してから、
            {sitePhase === "archive"
              ? "本人へ届けます。"
              : "選挙が終わったあと（12月14日以降）に本人へ届けます。"}
          </p>
          <MessageButton candidate={candidate} source="profile" wide />
        </section>
      )}

      <p className={styles.updatedNote}>
        最終更新：{candidate.updatedAt || "—"}。
        本人の回答をそのまま掲載しています。要約や評価は加えていません。
      </p>
    </main>
  );
}
