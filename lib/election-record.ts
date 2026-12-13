import { newsItems } from "./news.ts";

/**
 * 選挙ごとの記録ページ（/{選挙ID}/archive）に、選挙ごとに書く部分（仕様 v1.2 6-3・6-4）。
 *
 * 年表に載せてよいのは、日付と出来事が資料で確かめられるものだけ。
 * - 個別の候補者とのやりとり（依頼の回数、返事の速さ、断られた経緯など）は書かない。
 * - 日付が資料で確かめられないものは載せない。
 * 下の年表は、サイトのお知らせ（News）と掲載データで日付を確かめられるものだけを入れた下書き。
 * 選管への照会・候補者への依頼の日付などは、大屋が資料で確かめてから足し、成人掲載責任者が確認する。
 */
export interface TimelineEntry {
  /** 画面に出す日付（例：「2026年12月4日（告示日）」）。 */
  readonly when: string;
  readonly text: string;
  /** これから先のこと（白抜きの丸で出す）。 */
  readonly ongoing?: boolean;
}

export const ibaraki2026Timeline: readonly TimelineEntry[] = [
  { when: "2026年9月14日", text: "オシセンのサイトを開設" },
  { when: "2026年10月10日", text: "中立性ポリシーを公開" },
  {
    when: "2026年11月25日",
    text: "インタビュー「オシセン！トーク」の収録を始めたことをお知らせ",
  },
  {
    when: "2026年12月4日（告示日）",
    text: "立候補の届出を確認し、候補者の回答と対談動画を届出順に公開",
  },
  { when: "2026年12月7日", text: "届出情報を、県選挙管理委員会の一覧と照合" },
  { when: "2026年12月12日", text: "最終更新" },
  { when: "2026年12月13日", text: "投票・開票" },
  {
    when: "2026年12月14日",
    text: "選挙時点の記録として公開を続けます（2030年12月31日まで）",
    ongoing: true,
  },
];

/** 「数字で見る」（第2段）を出すまでの1行。数字は、出所と期間を確かめてから入れる。 */
export const RECORD_NUMBERS_PENDING = "集計中（12月18日頃に掲載）";

/** メディア掲載（News の「メディア掲載」の項目）。媒体名は、お知らせの題の先頭から取る。 */
export function mediaCoverage(): readonly { id: string; label: string }[] {
  return newsItems
    .filter((item) => item.category === "メディア掲載")
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .map((item) => ({
      id: item.id,
      label: item.title.split(/（|のニュースで|で、/)[0],
    }));
}
