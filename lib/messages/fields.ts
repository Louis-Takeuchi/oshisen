import {
  questionTagLabel,
  questionsForDistrict,
  getSentQuestion,
  type District,
} from "../election2026.ts";

/** メッセージの出どころ（どのボタンから来たか）。利用者の回答や一致度は扱わない。 */
export const messageSources = ["results", "profile"] as const;
export type MessageSource = (typeof messageSources)[number];

export function isMessageSource(value: unknown): value is MessageSource {
  return value === "results" || value === "profile";
}

/** 5-3 メッセージの状態。 */
export const messageStatuses = [
  "pending",
  "approved",
  "delivered",
  "rejected",
  "held",
] as const;
export type MessageStatus = (typeof messageStatuses)[number];

export const messageStatusLabels: Record<MessageStatus, string> = {
  pending: "確認待ち",
  approved: "確認済み・配信待ち",
  delivered: "配信済み",
  rejected: "届けない（ルール違反）",
  held: "配信しない（候補者が受付を停止）",
};

export function isMessageStatus(value: unknown): value is MessageStatus {
  return (messageStatuses as readonly unknown[]).includes(value);
}

/** 6-2 候補者の受付状態。画面には label だけを出す。「拒否」とは書かない。 */
export const recipientStatuses = [
  "accepting",
  "requested",
  "preparing",
  "paused",
  "declined",
] as const;
export type RecipientStatus = (typeof recipientStatuses)[number];

export const recipientStatusLabels: Record<RecipientStatus, string> = {
  accepting: "受付中",
  requested: "依頼中",
  preparing: "受付準備中",
  paused: "受付停止中",
  declined: "本人から不参加の連絡",
};

/** まだ依頼していない候補者の状態。記録がない候補者はこれで表示する。 */
export const DEFAULT_RECIPIENT_STATUS: RecipientStatus = "preparing";

export function isRecipientStatus(value: unknown): value is RecipientStatus {
  return (recipientStatuses as readonly unknown[]).includes(value);
}

/**
 * 候補者が受け取りを止めた（受付停止中）か、不参加を伝えてきた状態か。
 * この2つの候補者宛ては、利用者からの送信を受け付けず、まだ届けていないメッセージも届けない。
 * それ以外（受付準備中・依頼中）の候補者宛ては受け付けて事務局が預かり、
 * 本人が受け取りに同意して「受付中」になったときに届ける。
 */
export function isClosedRecipientStatus(status: RecipientStatus): boolean {
  return status === "paused" || status === "declined";
}

/** 4-2 年代。 */
export const ageBands = [
  { id: "10s", label: "10代" },
  { id: "20s", label: "20代" },
  { id: "30s", label: "30代" },
  { id: "40s", label: "40代" },
  { id: "50s", label: "50代" },
  { id: "60s", label: "60代" },
  { id: "70plus", label: "70代以上" },
  { id: "none", label: "答えない" },
] as const;
export type AgeBand = (typeof ageBands)[number]["id"];

export function isAgeBand(value: unknown): value is AgeBand {
  return ageBands.some((band) => band.id === value);
}

export function ageBandLabel(id: string): string {
  return ageBands.find((band) => band.id === id)?.label ?? "答えない";
}

/** 4-2 住まい。 */
export const areas = [
  { id: "in-district", label: "この選挙区内", shortLabel: "この選挙区内" },
  {
    id: "ibaraki",
    label: "茨城県内の別の地域",
    shortLabel: "県内の別の地域",
  },
  { id: "outside", label: "茨城県外", shortLabel: "茨城県外" },
  { id: "none", label: "答えない", shortLabel: "答えない" },
] as const;
export type Area = (typeof areas)[number]["id"];

export function isArea(value: unknown): value is Area {
  return areas.some((area) => area.id === value);
}

export function areaLabel(id: string): string {
  return areas.find((area) => area.id === id)?.label ?? "答えない";
}

/** 4-2 テーマ：その選挙区の政策の質問8問＋「人となり・動画の感想」「その他」。空は選択なし。 */
export const THEME_HUMAN = "human";
export const THEME_OTHER = "other";

export interface ThemeOption {
  readonly id: string;
  readonly label: string;
}

export function themeOptionsFor(district: District): readonly ThemeOption[] {
  return [
    ...questionsForDistrict(district).map((question) => ({
      id: question.id,
      label: questionTagLabel(question),
    })),
    { id: THEME_HUMAN, label: "人となり・動画の感想" },
    { id: THEME_OTHER, label: "その他" },
  ];
}

export function isThemeFor(district: District, value: string): boolean {
  return (
    value === "" || themeOptionsFor(district).some((option) => option.id === value)
  );
}

export function themeLabel(theme: string): string {
  if (theme === "") return "選択なし";
  if (theme === THEME_HUMAN) return "人となり・動画の感想";
  if (theme === THEME_OTHER) return "その他";
  const question = getSentQuestion(theme);
  return question ? questionTagLabel(question) : "選択なし";
}

/** 結果画面の ?q=[設問ID] から、最初に選んでおくテーマを決める（選挙区外の設問は無視）。 */
export function initialThemeFor(district: District, questionId: unknown): string {
  if (typeof questionId !== "string") return "";
  const question = getSentQuestion(questionId);
  return question && isThemeFor(district, question.id) ? question.id : "";
}

/** 4-3 送信ルールに対応する、届けない理由の区分。送信者に知らせるのはこの区分だけ。 */
export const rejectReasons = [
  { id: "abuse", label: "誹謗中傷・脅迫・差別" },
  { id: "personal-info", label: "他人の個人情報" },
  { id: "promotion", label: "宣伝や勧誘" },
  { id: "repetition", label: "同じ内容のくり返し" },
  { id: "impersonation", label: "他人へのなりすまし" },
  { id: "solicitation", label: "金品や便宜の要求" },
] as const;
export type RejectReason = (typeof rejectReasons)[number]["id"];

export function isRejectReason(value: unknown): value is RejectReason {
  return rejectReasons.some((reason) => reason.id === value);
}

export function rejectReasonLabel(id: string | null): string {
  return rejectReasons.find((reason) => reason.id === id)?.label ?? "";
}

/** 候補者ごとの送信フォームのパス。出どころと設問IDだけを付け、回答や一致度は載せない。 */
export function messageFormPath(
  candidateId: string,
  source: MessageSource,
  questionId?: string,
): string {
  const params = new URLSearchParams({ from: source });
  if (source === "results" && questionId) params.set("q", questionId);
  return `/candidates/${encodeURIComponent(candidateId)}/message?${params.toString()}`;
}
