"use client";
import Link from "next/link";
import {
  districtLabels,
  districtNames,
  districts,
  electionHubPaths,
  questionPath,
  questionTagLabel,
  questionsForDistrict,
  type District,
} from "@/lib/election2026.ts";
import { candidatesInDistrict } from "@/lib/candidates2026.ts";
import { allAnswersPath } from "@/lib/all-answers.ts";
import {
  VOTEMATCH_PATH,
  districtAnswersPaths,
  votingGuidePaths,
} from "@/lib/election-facts.ts";
import {
  useQuestionSession,
  useSavedDistrictDefault,
} from "./question-session";
import { QuestionLevelSwitch, useQuestionLevel } from "./question-level";
import { QuestionText } from "./question-text";
import {
  PRE_ANNOUNCEMENT_ROW_NOTICE,
  QuestionCandidateAnswers,
} from "./question-candidate-answers";
import { ScaleStrip } from "./scale-strip";
import styles from "./all-answers.module.css";

/**
 * 候補者全員の回答を、1問ずつ同じ7段階の目盛りに名前で並べる（/answers）。
 * 自分が答えていなくても見られる。答えていれば、その位置を同じ目盛りに重ねる。
 * 並びは質問番号の順・候補者は届出順で固定。合計・一致度・順位・並べ替えは作らない。
 */
export function AllAnswers({
  urlDistrict,
  districtPage = false,
  breadcrumbs,
}: {
  urlDistrict: District | null;
  /**
   * 選挙区ごとの固定URL（/ibaraki-2026/<選挙区>/answers）として出すとき true。
   * 見出しに選挙区名を入れ、選挙区の切り替えも固定URLどうしで行う。
   */
  districtPage?: boolean;
  breadcrumbs?: React.ReactNode;
}) {
  const { state, ready } = useQuestionSession();
  const savedDistrict = useSavedDistrictDefault();
  const { level, setLevel } = useQuestionLevel();
  const district = urlDistrict ?? savedDistrict;
  const questions = questionsForDistrict(district);
  const hasCandidates = candidatesInDistrict(district).length > 0;
  const userValue = (questionId: string) => {
    const answer = ready ? state.answers[questionId]?.answer : undefined;
    return answer?.status === "answered" ? answer.value : null;
  };
  const hasUserAnswers = questions.some(
    (question) => userValue(question.id) !== null,
  );
  return (
    <main id="main" className={`container page-main ${styles.page}`}>
      {breadcrumbs}
      <p className="eyebrow">POLICY / 候補者の回答</p>
      {districtPage ? (
        <h1>
          {districtLabels[district]} 候補者の政策回答 比較表
          <span className={styles.subtitle}>
            2026年 茨城県議会議員選挙・全員の回答を見くらべる
          </span>
        </h1>
      ) : (
        <h1>
          全員の回答を見くらべる
          <span className={styles.subtitle}>候補者の政策回答 比較表</span>
        </h1>
      )}
      <p className="lead">
        同じ質問に、候補者それぞれが7段階のどこで答えたかを、1本の目盛りに名前で並べています。
        {districtPage &&
          `${districtLabels[district]}の候補者${candidatesInDistrict(district).length}人を、立候補届出順で全員載せています。`}
      </p>
      <nav className={styles.districtSwitch} aria-label="選挙区の切り替え">
        {districts.map((value) => (
          <Link
            key={value}
            href={
              districtPage ? districtAnswersPaths[value] : allAnswersPath(value)
            }
            scroll={false}
            aria-current={district === value ? "true" : undefined}
          >
            {districtLabels[value]}
          </Link>
        ))}
      </nav>
      <section className={styles.guide} aria-labelledby="all-answers-guide">
        <h2 id="all-answers-guide">見かた</h2>
        <ul>
          <li>
            左ほど反対、右ほど賛成です（1 強く反対〜7
            強く賛成）。同じ数字の中の並びは、立候補届出順です。
          </li>
          <li>
            7段階で答えていない人・未回答の人は、目盛りの下に全員の名前を出しています。
          </li>
          <li>点数・一致度・順位は出しません。1問ずつ見比べる画面です。</li>
        </ul>
        {hasUserAnswers && (
          <p className={styles.yourNote}>
            <span className={styles.youSample} aria-hidden="true">
              あなた
            </span>
            は、このブラウザに残っているあなたの回答の位置です。その質問であなたの回答に近い候補者ほど、名前の青が濃くなります。色は回答の近さだけを示し、良し悪しやおすすめの順ではありません。
          </p>
        )}
      </section>
      {!hasCandidates && (
        <div className="notice">
          <p>{PRE_ANNOUNCEMENT_ROW_NOTICE}</p>
        </div>
      )}
      <QuestionLevelSwitch level={level} onChange={setLevel} />
      <section aria-label={`${districtLabels[district]}の質問ごとの回答`}>
        {questions.map((question, index) => (
          <article
            key={question.id}
            id={`q-${question.id}`}
            className={styles.question}
          >
            <div className={styles.head}>
              <p className={styles.tagLine}>
                <span className={styles.tag}>{questionTagLabel(question)}</span>
                <span className={styles.number}>質問{index + 1}</span>
              </p>
              <QuestionText question={question} level={level} as="h2" />
            </div>
            <div className={styles.scale}>
              <ScaleStrip
                question={question}
                district={district}
                userValue={userValue(question.id)}
              />
              {hasCandidates && (
                <details className={styles.fullAnswers}>
                  <summary>候補者ごとの回答と理由を読む（届出順）</summary>
                  <QuestionCandidateAnswers
                    question={question}
                    headingLevel="h3"
                    preferredDistrict={district}
                  />
                </details>
              )}
            </div>
            <Link
              href={questionPath(question)}
              className={`inline-link ${styles.pageLink}`}
            >
              この質問のページで見る →
            </Link>
          </article>
        ))}
      </section>
      <div className={styles.actions}>
        {hasUserAnswers ? (
          <Link href="/results" className="button primary">
            自分の回答を見返す →
          </Link>
        ) : (
          <Link href="/diagnosis" className="button primary">
            自分も答えて、位置を重ねる →
          </Link>
        )}
        <Link href="/compare" className="button secondary">
          2人を選んでくわしく比べる →
        </Link>
      </div>
      {districtPage && (
        <nav className={styles.related} aria-label="次に読む">
          <Link href={electionHubPaths[district]}>
            {districtLabels[district]}の候補者一覧（届出順） →
          </Link>
          <Link href={VOTEMATCH_PATH}>茨城県議選2026 ボートマッチ →</Link>
          <Link href={votingGuidePaths[district]}>
            {districtNames[district]}の投票ガイド →
          </Link>
          <Link href="/method">回答・比較の仕組み →</Link>
        </nav>
      )}
    </main>
  );
}
