/**
 * 候補者へのメッセージ送信機能（仕様書 2026-12-04）の設定。
 *
 * 公開の切り替えはこの1か所だけ。
 * - "off"  : ボタン・フォーム・送信APIをすべて出さない（既定）。
 * - "open" : 受付を始める。公開の前に、成人掲載責任者と法務の確認、
 *            プライバシーポリシー・送信ルールの確定、保存先とメール送信の設定が要る
 *            （手順は docs/messages.md）。
 *
 * ローカルや Vercel Preview で先に確かめるときは、ここを変えずに
 * 環境変数 NEXT_PUBLIC_MESSAGE_RECEPTION=open を付けてビルド・起動する。
 */
export type MessageReception = "off" | "open";

export const messageReception = "open" as MessageReception;

export const isMessageReceptionOpen: boolean =
  messageReception === "open" ||
  process.env.NEXT_PUBLIC_MESSAGE_RECEPTION === "open";

/**
 * 新しいメッセージの受け付け（アーカイブ版仕様 v1.2 8-2）。
 * - "open"   : 受け付ける（いまの状態）。
 * - "closed" : 受け付けを締める。ボタンは全員「メッセージの受付は終了しました（12月13日まで）」の
 *              押せない表示になり、フォームのURLを開いても入力欄は出ず、送信APIも受け付けない。
 *              預かったメッセージの一括送信・返信の転送・削除（管理画面と定期実行）は、そのまま動く。
 *
 * 締めるか（案A）、選挙後も続けるか（案B）は未決定（仕様 v1.2 第11章「決めること」）。
 * 決まるまで "open" のまま。締めるときは、ここを "closed" にするか、
 * 環境変数 NEXT_PUBLIC_MESSAGE_INTAKE=closed を付けてビルドする。
 */
export type MessageIntake = "open" | "closed";

export const messageIntake = "open" as MessageIntake;

export const isMessageIntakeClosed: boolean =
  isMessageReceptionOpen &&
  (messageIntake === "closed" ||
    process.env.NEXT_PUBLIC_MESSAGE_INTAKE === "closed");

export const MESSAGE_INTAKE_CLOSED_LABEL =
  "メッセージの受付は終了しました（12月13日まで）";

/** 締め切り後に出す案内文。一括送信の日が決まったら、日付を入れる。 */
export const MESSAGE_INTAKE_CLOSED_NOTE =
  "受け付けたメッセージは、運営の確認後、まとめて候補者に届けます。返信があった場合は、届けてから30日以内に共有されたものに限り、入力されたメールアドレスに転送します。データは一括送信の90日後にすべて削除します。";

/** 投票日（12/13）に受付を休むか。未決事項。false なら画面を変えずに受け付け続ける。 */
export const closeReceptionOnVotingDay = false;

/**
 * 候補者への一括送信ができるようになる時刻（選挙期間が終わったあと）。
 * これより前には候補者に何も届けない。実際に送る日は事務局が決め、管理画面から送る。
 */
export const BATCH_DELIVERY_FROM = "2026-12-14T00:00:00+09:00";
const VOTING_DAY = "2026-12-13";

/** 候補者からの返信を転送するのは、一括送信から30日以内に事務局へ届いたものだけ。 */
export const REPLY_FORWARD_DAYS = 30;

export const BODY_MIN_CHARS = 10;
export const BODY_MAX_CHARS = 800;
export const NICKNAME_MAX_CHARS = 20;
export const EMAIL_MAX_CHARS = 254;

/** 連投の制限：同じ端末から同じ候補者へ10分に1通、全体で1日10通。 */
export const PER_CANDIDATE_WINDOW_MS = 10 * 60 * 1000;
export const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
export const DAILY_LIMIT = 10;

/** 保存期間（案）：配信済みは90日、却下・未配信は30日で消す。 */
export const DELIVERED_RETENTION_DAYS = 90;
export const UNDELIVERED_RETENTION_DAYS = 30;
/**
 * 受け取りに同意していない候補者宛てのメッセージを預かる日数（受付日から）。
 * これを過ぎても候補者が「受付中」になっていなければ、届けずに消す。
 */
export const UNCONSENTED_RETENTION_DAYS = 30;

/** 運営が個人情報を伏せたことを示す印。本文はこれ以外の書き換えをしない。 */
export const MASK_MARK = "［運営が個人情報を伏せました］";

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export interface JstParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly weekday: number;
  /** YYYY-MM-DD */
  readonly date: string;
}

export function jstParts(at: Date): JstParts {
  const shifted = new Date(at.getTime() + JST_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    year,
    month,
    day,
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
    date: `${year}-${pad(month)}-${pad(day)}`,
  };
}

const weekdays = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** 「2026年12月8日（火）14:32」 */
export function jstDateTimeLabel(at: Date): string {
  const parts = jstParts(at);
  return `${parts.year}年${parts.month}月${parts.day}日（${weekdays[parts.weekday]}）${parts.hour}:${String(parts.minute).padStart(2, "0")}`;
}

/** 「2027年1月13日」 */
export function jstDateLabel(at: Date): string {
  const parts = jstParts(at);
  return `${parts.year}年${parts.month}月${parts.day}日`;
}

/** 一括送信をしてよい時刻か（選挙期間が終わったあと）。 */
export function canDeliverAt(now: Date): boolean {
  return now.getTime() >= new Date(BATCH_DELIVERY_FROM).getTime();
}

/** その一括送信に対する返信を転送できる期限（送信から30日後）。 */
export function replyDeadlineOf(deliveredAt: string | Date): Date {
  return new Date(
    new Date(deliveredAt).getTime() + REPLY_FORWARD_DAYS * 86_400_000,
  );
}

/** 投票日に受付を休む設定のとき、その日（日本時間）だけ true。 */
export function isReceptionPausedAt(now: Date): boolean {
  return closeReceptionOnVotingDay && jstParts(now).date === VOTING_DAY;
}
