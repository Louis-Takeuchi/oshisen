"use client";
import type { ReactNode } from "react";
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
  districtCandidatesPath,
  districtLabels,
  questionPath,
  questionTagLabel,
  questionsForDistrict,
  scaleLabels,
} from "@/lib/election2026.ts";
import {
  PREFECTURE_CANDIDATE_INFO_URL,
  PUBLIC_RECORDS_SOURCE_NAME,
  districtPublicDocuments,
  filedRecordFor,
  isLinkableFiledUrl,
  nameWithReading,
  publicRecordsCheckedOnLabel,
} from "@/lib/public-records.ts";
import { comparisonPath } from "@/lib/comparison.ts";
import { CandidatePhoto } from "./candidate-photo";
import { CandidateSaveButton } from "./candidate-actions";
import { ScaleSevenDots } from "@/components/questions/scale-seven";
import { trackSiteEvent } from "@/lib/visitor-events";
import { withYouTubeUtm } from "@/lib/talk-links";
import { MessageButton } from "@/components/messages/message-button";
import {
  MESSAGE_INTAKE_CLOSED_NOTE,
  isMessageIntakeClosed,
  isMessageReceptionOpen,
} from "@/lib/messages/config.ts";
import { isArchive, sitePhase } from "@/lib/site-phase.ts";
import { electionResultsPaths } from "@/lib/election-facts";
import { TrackedLink } from "@/components/site/tracked-link";
import styles from "./candidates2026.module.css";

const officialLinkLabels = [
  ["official", "公式サイト"],
  ["x", "X"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["facebook", "Facebook"],
] as const;

/** 候補者ページ（P3-2）。全員同じ構成・同じ並び順。 */
export function CandidateDetail({
  candidate,
  breadcrumbs,
}: {
  candidate: Candidate2026;
  breadcrumbs?: ReactNode;
}) {
  const districtLabel = districtLabels[candidate.district];
  const documents = districtPublicDocuments[candidate.district];
  const filedRecord = filedRecordFor(candidate);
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
      {breadcrumbs ?? (
        <Link href="/candidates" className="quiet-link">
          ← 候補者一覧
        </Link>
      )}
      {isArchive && (
        // 全員のページに、同じ位置・同じ文言で出す。当落の印は候補者ページには付けない。
        <TrackedLink
          href={electionResultsPaths[candidate.district]}
          className={styles.resultsLink}
          event={{ name: "results_link_click", district: candidate.district }}
        >
          この選挙区の開票結果 <span aria-hidden="true">→</span>
        </TrackedLink>
      )}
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
            <span>{districtLabel}</span>
          </p>
          <span className={styles.statusLabel}>
            {candidate.participationStatus}
          </span>
          <div className={styles.cardButtons}>
            {/* 一覧のカードと同じ：本編はYouTubeを別タブで開く。本編がなければページ内の動画欄へ。 */}
            {mainVideo ? (
              <a
                href={withYouTubeUtm(mainVideo.youtubeUrl)}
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
                動画を見る ↗
                <span className="sr-only">
                  （YouTubeを新しいタブで開きます）
                </span>
              </a>
            ) : videos.length > 0 ? (
              <a href="#video" className={styles.videoAction}>
                動画を見る ↓
              </a>
            ) : (
              <span className={styles.noLink}>動画なし</span>
            )}
            <CandidateSaveButton candidate={candidate} />
            {/* この人を1人目に入れて比較画面へ。比べる相手は利用者が選ぶ（全候補者のページに同じボタン）。 */}
            <Link href={comparisonPath({ firstId: candidate.id })}>
              ほかの候補と比べる
            </Link>
            <MessageButton candidate={candidate} source="profile" />
          </div>
        </div>
      </section>

      <nav className={styles.pageNav} aria-label="このページの内容">
        <a href="#public-info">公開情報</a>
        <a href="#policy">政策の回答</a>
        <a href="#background">経験と背景</a>
        <a href="#video">動画</a>
        <Link href={districtCandidatesPath(candidate.district)}>
          {districtLabel}の候補者一覧 →
        </Link>
      </nav>

      {/* 全候補者に同じ項目・同じ出典で出す。回答や動画がない候補者のページも、ここから公的な情報へ進める。 */}
      <section className={styles.publicInfo} id="public-info">
        <p className="eyebrow">公開情報</p>
        <h2>選挙管理委員会の公開情報</h2>
        <p>
          {PUBLIC_RECORDS_SOURCE_NAME}
          が公開している資料への案内です。どの候補者のページにも、同じ項目を同じ形で載せています。
        </p>
        <dl className={styles.publicFacts}>
          <div>
            <dt>届出名</dt>
            <dd>{nameWithReading(candidate.name, candidate.nameKana)}</dd>
          </div>
          {filedRecord?.altNames && filedRecord.altNames.length > 0 && (
            <div>
              <dt>ほかの表記</dt>
              <dd>{filedRecord.altNames.join("、")}</dd>
            </div>
          )}
          <div>
            <dt>党派</dt>
            <dd>{candidate.partyLabel || "確認中"}</dd>
          </div>
          <div>
            <dt>選挙区・届出順</dt>
            <dd>
              {districtLabel}・{candidate.filingOrder}番
            </dd>
          </div>
          {filedRecord && (
            <div>
              <dt>届出のあったウェブサイト等</dt>
              <dd>
                {filedRecord.filedUrl &&
                isLinkableFiledUrl(filedRecord.filedUrl) ? (
                  <a
                    href={filedRecord.filedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-link"
                  >
                    {filedRecord.filedUrl} ↗
                  </a>
                ) : (
                  "届出なし"
                )}
                <span className={styles.publicFactNote}>
                  県選管の一覧にある「候補者のウェブサイト等のアドレス」欄です。候補者が届け出た一つのアドレスが載ります。
                </span>
              </dd>
            </div>
          )}
          {officialLinks.length > 0 && (
            <div>
              <dt>本人に確認した公式リンク</dt>
              <dd>
                <span className={styles.officialLinks}>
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
                </span>
              </dd>
            </div>
          )}
        </dl>
        <ul className={styles.publicSources}>
          <li>
            <a
              href={documents.gazetteUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {districtLabel}の選挙公報（PDF） ↗
            </a>
            <span>
              候補者が提出した原稿を、そのまま印刷したものです。政策や経歴を本人のことばで読めます。
            </span>
          </li>
          <li>
            <a
              href={documents.candidateListUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              県選管：{districtLabel}の候補者一覧（PDF） ↗
            </a>
            <span>候補者の氏名・ふりがな・党派の一覧です。</span>
          </li>
          <li>
            <a
              href={PREFECTURE_CANDIDATE_INFO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              県選管：候補者情報・選挙公報のページ ↗
            </a>
            <span>選挙公報の音声読み上げ版も、ここから開けます。</span>
          </li>
        </ul>
        <p className={styles.publicInfoNote}>
          {filedRecord
            ? `氏名・ふりがな・党派・届出順・届出のあったアドレスは、県選管の一覧と照合しています（${publicRecordsCheckedOnLabel}確認）。`
            : `リンク先は${publicRecordsCheckedOnLabel}に確認しました。`}
          年齢と、現職・新人・元職の別は、県選管の一覧にはない項目です。報道などで確認しています。
        </p>
      </section>

      <section className="detail-section" id="policy">
        <p className="eyebrow">P / 政策への回答（8問）</p>
        <h2>政策の回答</h2>
        {isArchive && (
          <p>
            回答は2026年12月の選挙の時点のものです。中身は変えずに残しています。
          </p>
        )}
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
          {isMessageIntakeClosed ? (
            <p>{MESSAGE_INTAKE_CLOSED_NOTE}</p>
          ) : (
            <p>
              政策への意見や、対談動画の感想を送れます。オシセンの運営が確認してから、
              {sitePhase === "archive"
                ? "本人へ届けます。"
                : "選挙が終わったあと（12月14日以降）に本人へ届けます。"}
            </p>
          )}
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
