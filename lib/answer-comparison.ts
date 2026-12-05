import type { ScaleValue } from "./election2026.ts";

/**
 * 1つの質問の中で、利用者の回答と候補者の回答が7段階で何段階離れているか。
 * 一覧表と目盛りの色の濃さにだけ使う。
 * 質問をまたいだ合計・平均・順位は作らない（掲載規約 第18条の「数値照合」にあたるため）。
 */
export type AnswerGap = 0 | 1 | 2 | 3;

export const answerGapLabels: Record<AnswerGap, string> = {
  0: "あなたと同じ",
  1: "1段階ちがう",
  2: "2段階ちがう",
  3: "3段階以上ちがう",
};

/** どちらかが7段階で答えていなければ null（比べない）。3段階以上はまとめて 3。 */
export function answerGap(
  user: ScaleValue | null | undefined,
  candidate: ScaleValue | null | undefined,
): AnswerGap | null {
  if (user == null || candidate == null) return null;
  return Math.min(Math.abs(user - candidate), 3) as AnswerGap;
}
