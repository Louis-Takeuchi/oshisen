import {
  candidatesInDistrict,
  getCandidate2026,
  getCandidatePolicyAnswer,
  type Candidate2026,
} from "./candidates2026.ts";
import type { District, SentQuestion } from "./election2026.ts";

/**
 * 2人の比較画面（/compare）の、画面に依存しない処理。
 *
 * 守ること（中立性ポリシー）：
 * - 2人は、選んだ順ではなく立候補届出順に並べる。
 * - 比べるのは一問ずつ。質問をまたいだ合計・一致率・順位は作らない。
 * - 「違いが大きい順」は質問の並びだけを変える。計算は2人に対称で、どちらを先に選んでも同じ結果になる。
 *
 * 利用者と候補者の一問ごとの差（結果画面の色の濃さ）は lib/answer-comparison.ts。
 * どちらも設問別の比較で、掲載規約 第18条の「数値照合」（質問をまたいだ一致度）にはあたらない。
 */

/** 質問の並び。既定は質問番号の順。 */
export type ComparisonOrder = "question" | "difference";

export interface ComparisonSelection {
  /** 選んだ候補者から決まる選挙区。だれも選んでいなければ null。 */
  readonly district: District | null;
  readonly firstId: string;
  readonly secondId: string;
  readonly order: ComparisonOrder;
}

export const emptyComparisonSelection: ComparisonSelection = {
  district: null,
  firstId: "",
  secondId: "",
  order: "question",
};

/** URL の order= に入れる値。既定（質問番号の順）は URL に入れない。 */
const DIFFERENCE_ORDER_PARAM = "diff";

/**
 * URL の ?a=・?b=・?order= を解釈する。
 * 掲載していない候補者・同じ人の重複・選挙区が違う2人目は無視する。
 */
export function parseComparisonParams(params: {
  readonly a?: unknown;
  readonly b?: unknown;
  readonly order?: unknown;
}): ComparisonSelection {
  const first = typeof params.a === "string" ? getCandidate2026(params.a) : undefined;
  const second = typeof params.b === "string" ? getCandidate2026(params.b) : undefined;
  const order: ComparisonOrder =
    params.order === DIFFERENCE_ORDER_PARAM ? "difference" : "question";
  if (!first && !second) return { ...emptyComparisonSelection, order };
  if (!first) {
    return { district: second!.district, firstId: second!.id, secondId: "", order };
  }
  const validSecond =
    second && second.id !== first.id && second.district === first.district
      ? second.id
      : "";
  return {
    district: first.district,
    firstId: first.id,
    secondId: validSecond,
    order,
  };
}

/** 選んだ内容を表す URL（共有用）。何も選んでいなければ /compare。 */
export function comparisonPath(selection: {
  readonly firstId?: string;
  readonly secondId?: string;
  readonly order?: ComparisonOrder;
}): string {
  const params = new URLSearchParams();
  if (selection.firstId) params.set("a", selection.firstId);
  if (selection.secondId) params.set("b", selection.secondId);
  if (selection.order === "difference")
    params.set("order", DIFFERENCE_ORDER_PARAM);
  const query = params.toString();
  return query ? `/compare?${query}` : "/compare";
}

/** 選んだ2人（または1人）を、選んだ順ではなく届出順で返す。 */
export function comparedCandidates(
  district: District,
  ids: readonly string[],
): Candidate2026[] {
  return candidatesInDistrict(district).filter((candidate) =>
    ids.includes(candidate.id),
  );
}

/**
 * その一問で、2人の回答が7段階のうち何段階ちがうか（0〜6）。
 * どちらかが7段階で答えていなければ null（比べられない）。
 */
export function answerDifference(
  first: number | null | undefined,
  second: number | null | undefined,
): number | null {
  if (typeof first !== "number" || typeof second !== "number") return null;
  return Math.abs(first - second);
}

/** 2人の候補者の、その一問での段階差。 */
export function questionDifference(
  questionId: string,
  firstId: string,
  secondId: string,
): number | null {
  return answerDifference(
    getCandidatePolicyAnswer(firstId, questionId)?.value,
    getCandidatePolicyAnswer(secondId, questionId)?.value,
  );
}

export interface ArrangedQuestions {
  /** 画面に上から並べる質問。 */
  readonly comparable: readonly SentQuestion[];
  /** 「違いが大きい順」のときだけ：どちらかが7段階で答えていない質問（質問番号の順）。 */
  readonly notComparable: readonly SentQuestion[];
}

/**
 * 比較画面の質問の並び。
 * - "question"：質問番号の順のまま、すべて並べる。
 * - "difference"：段階差が大きい質問から。差が同じなら質問番号の順。比べられない質問は後ろにまとめる。
 */
export function arrangeQuestions(
  questions: readonly SentQuestion[],
  differenceOf: (question: SentQuestion) => number | null,
  order: ComparisonOrder,
): ArrangedQuestions {
  if (order === "question") return { comparable: questions, notComparable: [] };
  const withDifference = questions.map((question, index) => ({
    question,
    index,
    difference: differenceOf(question),
  }));
  const comparable = withDifference
    .filter(
      (entry): entry is typeof entry & { difference: number } =>
        entry.difference !== null,
    )
    .sort((a, b) => b.difference - a.difference || a.index - b.index)
    .map((entry) => entry.question);
  const notComparable = withDifference
    .filter((entry) => entry.difference === null)
    .map((entry) => entry.question);
  return { comparable, notComparable };
}

/** 段階差の表示文言（結果画面の凡例と同じ言い方）。 */
export function differenceLabel(difference: number): string {
  return difference === 0 ? "2人は同じ回答" : `${difference}段階ちがう`;
}
