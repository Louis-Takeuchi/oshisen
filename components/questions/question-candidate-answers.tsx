"use client";
import Link from "next/link";
import { useState } from "react";
import {
  districtLabels,
  districts,
  scaleLabels,
  type District,
  type SentQuestion,
} from "@/lib/election2026.ts";
import {
  candidateAnswerStateLabel,
  candidatesInDistrict,
  getCandidatePolicyAnswer,
  hasPublishedCandidates,
} from "@/lib/candidates2026.ts";
import { useQuestionSession } from "./question-session";
import { ScaleSevenDots } from "./scale-seven";
import { MessageButton } from "@/components/messages/message-button";
import { isMessageReceptionOpen } from "@/lib/messages/config.ts";
import type { MessageSource } from "@/lib/messages/fields.ts";
import { CandidatePhoto } from "@/components/candidates/candidate-photo";
import styles from "./question-candidate-answers.module.css";

export const PRE_ANNOUNCEMENT_ROW_NOTICE =
  "候補者の回答は、立候補届出の確認後に届出順でここに並びます";

/** 理由の冒頭は全員同じ80字で切る。 */
export function truncateReason(text: string, limit = 80): string {
  const characters = Array.from(text.replace(/\s+/g, " ").trim());
  if (characters.length <= limit) return characters.join("");
  return `${characters.slice(0, limit).join("")}…`;
}

/**
 * 質問ごとに候補者の回答を届出順で1行ずつ並べる（P3-3）。
 * 告示前（公開候補者0人）は案内の枠だけを出す。
 * 非回答は丸を出さず文言で表示し、行は消さない。並べ替え機能は作らない。
 * messageSource を渡した画面（結果画面）では、全候補者の行に同じメッセージのボタンを出す。
 */
export function QuestionCandidateAnswers({
  question,
  headingLevel = "h2",
  messageSource,
  preferredDistrict,
}: {
  question: SentQuestion;
  headingLevel?: "h2" | "h3";
  messageSource?: MessageSource;
  /** 共通の質問で最初に見せる選挙区。利用者がこの部品の中で切り替えたら、そちらを優先する。 */
  preferredDistrict?: District;
}) {
  const showMessageButtons = Boolean(messageSource) && isMessageReceptionOpen;
  const { state } = useQuestionSession();
  const [selected, setSelected] = useState<District | null>(null);
  const defaultDistrict: District =
    question.scope !== "common"
      ? question.scope
      : (preferredDistrict ??
        (state.district === "tsuchiura" ? "tsuchiura" : "tsukuba"));
  const district = selected ?? defaultDistrict;
  const setDistrict = setSelected;
  const Heading = headingLevel;

  if (!hasPublishedCandidates)
    return (
      <div className={styles.preNotice}>
        <p>{PRE_ANNOUNCEMENT_ROW_NOTICE}</p>
      </div>
    );

  const list = candidatesInDistrict(district);
  const userAnswer = state.answers[question.id]?.answer;
  const userValue =
    userAnswer?.status === "answered" ? userAnswer.value : null;

  return (
    <section className={styles.answers} aria-label="候補者の回答">
      <div className={styles.answersHead}>
        <Heading className={styles.answersTitle}>候補者の回答（届出順）</Heading>
        {question.scope === "common" ? (
          <div
            className={styles.districtSwitch}
            role="group"
            aria-label="選挙区の切り替え"
          >
            {districts.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={district === value}
                className={district === value ? styles.activeDistrict : ""}
                onClick={() => setDistrict(value)}
              >
                {districtLabels[value]}
              </button>
            ))}
          </div>
        ) : (
          <p className={styles.districtNote}>{districtLabels[district]}</p>
        )}
      </div>
      {list.length === 0 ? (
        <div className={styles.preNotice}>
          <p>{PRE_ANNOUNCEMENT_ROW_NOTICE}</p>
        </div>
      ) : (
        <ol className={styles.rows}>
          {list.map((candidate) => {
            const answer = getCandidatePolicyAnswer(candidate.id, question.id);
            const stateLabel = candidateAnswerStateLabel(answer);
            // 理由は、7段階の回答でも「判断材料が足りない」などの回答でも同じ形で出す。
            const excerpt = answer?.reason ? truncateReason(answer.reason) : "";
            const reason = !answer?.reason ? null : excerpt.endsWith("…") ||
              answer.reason.includes("\n") ? (
              <details className={styles.reason}>
                <summary>
                  <span className={styles.reasonExcerpt}>{excerpt}</span>
                  <span className={styles.readAll}>全文を読む</span>
                </summary>
                <p className={styles.reasonFull}>{answer.reason}</p>
              </details>
            ) : (
              // 80字以内で全文が見えている理由には「全文を読む」を出さない。
              <p className={styles.reasonExcerpt}>{excerpt}</p>
            );
            return (
              <li key={candidate.id} className={styles.row}>
                <div className={styles.rowHead}>
                  <span className={styles.filingOrder}>
                    {candidate.filingOrder}
                  </span>
                  <CandidatePhoto candidate={candidate} size={40} round />
                  <Link
                    href={`/candidates/${candidate.id}`}
                    className={styles.name}
                  >
                    {candidate.name}
                  </Link>
                </div>
                {answer && answer.value !== null ? (
                  <div className={styles.answerBody}>
                    <div className={styles.dotsLine}>
                      <ScaleSevenDots
                        value={answer.value}
                        userValue={userValue}
                        candidateName={candidate.name}
                      />
                      <span className={styles.valueLabel}>
                        {scaleLabels[answer.value]}（{answer.value}）
                      </span>
                    </div>
                    {reason}
                  </div>
                ) : (
                  <div className={styles.answerBody}>
                    <p className={styles.nonAnswer}>{stateLabel}</p>
                    {reason}
                  </div>
                )}
                {showMessageButtons && messageSource && (
                  // 回答の有無・内容にかかわらず、全員の行に同じ文言・色・大きさで出す。
                  <div className={styles.rowAction}>
                    <MessageButton
                      candidate={candidate}
                      source={messageSource}
                      questionId={question.id}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {userValue !== null && list.length > 0 && (
        <p className={styles.legend}>
          <span className={styles.legendUser} aria-hidden="true" />
          あなたの回答の位置
        </p>
      )}
      {showMessageButtons && list.length > 0 && (
        <p className={styles.messageNote}>
          メッセージのボタンは、回答の有無にかかわらず全員に同じ形で出ます。
        </p>
      )}
    </section>
  );
}
