import type { MetadataRoute } from "next";
import { questionPath, sentQuestions } from "@/lib/election2026";
import { candidates2026, isDemoData } from "@/lib/candidates2026";
import { districts, electionHubPaths } from "@/lib/election2026";
import { electionResultsPaths } from "@/lib/election-facts";
import { districtResults } from "@/lib/election-results";
import {
  candidateDataPagePaths,
  isSearchIndexingEnabled,
  publicPagePaths,
  publicSiteOrigin,
} from "@/lib/seo";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  if (!isSearchIndexingEnabled()) return [];
  // 架空データのデモ表示中は、候補者ページをサイトマップに載せない。
  const indexableCandidates = isDemoData ? [] : candidates2026;
  const paths = [
    ...publicPagePaths,
    ...sentQuestions.map((question) => questionPath(question)),
    ...(indexableCandidates.length
      ? ["/candidates", ...candidateDataPagePaths]
      : []),
    ...indexableCandidates.map((candidate) => `/candidates/${candidate.id}`),
  ];
  const updatedAt = isDemoData ? new Map<string, Date>() : resultsUpdatedAt();
  return paths.map((path) => {
    const lastModified = updatedAt.get(path);
    return {
      url: new URL(path, publicSiteOrigin()).href,
      ...(lastModified ? { lastModified } : {}),
    };
  });
}

/**
 * 開票結果を載せているページの更新日時（選挙管理委員会の発表を確認した日時）。
 * 結果ページ・選挙区ページは、その選挙区の確認日時。トップと県議選の入口は、いちばん新しい確認日時。
 * ほかのページには更新日時を付けない（確かな日時がないものは書かない）。
 */
function resultsUpdatedAt(): Map<string, Date> {
  const updatedAt = new Map<string, Date>();
  let latest: Date | null = null;
  for (const district of districts) {
    const { status, checkedAt } = districtResults[district];
    if (status === "before" || !checkedAt) continue;
    const date = new Date(`${checkedAt}:00+09:00`);
    if (Number.isNaN(date.getTime())) continue;
    updatedAt.set(electionResultsPaths[district], date);
    updatedAt.set(electionHubPaths[district], date);
    if (!latest || date > latest) latest = date;
  }
  if (latest) {
    updatedAt.set("/", latest);
    updatedAt.set("/ibaraki-2026", latest);
  }
  return updatedAt;
}
