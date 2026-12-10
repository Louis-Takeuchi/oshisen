"use client";
import Link from "next/link";
import {
  districtLabels,
  districts,
  scaleLabels,
  type District,
  type SentQuestion,
  type UserAnswerRecord,
} from "@/lib/election2026.ts";
import {
  candidateAnswerStateLabel,
  candidatesInDistrict,
  getCandidatePolicyAnswer,
} from "@/lib/candidates2026.ts";
import { answerGap, answerGapLabels } from "@/lib/answer-comparison.ts";
import { CandidatePhoto } from "@/components/candidates/candidate-photo";
import styles from "./results-overview.module.css";

const gapClass = [styles.gap0, styles.gap1, styles.gap2, styles.gap3] as const;

/**
 * 結果画面の冒頭に置く一覧表。行は候補者（届出順）、列は質問。
 * マスの色は、その質問で利用者の回答に近いほど濃い。
 * 行の合計・順位・並べ替えは作らない。未回答の候補者の行も消さない。
 */
export function ResultsOverview({
  district,
  onDistrictChange,
  questions,
  answers,
}: {
  district: District;
  /** 選挙区を決めていない利用者にだけ、切り替えを出す。 */
  onDistrictChange?: (district: District) => void;
  questions: readonly SentQuestion[];
  answers: Readonly<Record<string, UserAnswerRecord>>;
}) {
  const candidates = candidatesInDistrict(district);
  const userValue = (question: SentQuestion) => {
    const answer = answers[question.id]?.answer;
    return answer?.status === "answered" ? answer.value : null;
  };
  return (
    <section
      className={styles.overview}
      aria-labelledby="results-overview-title"
    >
      <div className={styles.head}>
        <h2 id="results-overview-title">ひと目で見る</h2>
        {onDistrictChange && (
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
                onClick={() => onDistrictChange(value)}
              >
                {districtLabels[value]}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className={styles.lead}>
        行は候補者（立候補届出順）、列は質問です。数字は7段階の回答（1
        強く反対〜7 強く賛成）。その質問で
        <strong>あなたの回答に近いほど、青が濃く</strong>
        なります。
      </p>
      <div className={styles.scroll} role="region" aria-label="回答の一覧表">
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.nameCol}>
                {districtLabels[district]}
              </th>
              {questions.map((question, index) => (
                <th key={question.id} scope="col">
                  <a href={`#q-${question.id}`} title={question.themeLabel}>
                    <span className={styles.number}>{index + 1}</span>
                    <span className={styles.theme}>{question.themeLabel}</span>
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className={styles.you}>
              <th scope="row" className={styles.nameCol}>
                あなた
              </th>
              {questions.map((question) => {
                const value = userValue(question);
                return (
                  <td key={question.id}>
                    {value === null ? (
                      <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">7段階では答えていない</span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">{value}</span>
                        <span className="sr-only">
                          {scaleLabels[value]}（{value}）
                        </span>
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
            {candidates.map((candidate) => {
              const row = questions.map((question) =>
                getCandidatePolicyAnswer(candidate.id, question.id),
              );
              const name = (
                <th scope="row" className={styles.nameCol}>
                  <span className={styles.nameInner}>
                    <span className={styles.filingOrder}>
                      {candidate.filingOrder}
                    </span>
                    <CandidatePhoto candidate={candidate} size={28} round />
                    <Link href={`/candidates/${candidate.id}`}>
                      {candidate.name}
                    </Link>
                  </span>
                </th>
              );
              if (row.every((answer) => !answer))
                return (
                  <tr key={candidate.id}>
                    {name}
                    <td colSpan={questions.length} className={styles.noAnswers}>
                      政策の質問には未回答
                    </td>
                  </tr>
                );
              return (
                <tr key={candidate.id}>
                  {name}
                  {questions.map((question, index) => {
                    const answer = row[index];
                    if (!answer || answer.value === null)
                      return (
                        <td key={question.id} className={styles.noValue}>
                          <span aria-hidden="true">{answer ? "—" : ""}</span>
                          <span className="sr-only">
                            {candidateAnswerStateLabel(answer)}
                          </span>
                        </td>
                      );
                    const gap = answerGap(userValue(question), answer.value);
                    return (
                      <td
                        key={question.id}
                        className={gap === null ? undefined : gapClass[gap]}
                      >
                        <span aria-hidden="true">{answer.value}</span>
                        <span className="sr-only">
                          {scaleLabels[answer.value]}（{answer.value}）
                          {gap === null ? "" : `、${answerGapLabels[gap]}`}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className={styles.legend} aria-label="色の意味">
        <li>
          <span
            className={`${styles.swatch} ${styles.gap0}`}
            aria-hidden="true"
          />
          あなたと同じ
        </li>
        <li>
          <span
            className={`${styles.swatch} ${styles.gap1}`}
            aria-hidden="true"
          />
          1段階ちがう
        </li>
        <li>
          <span
            className={`${styles.swatch} ${styles.gap2}`}
            aria-hidden="true"
          />
          2段階ちがう
        </li>
        <li>
          <span
            className={`${styles.swatch} ${styles.gap3}`}
            aria-hidden="true"
          />
          3段階以上ちがう
        </li>
        <li>
          <span className={styles.dash} aria-hidden="true">
            —
          </span>
          7段階では答えていない
        </li>
      </ul>
      <ol className={styles.questionIndex} aria-label="質問の番号">
        {questions.map((question) => (
          <li key={question.id}>
            <a href={`#q-${question.id}`}>{question.themeLabel}</a>
          </li>
        ))}
      </ol>
      <p className={styles.note}>
        色は回答の近さだけを示します。良し悪しや、おすすめの順ではありません。合計や順位は出していません。政策の質問に答えていない候補者も、届出順のまま載せています。
      </p>
    </section>
  );
}
