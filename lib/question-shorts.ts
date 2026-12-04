import { generatedQuestions } from "./generated/sheet-data.ts";

/**
 * 設問ごとの解説ショート動画（仕様 v1.1 第4章）。
 * シート questions タブの short_video_id／short_seconds／short_transcript を、
 * short_approved=TRUE の設問だけ取り込む（scripts/import-sheet-data.mjs）。
 * 動画がない・未承認の設問では、行ごと出さない（「準備中」も出さない）。
 */

/**
 * 全設問のショート動画の行をまとめて消すスイッチ。
 * 不具合や差し替えのときは false にして再デプロイする（1行）。
 */
export const SHOW_QUESTION_SHORTS = true;

export interface QuestionShort {
  readonly questionId: string;
  /** YouTubeの動画ID（11文字）。 */
  readonly videoId: string;
  /** 動画の長さ（秒）。未入力なら null（「◯秒」を出さない）。 */
  readonly seconds: number | null;
  /** 話した内容の文字起こし。未入力なら空文字。 */
  readonly transcript: string;
}

/**
 * 行とシートに出す、動画の出どころの表示。
 * 公開された解説ショートは図解中心で、話し手を動画から確認できていないため、
 * 「話す人：大屋（オシセン代表）」ではなく、誰の解説かだけを書く。
 * 話し手を明記する場合は、ここを「話す人：大屋（オシセン代表）」に戻す。
 */
export const QUESTION_SHORT_CREDIT = "オシセンの解説";

const youtubeIdPattern = /^[\w-]{11}$/;

export function getQuestionShort(
  questionId: string,
  enabled: boolean = SHOW_QUESTION_SHORTS,
  rows: readonly {
    readonly questionId: string;
    readonly shortVideoId: string;
    readonly shortSeconds: number | null;
    readonly shortTranscript: string;
  }[] = generatedQuestions,
): QuestionShort | undefined {
  if (!enabled) return undefined;
  const row = rows.find((question) => question.questionId === questionId);
  if (!row || !youtubeIdPattern.test(row.shortVideoId)) return undefined;
  return {
    questionId: row.questionId,
    videoId: row.shortVideoId,
    seconds:
      row.shortSeconds !== null &&
      Number.isInteger(row.shortSeconds) &&
      row.shortSeconds > 0
        ? row.shortSeconds
        : null,
    transcript: row.shortTranscript.trim(),
  };
}

/** 再生シートのプレーヤー。押したときにだけ読み込む（自動再生しない）。 */
export function questionShortEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0`;
}

export function questionShortThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
