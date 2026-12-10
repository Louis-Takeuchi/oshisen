"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  candidateAnswerStateLabel,
  candidatesInDistrict,
  getBackgroundAnswer,
  getCandidatePolicyAnswer,
  hasPublishedCandidates,
  orderedVideosFor,
  videoTypeLabel,
} from "@/lib/candidates2026.ts";
import {
  districtLabels,
  districts,
  questionPath,
  questionTagLabel,
  questionsForDistrict,
  scaleLabels,
  userAnswerLabel,
  type District,
} from "@/lib/election2026.ts";
import {
  arrangeQuestions,
  comparedCandidates,
  comparisonPath,
  differenceLabel,
  emptyComparisonSelection,
  questionDifference,
  type ComparisonOrder,
  type ComparisonSelection,
} from "@/lib/comparison.ts";
import { trackEvent } from "@/lib/operation-log";
import { withYouTubeUtm } from "@/lib/talk-links";
import { trackSiteEvent } from "@/lib/visitor-events";
import {
  useQuestionSession,
  useSavedDistrictDefault,
} from "@/components/questions/question-session";
import { ScaleSevenDots } from "@/components/questions/scale-seven";
import { CandidatePhoto } from "./candidate-photo";
import { truncateReason } from "@/components/questions/question-candidate-answers";
import styles from "./candidates2026.module.css";

const orderLabels: Record<ComparisonOrder, string> = {
  question: "質問の順",
  difference: "違いが大きい順",
};
const orders: readonly ComparisonOrder[] = ["question", "difference"];

const noopSubscribe = () => () => {};
/** 端末の共有メニュー（LINEなどへ送る）が使えるか。サーバーでは false。 */
function useCanShare() {
  return useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );
}

/**
 * 2人を比べる（P3-4）。同じ選挙区から2人を選び、8問を左右に並べる。
 * - 初期表示は空欄（届出番号1番・2番を自動で選ばない）。候補者ページから来たときは、その人だけが入る。
 *   もう1人は必ず利用者が選ぶ（運営が比べる相手を示さない）。
 * - 2人の左右は、選んだ順ではなく届出順。
 * - 選んだ内容は URL（?a=・?b=・?order=）に入るので、そのまま共有できる。
 * - 「違いが大きい順」は質問の並びだけを変える。合計や一致率は出さない（lib/comparison.ts）。
 */
export function CandidateComparison({
  initial = emptyComparisonSelection,
}: {
  initial?: ComparisonSelection;
}) {
  const defaultDistrict = useSavedDistrictDefault();
  const [selection, setSelection] = useState(initial);
  const [shareMessage, setShareMessage] = useState("");
  const canShare = useCanShare();
  const { state: session, ready: sessionReady } = useQuestionSession();
  const district = selection.district ?? defaultDistrict;
  const { firstId, secondId, order } = selection;
  const list = candidatesInDistrict(district);
  const pair = comparedCandidates(district, [firstId, secondId]);
  const questions = questionsForDistrict(district);
  const arranged =
    pair.length === 2
      ? arrangeQuestions(
          questions,
          (question) => questionDifference(question.id, pair[0].id, pair[1].id),
          order,
        )
      : { comparable: questions, notComparable: [] };
  const hasOwnAnswer =
    sessionReady &&
    questions.some((question) => session.answers[question.id]?.answer);

  function update(next: ComparisonSelection) {
    setSelection(next);
    setShareMessage("");
    // 選んだ内容を URL に残す（履歴は増やさない）。読み込み直しや共有で同じ画面に戻れる。
    window.history.replaceState(null, "", comparisonPath(next));
  }
  function changeDistrict(next: District) {
    update({ district: next, firstId: "", secondId: "", order });
  }
  function choose(slot: "firstId" | "secondId", id: string) {
    update({ ...selection, district, [slot]: id });
    if (id) trackEvent("candidate_compare_add", { candidateId: id });
  }
  function shareUrl() {
    return new URL(comparisonPath(selection), window.location.origin).href;
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setShareMessage("この比較のリンクをコピーしました。");
    } catch {
      setShareMessage(
        "コピーできませんでした。アドレス欄のURLをそのまま送れます。",
      );
    }
  }
  async function openShareMenu() {
    try {
      await navigator.share({
        title: `${pair.map((candidate) => `${candidate.name}さん`).join("と")}の回答を比べる｜オシセン`,
        url: shareUrl(),
      });
    } catch {
      /* 共有メニューを閉じただけのときも、ここに来る。何もしない。 */
    }
  }

  function renderQuestion(question: (typeof questions)[number]) {
    const difference =
      pair.length === 2
        ? questionDifference(question.id, pair[0].id, pair[1].id)
        : null;
    const own = sessionReady ? session.answers[question.id]?.answer : undefined;
    return (
      <section
        className="answer-review"
        key={question.id}
        id={`compare-${question.id}`}
      >
        <p className="eyebrow">{questionTagLabel(question)}</p>
        <h2>{question.text}</h2>
        {(difference !== null || own) && (
          <p className={styles.compareMeta}>
            {difference !== null && (
              <span className={styles.compareDifference}>
                {differenceLabel(difference)}
              </span>
            )}
            {own && (
              <span className={styles.compareYou}>
                あなた：{userAnswerLabel(own)}
              </span>
            )}
          </p>
        )}
        <div className={styles.compareColumns}>
          {pair.map((candidate) => {
            const answer = getCandidatePolicyAnswer(candidate.id, question.id);
            return (
              <div key={candidate.id} className={styles.compareCell}>
                <p className={styles.compareName}>
                  <CandidatePhoto candidate={candidate} size={32} round />
                  <span>
                    {candidate.filingOrder}. {candidate.name}
                  </span>
                </p>
                {answer && answer.value !== null ? (
                  <>
                    <div className={styles.policyPosition}>
                      <ScaleSevenDots
                        value={answer.value}
                        candidateName={candidate.name}
                      />
                      <span className={styles.policyPositionLabel}>
                        {scaleLabels[answer.value]}（{answer.value}）
                      </span>
                    </div>
                    {answer.reason && (
                      <p className="caption">{truncateReason(answer.reason)}</p>
                    )}
                  </>
                ) : (
                  <>
                    <p className={styles.policyNonAnswer}>
                      {candidateAnswerStateLabel(answer)}
                    </p>
                    {answer?.reason && (
                      <p className="caption">{truncateReason(answer.reason)}</p>
                    )}
                  </>
                )}
                <Link
                  href={`/candidates/${candidate.id}#policy-${question.id}`}
                  className={styles.compareLink}
                >
                  全文を読む →
                </Link>
              </div>
            );
          })}
        </div>
        <Link href={questionPath(question)} className={styles.compareLink}>
          この質問を候補者全員の回答で見る →
        </Link>
      </section>
    );
  }

  return (
    <main id="main" className="container page-main">
      <p className="eyebrow">政策への回答</p>
      <h1>2人の回答を比べる</h1>
      <p className="lead">
        同じ選挙区から2人を選ぶと、8問を左右に並べます。比べるのは1問ずつで、2人の左右は届出順です。
      </p>
      {!hasPublishedCandidates ? (
        <div className="empty-notice">
          <h2>候補者の回答は届出の確認後に掲載します</h2>
          <p>
            候補者の回答は、立候補届出の確認後に届出順で掲載します。掲載した選挙区から、ここで2人ずつ見比べられます。
          </p>
          <Link href="/diagnosis" className="text-link">
            先に自分の回答を試す →
          </Link>
        </div>
      ) : (
        <>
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
                onClick={() => changeDistrict(value)}
              >
                {districtLabels[value]}
              </button>
            ))}
          </div>
          <div className={styles.compareSelects}>
            {(
              [
                ["1人目", "firstId", firstId, secondId],
                ["2人目", "secondId", secondId, firstId],
              ] as const
            ).map(([label, slot, value, otherId]) => (
              <label key={label}>
                {label}
                <select
                  value={value}
                  onChange={(event) => choose(slot, event.target.value)}
                >
                  <option value="">選んでください（届出順）</option>
                  {list.map((candidate) => (
                    <option
                      key={candidate.id}
                      value={candidate.id}
                      disabled={candidate.id === otherId}
                    >
                      {candidate.filingOrder}. {candidate.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {pair.length === 2 ? (
            <>
              <div className={styles.compareTools}>
                <div
                  className={styles.districtTabs}
                  role="group"
                  aria-label="質問の並び"
                >
                  {orders.map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={order === value}
                      className={order === value ? styles.activeTab : undefined}
                      onClick={() => update({ ...selection, order: value })}
                    >
                      {orderLabels[value]}
                    </button>
                  ))}
                </div>
                <div className={styles.compareShare}>
                  <button type="button" onClick={copyLink}>
                    リンクをコピー
                  </button>
                  {canShare && (
                    <button type="button" onClick={openShareMenu}>
                      共有する
                    </button>
                  )}
                </div>
              </div>
              <p className={styles.orderNote} role="status">
                {shareMessage}
              </p>
              <p className={styles.orderNote}>
                {order === "difference"
                  ? "2人の回答が7段階で何段階ちがうかを質問ごとに数え、差が大きい質問から並べています。差が同じ質問は質問の順です。質問をまたいだ合計は出していません。"
                  : "質問票の順に並べています。「違いが大きい順」にすると、2人の回答の差が大きい質問から読めます。"}
                {sessionReady && !hasOwnAnswer && (
                  <>
                    {" "}
                    <Link href="/diagnosis" className="inline-link">
                      質問に答える
                    </Link>
                    と、あなたの回答も各質問に小さく並びます。
                  </>
                )}
              </p>
              {arranged.comparable.map(renderQuestion)}
              {arranged.notComparable.length > 0 && (
                <>
                  <h2 className={styles.compareGroupHeading}>
                    差を数えられない質問
                  </h2>
                  <p className={styles.orderNote}>
                    どちらかが7段階で答えていない質問です。質問の順に並べています。
                  </p>
                  {arranged.notComparable.map(renderQuestion)}
                </>
              )}
              <section className="answer-review" id="compare-F01">
                <p className="eyebrow">経験と判断の背景（F01）</p>
                <h2>最優先にすること</h2>
                <p className={styles.orderNote}>
                  「次の任期で最優先に取り組みたい県政課題を一つ」という質問への回答です。
                </p>
                <div className={styles.compareColumns}>
                  {pair.map((candidate) => {
                    const answer = getBackgroundAnswer(candidate.id, "F01");
                    return (
                      <div key={candidate.id} className={styles.compareCell}>
                        <p className={styles.compareName}>
                          <CandidatePhoto candidate={candidate} size={32} round />
                          <span>
                            {candidate.filingOrder}. {candidate.name}
                          </span>
                        </p>
                        {answer?.text ? (
                          <p className="caption">
                            {truncateReason(answer.text, 120)}
                          </p>
                        ) : (
                          <p className={styles.policyNonAnswer}>
                            {answer?.answerType.includes("口頭")
                              ? "口頭回答のため記入なし。インタビュー動画で話しています。"
                              : "未回答"}
                          </p>
                        )}
                        <Link
                          href={`/candidates/${candidate.id}#background-F01`}
                          className={styles.compareLink}
                        >
                          全文を読む →
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="answer-review" id="compare-video">
                <p className="eyebrow">インタビュー動画</p>
                <h2>オシセン！トーク</h2>
                <p className={styles.orderNote}>
                  動画はYouTubeの「オシセン公式チャンネル」で開きます（新しいタブ）。
                </p>
                <div className={styles.compareColumns}>
                  {pair.map((candidate) => {
                    const videos = orderedVideosFor(candidate.id);
                    return (
                      <div key={candidate.id} className={styles.compareCell}>
                        <p className={styles.compareName}>
                          <CandidatePhoto candidate={candidate} size={32} round />
                          <span>
                            {candidate.filingOrder}. {candidate.name}
                          </span>
                        </p>
                        {videos.length > 0 ? (
                          <div className={styles.officialLinks}>
                            {videos.map((video) => (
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
                                {videoTypeLabel(video.videoType)} ↗
                                <span className="sr-only">
                                  （{candidate.name}さんの動画。YouTubeを新しいタブで開きます）
                                </span>
                              </a>
                            ))}
                          </div>
                        ) : (
                          <p className={styles.policyNonAnswer}>動画なし</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <div className="empty-notice">
              <p>
                {pair.length === 1
                  ? `${pair[0].name}さんを選んでいます。比べる相手を、もう1つの欄から選んでください。届出順に並んでいます。`
                  : "上の2つの欄から、同じ選挙区の候補者を2人選んでください。届出順に並んでいます。"}
              </p>
            </div>
          )}
        </>
      )}
      <div className="exploration-links">
        <Link href="/candidates">候補者一覧へ →</Link>
        <Link href="/talk">インタビュー動画へ →</Link>
      </div>
    </main>
  );
}
