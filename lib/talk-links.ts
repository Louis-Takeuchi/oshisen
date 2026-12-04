import type { District } from "./election2026.ts";
import { officialSocialLinks } from "./site-contact.ts";

/**
 * 対談動画「オシセン！トーク」への導線（仕様 v1.1 第5章）。
 * 対談動画はサイトに埋め込まず、YouTubeの公式チャンネルを別タブで開く。
 */

/**
 * 候補者インタビューの再生リスト（選挙区ごと。2026-12-04 公開）。
 * 並びは「公開日（古い順）」＝立候補届出順。
 * トップの「02 人柄を知る」カードは、選挙区を選んでから開く（仕様 v1.1 第5章）。
 * URLが空・不正な選挙区は、公式チャンネルのトップを開く。
 */
export const TALK_PLAYLIST_URLS: Record<District, string> = {
  tsukuba: "https://www.youtube.com/playlist?list=PLTAHg1BF0Mt0",
  tsuchiura: "https://www.youtube.com/playlist?list=PLIy5B9iAijhs",
};

export const OFFICIAL_YOUTUBE_CHANNEL_URL = officialSocialLinks.find(
  (link) => link.id === "youtube",
)!.href;

const YOUTUBE_UTM = {
  utm_source: "oshisen",
  utm_medium: "site",
  utm_campaign: "ibaraki2026",
} as const;

/** YouTubeへのリンクに計測用のUTMを付ける。YouTube以外・壊れたURLはそのまま返す。 */
export function withYouTubeUtm(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (
      parsed.protocol !== "https:" ||
      (host !== "youtube.com" && host !== "youtu.be")
    )
      return url;
    for (const [key, value] of Object.entries(YOUTUBE_UTM))
      parsed.searchParams.set(key, value);
    return parsed.toString();
  } catch {
    return url;
  }
}

function isPlaylistUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.replace(/^www\./, "") === "youtube.com" &&
      parsed.pathname === "/playlist" &&
      /^[\w-]{10,64}$/.test(parsed.searchParams.get("list") ?? "")
    );
  } catch {
    return false;
  }
}

/** 選挙区の再生リスト（UTM付き）。未設定なら公式チャンネル。 */
export function talkPlaylistUrl(
  district: District,
  playlists: Record<District, string> = TALK_PLAYLIST_URLS,
): string {
  const playlist = playlists[district];
  return withYouTubeUtm(
    isPlaylistUrl(playlist) ? playlist : OFFICIAL_YOUTUBE_CHANNEL_URL,
  );
}
