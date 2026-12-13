import { currentElection, electionRecordPath } from "./elections.ts";

/**
 * サイトの運用フェーズ。切り替えは lib/elections.ts の、いまの選挙の status だけ。
 * - "pre"     : 告示（12/4）前。実在の候補者の名前・写真・回答・動画は出さない。
 * - "live"    : 告示後〜投票終了。毎日18時の反映で候補者データを更新する。
 * - "archive" : 12/14以降。全ページ上部にアーカイブ帯を出す。
 *               ページは2030年12月31日まで公開を続ける（規約の公開期間）。
 */
export type SitePhase = "pre" | "live" | "archive";

export const sitePhase: SitePhase =
  currentElection.status === "archive"
    ? "archive"
    : currentElection.status === "live"
      ? "live"
      : "pre";

export const isArchive: boolean = sitePhase === "archive";

/**
 * アーカイブに切り替えたあとも、しばらくのあいだ、トップに開票結果のボード（得票数と当選の印）を残すか。
 * 仕様 v1.2 4-2 は「当落の印は開票結果ページと記録ページだけ」だが、運営の判断（2026-12-13）で、
 * 結果が出てからしばらくはトップにも出す。出すのはトップだけ（選挙区ページ・県議選の入口には出さない）。
 * 外すときは false にする。トップは「投票が終わりました」のカード3枚（仕様どおり）に戻る。
 */
export const SHOW_RESULTS_BOARD_ON_HOME = true;

/** アーカイブ帯（仕様 v1.2 第3章）。 */
export const ARCHIVE_BANNER_BADGE = "12/13 投票終了";
export const ARCHIVE_BANNER_TEXT = "この選挙の時点の記録です。";
/**
 * 12月12日の最終更新のまま残しているのは、候補者の回答と動画。開票結果は12月13日以降の発表なので、
 * 「内容は」とは書かない（トップには開票結果のボードも出るため）。
 */
export const ARCHIVE_BANNER_FROZEN_TEXT =
  "候補者の回答と動画は、12月12日の最終更新のまま残しています。";
export const ARCHIVE_BANNER_LINK_LABEL = "オシセンの記録";
export const ARCHIVE_RECORD_PATH = electionRecordPath(currentElection.id);

/**
 * アーカイブ帯を出す対象。全ページに出す。出さないのは、選挙をまたぐ
 * 「これまでの記録」（/archive）と地域ページ（/tsukuba、/tsuchiura）、管理画面だけ。
 */
export function showsArchiveBanner(pathname: string): boolean {
  if (sitePhase !== "archive") return false;
  if (pathname === "/archive") return false;
  if (pathname === "/tsukuba" || pathname === "/tsuchiura") return false;
  if (pathname.startsWith("/admin")) return false;
  return true;
}

/** 帯に「候補者の回答と動画は12月12日の最終更新のまま」を足すページ（開票結果だけのページには足さない）。 */
export function archiveBannerIsFrozen(pathname: string): boolean {
  return !/\/results$/.test(pathname) || pathname === "/results";
}

/** 計測に送るページの種類（archive_banner_click）。 */
export function archiveBannerPageKind(
  pathname: string,
): "top" | "candidate" | "other" {
  if (pathname === "/") return "top";
  if (pathname.startsWith("/candidates/")) return "candidate";
  return "other";
}
