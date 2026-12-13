import { track } from "@vercel/analytics";
import { districts, sentQuestions, type District } from "./election2026.ts";
import { canSendVisitorAnalytics } from "./visitor-analytics.ts";
import { elections } from "./elections.ts";

/**
 * 入口の2択とショート動画の利用状況の計測（仕様 v1.1 第7章）。
 * 訪問数の集計と同じ同一ドメインの計測（Vercel Web Analytics）に、下の9種類だけを送る。
 * 個人を特定する情報・質問への答えの中身・候補者名・候補者IDは送らない。
 * 訪問集計を停止している利用者（設定・DNT・GPC）からは送らない。
 */
export type SiteEventInput =
  | { readonly name: "entry_vote_click"; readonly device: Device }
  | { readonly name: "entry_video_click"; readonly device: Device }
  | { readonly name: "candidate_video_click"; readonly district: District }
  | { readonly name: "short_open"; readonly questionId: string }
  | {
      readonly name: "short_close";
      readonly questionId: string;
      readonly seconds: number;
    }
  | {
      readonly name: "question_answered";
      readonly questionId: string;
      readonly shortOpened: boolean;
    }
  // アーカイブ版（仕様 v1.2 10-1）で足した3つ。
  | {
      readonly name: "archive_banner_click";
      readonly page: "top" | "candidate" | "other";
    }
  | { readonly name: "results_link_click"; readonly district: District }
  | { readonly name: "records_card_click"; readonly electionId: string };

export type Device = "mobile" | "pc";
export type SiteEventProperties = Record<string, string | number | boolean>;

const MAX_OPEN_SECONDS = 3600;

function knownQuestionId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    sentQuestions.some((question) => question.id === value)
  );
}

/** 送る項目を1つずつ選び直す。想定外の値・余分なフィールドは落とす。 */
export function siteEventProperties(
  event: SiteEventInput,
): SiteEventProperties | null {
  switch (event.name) {
    case "entry_vote_click":
    case "entry_video_click":
      return event.device === "mobile" || event.device === "pc"
        ? { device: event.device }
        : null;
    case "candidate_video_click":
      return districts.includes(event.district)
        ? { district: event.district }
        : null;
    case "short_open":
      return knownQuestionId(event.questionId)
        ? { questionId: event.questionId }
        : null;
    case "short_close":
      return knownQuestionId(event.questionId) &&
        Number.isFinite(event.seconds)
        ? {
            questionId: event.questionId,
            seconds: Math.min(
              MAX_OPEN_SECONDS,
              Math.max(0, Math.round(event.seconds)),
            ),
          }
        : null;
    case "question_answered":
      return knownQuestionId(event.questionId)
        ? {
            questionId: event.questionId,
            shortOpened: event.shortOpened === true,
          }
        : null;
    case "archive_banner_click":
      return event.page === "top" ||
        event.page === "candidate" ||
        event.page === "other"
        ? { page: event.page }
        : null;
    case "results_link_click":
      return districts.includes(event.district)
        ? { district: event.district }
        : null;
    case "records_card_click":
      return elections.some((election) => election.id === event.electionId)
        ? { electionId: event.electionId }
        : null;
    default:
      return null;
  }
}

/** スマホ／PCの区別（入口カードが横並びになる768px以上をPCとする）。 */
export function currentDevice(): Device {
  if (typeof window === "undefined" || !window.matchMedia) return "mobile";
  return window.matchMedia("(min-width: 768px)").matches ? "pc" : "mobile";
}

/** 送信できたら true。計測が無効・停止中なら何もしない。 */
export function trackSiteEvent(event: SiteEventInput): boolean {
  if (!canSendVisitorAnalytics()) return false;
  const properties = siteEventProperties(event);
  if (!properties) return false;
  try {
    track(event.name, properties);
    return true;
  } catch {
    return false;
  }
}
