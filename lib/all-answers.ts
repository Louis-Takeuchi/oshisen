import { districts, type District } from "./election2026.ts";

/**
 * 候補者全員の回答を見くらべる画面（/answers）の、画面に依存しない処理。
 *
 * 守ること（中立性ポリシー）：
 * - 1問ごとに、選挙区の候補者全員を同じ7段階の目盛りに載せる。同じ位置の中は立候補届出順。
 * - 7段階で答えていない人・未回答の人も、目盛りの下に全員の名前を出す。
 * - 質問をまたいだ合計・一致率・順位・並べ替えは作らない（掲載規約 第18条の「数値照合」にあたるため）。
 *
 * 目盛りそのものは結果画面と同じ部品（components/questions/scale-strip.tsx）。
 */
export const ALL_ANSWERS_PATH = "/answers";

/** URL の ?district= を解釈する。2つの選挙区以外の値・重複した値は無視する。 */
export function parseAllAnswersDistrict(value: unknown): District | null {
  return districts.find((district) => district === value) ?? null;
}

/**
 * 選挙区を指定した URL（共有・切り替え用）。
 * 指定がなければ /answers（質問で選んだ選挙区、未選択ならつくば市を表示する）。
 */
export function allAnswersPath(district?: District | null): string {
  return district
    ? `${ALL_ANSWERS_PATH}?district=${district}`
    : ALL_ANSWERS_PATH;
}
