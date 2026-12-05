"use client";
import {
  scaleAxisLabels,
  scaleLabels,
  scaleValues,
  type District,
  type ScaleValue,
  type SentQuestion,
} from "@/lib/election2026.ts";
import {
  candidateAnswerStateLabel,
  candidatesInDistrict,
  getCandidatePolicyAnswer,
} from "@/lib/candidates2026.ts";
import { answerGap } from "@/lib/answer-comparison.ts";
import styles from "./scale-strip.module.css";

const gapClass = [styles.gap0, styles.gap1, styles.gap2, styles.gap3] as const;

/** 目盛りの上では姓だけを出す。同じ選挙区に同じ姓の人がいれば氏名全体にする。 */
function shortNames(names: readonly string[]): Map<string, string> {
  const family = (name: string) => name.split(/\s+/)[0] || name;
  const count = new Map<string, number>();
  for (const name of names)
    count.set(family(name), (count.get(family(name)) ?? 0) + 1);
  return new Map(
    names.map((name) => [
      name,
      count.get(family(name)) === 1 ? family(name) : name,
    ]),
  );
}

/**
 * 1つの質問について、利用者と候補者全員を1本の7段階の目盛りに載せる。
 * 同じ位置の中は届出順。7段階で答えていない人・未回答の人は、目盛りの下に全員の名前を出す。
 */
export function ScaleStrip({
  question,
  district,
  userValue,
}: {
  question: SentQuestion;
  district: District;
  userValue: ScaleValue | null;
}) {
  const candidates = candidatesInDistrict(district);
  if (candidates.length === 0) return null;
  const short = shortNames(candidates.map((candidate) => candidate.name));
  const entries = candidates.map((candidate) => ({
    candidate,
    answer: getCandidatePolicyAnswer(candidate.id, question.id),
  }));
  const offScale = entries.filter(
    ({ answer }) => answer && answer.value === null,
  );
  const unanswered = entries.filter(({ answer }) => !answer);
  const summary = entries
    .filter(({ answer }) => answer && answer.value !== null)
    .map(
      ({ candidate, answer }) =>
        `${candidate.name}：${scaleLabels[answer!.value!]}（${answer!.value}）`,
    )
    .join("、");
  return (
    <div className={styles.strip}>
      <p className="sr-only">
        7段階の目盛り上の位置。あなた：
        {userValue === null
          ? "7段階では答えていない"
          : `${scaleLabels[userValue]}（${userValue}）`}
        。{summary ? `候補者：${summary}。` : "7段階で答えた候補者はいません。"}
      </p>
      <div className={styles.columns} aria-hidden="true">
        {scaleValues.map((value) => (
          <div
            key={value}
            className={`${styles.column} ${userValue === value ? styles.yourColumn : ""}`}
          >
            <div className={styles.chips}>
              {userValue === value && (
                <span className={styles.you}>あなた</span>
              )}
              {entries
                .filter(({ answer }) => answer?.value === value)
                .map(({ candidate }) => {
                  const gap = answerGap(userValue, value);
                  return (
                    <span
                      key={candidate.id}
                      className={`${styles.chip} ${gap === null ? "" : gapClass[gap]}`}
                      title={candidate.name}
                    >
                      {short.get(candidate.name)}
                    </span>
                  );
                })}
            </div>
            <span className={styles.tick}>{value}</span>
          </div>
        ))}
      </div>
      <div className={styles.axis} aria-hidden="true">
        <span>{scaleAxisLabels.min}</span>
        <span>{scaleAxisLabels.middle}</span>
        <span>{scaleAxisLabels.max}</span>
      </div>
      {(offScale.length > 0 || unanswered.length > 0) && (
        <p className={styles.others}>
          {offScale.map(({ candidate, answer }) => (
            <span key={candidate.id}>
              {candidate.name}（{candidateAnswerStateLabel(answer)}）
            </span>
          ))}
          {unanswered.length > 0 && (
            <span>
              未回答：
              {unanswered.map(({ candidate }) => candidate.name).join("、")}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
