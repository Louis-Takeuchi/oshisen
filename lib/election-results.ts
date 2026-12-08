import type { District } from "./election2026.ts";

/**
 * 選挙区ごとの開票結果（/ibaraki-2026/<選挙区>/results）。
 *
 * 入れ方（12月13日の夜）：
 * 1. 選挙管理委員会の発表（県の投開票速報、または市の開票速報）を開く。
 * 2. 下の districtResults の該当する選挙区に、発表のとおりに書き写す。
 *    - status   … 開票の途中なら "counting"、確定の発表が出たら "final"
 *    - checkedAt… 発表を確認した日時（日本時間。例："2026-12-13T22:40"）
 *    - sourceName / sourceUrl … 書き写した元の発表
 *    - votes    … 候補者IDごとの得票数。全員分を入れる（按分票の小数もそのまま）
 *    - elected  … 当選した人の候補者ID。確定の発表が出てから入れる
 * 3. `node --test tests/election-facts.test.ts` で、人数・当選者数・漏れを確かめる。
 *
 * 守ること（中立性ポリシー）：
 * - 表は立候補届出順のまま。得票順には並べ替えない。
 * - 発表にない数字（予測・出口調査・推計）は入れない。
 * - 当選・落選のほかの言葉（圧勝・惜敗など）を足さない。全員を同じ形で載せる。
 */
export type ResultsStatus = "before" | "counting" | "final";

export interface DistrictResults {
  readonly status: ResultsStatus;
  /** 発表を確認した日時（日本時間・分まで）。開票前は null。 */
  readonly checkedAt: string | null;
  readonly sourceName: string | null;
  readonly sourceUrl: string | null;
  /** 候補者IDごとの得票数。 */
  readonly votes: Readonly<Record<string, number>>;
  /** 当選した人の候補者ID。 */
  readonly elected: readonly string[];
  /** 投票率（発表の表記のまま。例："41.23％"）。未発表なら null。 */
  readonly turnout: string | null;
}

const beforeCounting: DistrictResults = {
  status: "before",
  checkedAt: null,
  sourceName: null,
  sourceUrl: null,
  votes: {},
  elected: [],
  turnout: null,
};

export const districtResults: Record<District, DistrictResults> = {
  tsukuba: beforeCounting,
  tsuchiura: beforeCounting,
};

export const resultsStatusLabels: Record<ResultsStatus, string> = {
  before: "開票前",
  counting: "開票中（途中経過）",
  final: "確定",
};

/** 2026-12-13T22:40 → 2026年12月13日 22時40分 */
export function resultsCheckedAtLabel(checkedAt: string): string {
  const match = checkedAt.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return checkedAt;
  const [, year, month, day, hour, minute] = match;
  return `${year}年${Number(month)}月${Number(day)}日 ${Number(hour)}時${minute}分`;
}

/** 得票数の表示（3桁区切り。按分票の小数は3桁まで）。 */
export function votesLabel(votes: number): string {
  return `${votes.toLocaleString("ja-JP", { maximumFractionDigits: 3 })}票`;
}

/**
 * 入力した結果の点検。問題があれば、その内容を文で返す（なければ空の配列）。
 * 画面は、問題が1つでもある選挙区の結果を出さない（書きかけを公開しないため）。
 */
export function resultsProblems(
  results: DistrictResults,
  candidateIds: readonly string[],
  seats: number,
): string[] {
  if (results.status === "before") {
    const empty =
      results.checkedAt === null &&
      results.sourceUrl === null &&
      results.turnout === null &&
      Object.keys(results.votes).length === 0 &&
      results.elected.length === 0;
    return empty ? [] : ["開票前なのに、結果の項目が入っています"];
  }
  const problems: string[] = [];
  if (!results.checkedAt || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(results.checkedAt))
    problems.push("checkedAt（確認した日時）がありません");
  if (!results.sourceName) problems.push("sourceName（出典の名前）がありません");
  if (!results.sourceUrl || !/^https:\/\//.test(results.sourceUrl))
    problems.push("sourceUrl（出典のURL）がありません");
  const voteIds = Object.keys(results.votes);
  for (const id of candidateIds) {
    const votes = results.votes[id];
    if (votes === undefined) problems.push(`${id} の得票数がありません`);
    else if (!Number.isFinite(votes) || votes < 0)
      problems.push(`${id} の得票数が数字ではありません`);
  }
  for (const id of voteIds)
    if (!candidateIds.includes(id))
      problems.push(`${id} は、この選挙区の候補者ではありません`);
  for (const id of results.elected)
    if (!candidateIds.includes(id))
      problems.push(`当選者 ${id} は、この選挙区の候補者ではありません`);
  if (new Set(results.elected).size !== results.elected.length)
    problems.push("当選者に重複があります");
  if (results.status === "final" && results.elected.length !== seats)
    problems.push(
      `確定なのに、当選者が${results.elected.length}人です（定数は${seats}）`,
    );
  if (results.status === "counting" && results.elected.length > seats)
    problems.push(`当選者が定数（${seats}）を超えています`);
  return problems;
}
