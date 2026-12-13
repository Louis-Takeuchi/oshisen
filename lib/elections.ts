/**
 * 選挙の一覧データ（アーカイブ版仕様 v1.2 2-5）。
 *
 * トップ・「これまでの記録」（/archive）・選挙ごとの記録（/{選挙ID}/archive）は、この一覧から作る。
 * 新しい選挙は行を1つ足し、status を変えるだけで各ページに出る。
 *
 * - status の切り替え（preparing → live → archive）は、成人の公開担当者が行う。
 *   日付で自動では切り替えない（投票日は本番を更新しないため）。
 * - 選挙IDは「地域のローマ字-西暦」。同じ地域・同じ年に2つ以上あるときだけ種類を間に入れる。
 *   小文字の英数字とハイフンだけ。一度公開した選挙IDは変えない。
 * - 次の選挙の行には、候補者・立候補予定者の情報を入れない。日程・定数は選管の発表後に書く。
 */
export type ElectionStatus = "preparing" | "live" | "archive";
export type ElectionKind = "kengi" | "shigi" | "shicho" | "chiji";
export type Region = "tsukuba" | "tsuchiura";

export interface ElectionRecord {
  readonly id: string;
  /** 選挙の名称（一覧のカード、記録ページの見出し）。 */
  readonly name: string;
  /** 短い呼び名（帯・パンくず）。 */
  readonly shortName: string;
  readonly kind: ElectionKind;
  /** 関わる地域（地域ページ、一覧の絞り込み）。 */
  readonly regions: readonly Region[];
  /** 告示日・投票日（YYYY-MM-DD）。選管の発表前は null。 */
  readonly noticeDate: string | null;
  readonly votingDate: string | null;
  /** 日付が決まる前に出す時期（例：「2027年4月」）。 */
  readonly whenLabel: string;
  readonly districts: readonly string[];
  readonly status: ElectionStatus;
  /** 公開期限（YYYY-MM-DD）。掲載規約 第23条・D2。 */
  readonly publicUntil: string | null;
}

export const elections: readonly ElectionRecord[] = [
  {
    id: "ibaraki-2026",
    name: "茨城県議会議員選挙",
    shortName: "2026 茨城県議選",
    kind: "kengi",
    regions: ["tsukuba", "tsuchiura"],
    noticeDate: "2026-12-04",
    votingDate: "2026-12-13",
    whenLabel: "2026年12月",
    districts: ["つくば市選挙区", "土浦市選挙区"],
    // 12/14 に成人の公開担当者が切り替える。このブランチは切り替え後（アーカイブ）の状態。
    status: "archive",
    publicUntil: "2030-12-31",
  },
  {
    id: "tsuchiura-2027",
    name: "土浦市議会議員選挙",
    shortName: "2027 土浦市議選",
    kind: "shigi",
    regions: ["tsuchiura"],
    noticeDate: null,
    votingDate: null,
    whenLabel: "2027年4月",
    districts: [],
    status: "preparing",
    publicUntil: null,
  },
];

/** いまのサイトが扱っている選挙（候補者・質問・動画のデータがあるもの）。 */
export const CURRENT_ELECTION_ID = "ibaraki-2026";

export const regionNames: Record<Region, string> = {
  tsukuba: "つくば市",
  tsuchiura: "土浦市",
};
export const regions: readonly Region[] = ["tsukuba", "tsuchiura"];

export function getElection(id: string): ElectionRecord | undefined {
  return elections.find((election) => election.id === id);
}

export const currentElection: ElectionRecord = getElection(CURRENT_ELECTION_ID)!;

/** 選挙ごとの記録ページ（/{選挙ID}/archive）。 */
export function electionRecordPath(id: string): string {
  return `/${id}/archive`;
}

export const RECORDS_INDEX_PATH = "/archive";

/** 終わった選挙（投票日の新しい順）。 */
export function archivedElections(): readonly ElectionRecord[] {
  return elections
    .filter((election) => election.status === "archive")
    .toSorted((a, b) => (b.votingDate ?? "").localeCompare(a.votingDate ?? ""));
}

/** これからの選挙（準備中・選挙期間中）。いまのサイトが扱っている選挙は除く。 */
export function upcomingElections(): readonly ElectionRecord[] {
  return elections.filter(
    (election) =>
      election.status !== "archive" && election.id !== CURRENT_ELECTION_ID,
  );
}

/** 2026-12-13 → 2026年12月13日 */
export function electionDateLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${year}年${month}月${day}日`;
}
