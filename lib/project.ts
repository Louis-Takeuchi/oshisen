import { isArchive } from "./site-phase.ts";

/** Project scope, not an announcement of the election schedule or candidates. */
export const project = {
  electionYear: 2026,
  electionName: "茨城県議会議員選挙",
  districts: ["つくば市選挙区", "土浦市選挙区"],
  phase: "Phase 0",
  status: isArchive
    ? "アーカイブ（2026年12月の選挙時点）"
    : "候補者の回答と対談動画を公開中",
  /** フッター・/about に出す公開状況。 */
  phaseStatus: isArchive
    ? "Phase 0 アーカイブ（2026年12月の選挙時点）"
    : "Phase 0 公開中",
} as const;

export const projectDistrictLabel = project.districts.join("・");

export const projectLabel = `${project.electionYear} ${project.electionName} / ${projectDistrictLabel}`;
