import { candidates2026, isDemoData, publishedMainVideoCount } from "./candidates2026.ts";
import { CURRENT_ELECTION_ID } from "./elections.ts";

/** 有権者が答える質問の数（共通6問＋選挙区2問）。 */
export const VOTER_QUESTION_COUNT = 8;

/**
 * 選挙の一覧に出す数（候補者の人数・政策の質問の数・対談動画の本数）。
 * 2026年県議選の数は、12月13日の時点で確定（D23）。掲載データをそのまま数える。
 */
export function electionCounts(): Readonly<
  Record<string, { candidates: number; questions: number; videos: number }>
> {
  if (isDemoData) return {};
  return {
    [CURRENT_ELECTION_ID]: {
      candidates: candidates2026.length,
      questions: VOTER_QUESTION_COUNT,
      videos: publishedMainVideoCount,
    },
  };
}
