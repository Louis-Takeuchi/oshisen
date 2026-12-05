import type { District } from "../election2026.ts";
import {
  BODY_MAX_CHARS,
  BODY_MIN_CHARS,
  EMAIL_MAX_CHARS,
  NICKNAME_MAX_CHARS,
} from "./config.ts";
import {
  isAgeBand,
  isArea,
  isMessageSource,
  isThemeFor,
  type AgeBand,
  type Area,
  type MessageSource,
} from "./fields.ts";

/**
 * 4-4 入力チェック。画面とサーバー（POST /api/messages）の両方で同じ関数を使う。
 * 利用者の診断の回答・一致度は受け取らない（項目として存在しない）。
 */
export interface MessageInput {
  readonly source: MessageSource;
  readonly theme: string;
  readonly body: string;
  readonly nickname: string;
  readonly ageBand: AgeBand;
  readonly area: Area;
  /** 任意。運営からの確認・お知らせ用。候補者には渡さない。 */
  readonly email: string;
}

export type MessageField = "theme" | "body" | "nickname" | "email" | "agree";

export type MessageErrorCode =
  | "body-too-short"
  | "body-too-long"
  | "body-has-url"
  | "nickname-too-long"
  | "email-invalid"
  | "theme-invalid"
  | "agree-required";

export const messageErrorText: Record<MessageErrorCode, string> = {
  "body-too-short": `伝えたいことは${BODY_MIN_CHARS}字以上で書いてください。`,
  "body-too-long": `伝えたいことは${BODY_MAX_CHARS}字までです。`,
  "body-has-url":
    "URL（ホームページのアドレス）が入っていると送れません。URLを消してください。",
  "nickname-too-long": `呼び名は${NICKNAME_MAX_CHARS}字までです。`,
  "email-invalid": "メールアドレスの形を確かめてください。",
  "theme-invalid": "テーマを選び直してください。",
  "agree-required": "送信ルールとプライバシーポリシーへの同意が必要です。",
};

export type MessageErrors = Partial<Record<MessageField, MessageErrorCode>>;

/** 改行をそろえ、前後の空白を落とす。本文の中身は変えない。 */
export function normalizeBody(value: string): string {
  return value.replace(/\r\n?/g, "\n").trim();
}

/** 絵文字や旧字も1字として数える。 */
export function countChars(value: string): number {
  return Array.from(value).length;
}

const emailPattern = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

/** 全角の英数字・記号を半角にそろえてから調べる（「ｈｔｔｐ」などの言い換えを通さない）。 */
function forDetection(value: string): string {
  return value.normalize("NFKC").toLowerCase();
}

const urlPattern =
  /https?:\/\/|www\.[a-z0-9-]+\.|(?:^|[^a-z0-9@._-])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|info|biz|jp|co|io|me|ly|gl|tv|cc|app|dev|xyz|site|online|shop|link|page|blog|club|top|tokyo|gg|to|be)(?![a-z0-9])/;

/** 本文にURLらしき文字列があるか。メールアドレスの「@より後ろ」はURLとして数えない。 */
export function containsUrl(value: string): boolean {
  return urlPattern.test(forDetection(value).replace(emailPattern, " "));
}

const phonePattern =
  /(?:^|[^0-9])0[0-9]{1,4}[-‐‑–—―ー−\s(（）)]{0,2}[0-9]{1,4}[-‐‑–—―ー−\s(（）)]{0,2}[0-9]{3,4}(?![0-9])/;

/** 電話番号・メールアドレスらしき文字列があるか（送信は止めず、確認を出すだけ）。 */
export function looksLikePersonalInfo(value: string): boolean {
  const text = forDetection(value);
  emailPattern.lastIndex = 0;
  return emailPattern.test(text) || phonePattern.test(text);
}

const singleEmailPattern = /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/;

function cleanLine(value: string): string {
  // 呼び名・メールは1行。制御文字と改行は落とす。
  return value.replace(/\p{Cc}/gu, " ").trim();
}

export function validateMessage(
  raw: {
    readonly source?: unknown;
    readonly theme?: unknown;
    readonly body?: unknown;
    readonly nickname?: unknown;
    readonly ageBand?: unknown;
    readonly area?: unknown;
    readonly email?: unknown;
    readonly agree?: unknown;
  },
  district: District,
):
  | { readonly ok: true; readonly value: MessageInput }
  | { readonly ok: false; readonly errors: MessageErrors } {
  const errors: MessageErrors = {};
  const text = (value: unknown) => (typeof value === "string" ? value : "");

  const body = normalizeBody(text(raw.body));
  const length = countChars(body);
  if (length < BODY_MIN_CHARS) errors.body = "body-too-short";
  else if (length > BODY_MAX_CHARS) errors.body = "body-too-long";
  else if (containsUrl(body)) errors.body = "body-has-url";

  const nickname = cleanLine(text(raw.nickname));
  if (countChars(nickname) > NICKNAME_MAX_CHARS)
    errors.nickname = "nickname-too-long";

  const email = cleanLine(text(raw.email));
  if (
    email !== "" &&
    (email.length > EMAIL_MAX_CHARS || !singleEmailPattern.test(email))
  )
    errors.email = "email-invalid";

  const theme = text(raw.theme);
  if (!isThemeFor(district, theme)) errors.theme = "theme-invalid";

  if (raw.agree !== true) errors.agree = "agree-required";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      source: isMessageSource(raw.source) ? raw.source : "profile",
      theme,
      body,
      nickname,
      ageBand: isAgeBand(raw.ageBand) ? raw.ageBand : "none",
      area: isArea(raw.area) ? raw.area : "none",
      email,
    },
  };
}

/** 候補者に届く呼び名。空欄なら「匿名」。 */
export function displayNickname(nickname: string): string {
  return nickname.trim() === "" ? "匿名" : nickname.trim();
}
