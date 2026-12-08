import type { SentQuestion } from "./election2026.ts";

/**
 * 日本語のレベル切り替え（原文／やさしい）。
 * 候補者が答えたのは「原文」なので、最初は原文で表示し、「やさしい」からもすぐ原文に戻れるようにする。
 * 候補者の回答文と7段階の選択肢の文言は、レベルによって切り替えない。
 */
export type QuestionLevel = "original" | "easy";

export const questionLevels: readonly QuestionLevel[] = ["original", "easy"];

export const questionLevelLabels: Record<QuestionLevel, string> = {
  original: "原文",
  easy: "やさしい",
};

/** 最初は「原文」。利用者の回答を、候補者が答えたのと同じ文で照らし合わせるため。 */
export const DEFAULT_QUESTION_LEVEL: QuestionLevel = "original";

/** 選んだレベルの保存先（localStorage。使えないときは画面内だけ）。 */
export const QUESTION_LEVEL_STORAGE_KEY = "oshisen:question-level:v1";

export function isQuestionLevel(value: unknown): value is QuestionLevel {
  return value === "original" || value === "easy";
}

/**
 * URL の ?level=easy／original を解釈する（不正値は無視）。
 * 以前の「ふつう」（normal）は、保存値やURLに残っていても既定の原文になる。
 */
export function parseQuestionLevel(value: unknown): QuestionLevel | null {
  if (typeof value !== "string") return null;
  return isQuestionLevel(value) ? value : null;
}

export function questionTextForLevel(
  question: Pick<SentQuestion, "text" | "textEasy">,
  level: QuestionLevel,
): string {
  return level === "easy" ? question.textEasy : question.text;
}

/** 解説には原文がないので、「原文」のときは解説の通常の文（normal）を表示する。 */
export function explainerLevel(level: QuestionLevel): "easy" | "normal" {
  return level === "easy" ? "easy" : "normal";
}
