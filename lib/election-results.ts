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
 * - 結果の欄に付けるのは「当選」の印だけ。「落選」とは書かない（当選者以外は空欄）。
 *   圧勝・惜敗などの言葉も足さない。
 * - アーカイブ（12/14以降）では、確定値だけを載せる。途中経過（counting）は画面に出さず、
 *   「確定結果を確認中」と表示する（仕様 v1.2 7-2）。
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
  /** 途中経過の時点と開票率（発表の表記のまま。例："20時30分現在・開票率29.19％"）。 */
  readonly progress?: string;
  /**
   * 開票率100％の開票速報（開票は終わっているが、発表の表記は「確定」ではない）。
   * status は "counting" のまま、当選の印を付ける。画面では「確定」とは書かず「開票速報」と書く。
   */
  readonly countComplete?: boolean;
  /** 得票数のほかに書き写した発表（投票率の出どころなど）。 */
  readonly otherSources?: readonly { readonly label: string; readonly href: string }[];
  /** 当選の表示の根拠（発表に当選の印がないときに書く）。 */
  readonly electedBasis?: string;
  /** 選挙全体の数字（発表にある項目だけ。表記は発表のまま）。 */
  readonly totals?: readonly { readonly label: string; readonly value: string }[];
}

/** 開票前の状態（結果を入れる前の選挙区に使う）。 */
export const beforeCounting: DistrictResults = {
  status: "before",
  checkedAt: null,
  sourceName: null,
  sourceUrl: null,
  votes: {},
  elected: [],
  turnout: null,
};

export const districtResults: Record<District, DistrictResults> = {
  // つくば市の発表は、21時35分現在で開票率100％。市の表記は「開票速報」のまま（「確定」とは
  // 書いていない）なので、status は "counting"・countComplete で「開票速報（開票率100％）」として出す。
  // 当選の印は、運営の判断（2026-12-13）で、得票数の多い順に定数の5人まで付けている。
  // 確定の表記が出たら status を "final" にして、countComplete と progress を外す。
  tsukuba: {
    status: "counting",
    checkedAt: "2026-12-13T21:54",
    sourceName:
      "つくば市「開票状況（令和8年茨城県議会議員一般選挙（つくば市選挙区））12月13日執行」",
    sourceUrl:
      "https://www.city.tsukuba.lg.jp/soshikikarasagasu/senkyokanriiinkaijimukyoku/gyomuannai/1/1/kengikai2026/30225.html",
    votes: {
      "tsukuba-01": 12832,
      "tsukuba-02": 11590,
      "tsukuba-03": 10053,
      "tsukuba-04": 1895,
      "tsukuba-05": 6936,
      "tsukuba-06": 6548,
      "tsukuba-07": 8973,
      "tsukuba-08": 9971,
      "tsukuba-09": 4389,
      "tsukuba-10": 1414,
    },
    elected: ["tsukuba-01", "tsukuba-02", "tsukuba-03", "tsukuba-07", "tsukuba-08"],
    turnout: "37.31％",
    progress: "21時35分現在・開票率100％",
    countComplete: true,
    electedBasis:
      "つくば市の発表は開票速報（開票率100％）で、「確定」の表記ではありません。発表は得票数までで、当落の印はありません。当選は、この得票数の多い順に定数の5人までを表示しています。",
  },
  tsuchiura: {
    status: "final",
    checkedAt: "2026-12-13T20:55",
    sourceName: "土浦市「茨城県議会議員一般選挙 土浦市開票状況（確定）」",
    sourceUrl:
      "https://www.city.tsuchiura.lg.jp/shisei/senkyo/senkyonokiroku/r8-12-13-ibarakikengikaigiin-ipansenkyo-kekka/page023771.html",
    votes: {
      "tsuchiura-01": 1539,
      "tsuchiura-02": 6150,
      "tsuchiura-03": 9546,
      "tsuchiura-04": 9234,
      "tsuchiura-05": 6806,
      "tsuchiura-06": 8763,
    },
    elected: ["tsuchiura-03", "tsuchiura-04", "tsuchiura-06"],
    turnout: "36.73％",
    otherSources: [
      {
        label: "土浦市「茨城県議会議員一般選挙 土浦市投票状況（確定）」",
        href: "https://www.city.tsuchiura.lg.jp/shisei/senkyo/senkyonokiroku/r8-12-13-ibarakikengikaigiin-ipansenkyo-kekka/page023770.html",
      },
    ],
    electedBasis:
      "土浦市の発表は得票数までで、当選の印はありません。確定した得票数の多い順に、定数の3人までを当選として表示しています。",
    totals: [
      { label: "当日有権者数", value: "116,136人" },
      { label: "投票者数", value: "42,655人" },
      { label: "投票率", value: "36.73％" },
      { label: "無効投票数", value: "617票" },
    ],
  },
};

/** アーカイブで、確定の入力がまだない選挙区に出す状況。 */
export const RESULTS_PENDING_LABEL = "確定結果を確認中";

export const resultsStatusLabels: Record<ResultsStatus, string> = {
  before: "開票前",
  counting: "開票中（途中経過）",
  final: "確定",
};

/** 開票率100％の開票速報の表示名（「確定」とは書かない）。 */
export const COUNT_COMPLETE_LABEL = "開票速報（開票率100％）";

/** 開票率100％の開票速報か（開票は終わっているが、確定の発表はまだ）。 */
export function isCountComplete(results: DistrictResults | null): boolean {
  return results?.status === "counting" && results.countComplete === true;
}

/** 画面に出す状況の名前。 */
export function resultsStatusLabel(results: DistrictResults | null): string {
  if (!results) return resultsStatusLabels.before;
  return isCountComplete(results)
    ? COUNT_COMPLETE_LABEL
    : resultsStatusLabels[results.status];
}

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
  if (results.countComplete && results.status !== "counting")
    problems.push("countComplete は、開票速報（status が counting）のときだけ使います");
  if (results.countComplete && results.elected.length !== seats)
    problems.push(
      `開票率100％の開票速報なのに、当選者が${results.elected.length}人です（定数は${seats}）`,
    );
  if (results.status === "counting" && !results.countComplete && results.elected.length > 0)
    problems.push("開票の途中では、当選者を入れません");
  return problems;
}
