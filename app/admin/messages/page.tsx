import Link from "next/link";
import { redirect } from "next/navigation";
import { getCandidate2026 } from "../../../lib/candidates2026";
import { jstDateTimeLabel } from "../../../lib/messages/config";
import {
  isMessageStatus,
  messageStatusLabels,
  messageStatuses,
  themeLabel,
  type MessageStatus,
} from "../../../lib/messages/fields";
import { normalizeMessageNumber } from "../../../lib/messages/service";
import { AdminHeader, adminMetadata, requireAdmin } from "./access";
import styles from "./admin.module.css";

export const metadata = adminMetadata;

const PAGE_SIZE = 30;

const doneMessages: Record<string, string> = {
  approved: "確認済みにしました。選挙が終わったあとの一括送信で、まとめて届けます。",
  rejected: "届けない扱いにしました。",
  "rejected-notified":
    "届けない扱いにし、送信者に理由の区分をメールで知らせました。",
};

function excerpt(text: string): string {
  const characters = Array.from(text.replace(/\s+/g, " ").trim());
  return characters.length > 90
    ? `${characters.slice(0, 90).join("")}…`
    : characters.join("");
}

/** 一覧。確認待ちを受付順（古い順）に並べる。意見の中身で並べ替えない。 */
export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[];
    page?: string | string[];
    done?: string | string[];
    number?: string | string[];
  }>;
}) {
  const access = await requireAdmin();
  const params = await searchParams;
  // メッセージ番号で探す（候補者からの返信の宛先を確かめるとき）。
  const query = typeof params.number === "string" ? params.number.trim() : "";
  const number = query === "" ? null : normalizeMessageNumber(query);
  const found = number ? await access.store.getMessageByNumber(number) : null;
  if (found) redirect(`/admin/messages/${found.id}`);
  const status: MessageStatus = isMessageStatus(params.status)
    ? params.status
    : "pending";
  const page = Math.max(1, Number.parseInt(String(params.page ?? "1"), 10) || 1);
  const [counts, messages] = await Promise.all([
    access.store.countByStatus(),
    access.store.listMessages(status, PAGE_SIZE, (page - 1) * PAGE_SIZE),
  ]);
  const done = typeof params.done === "string" ? doneMessages[params.done] : "";
  return (
    <main id="main" className={`container ${styles.page}`}>
      <AdminHeader access={access} current="messages" />
      {done && (
        <p className={styles.notice} role="status">
          {done}
        </p>
      )}
      {query !== "" && (
        <p className={styles.alert} role="alert">
          {number
            ? `メッセージ番号 ${number} は見つかりません。番号を確かめてください。保存期間が過ぎて消えている場合もあります。`
            : "メッセージ番号は6桁の数字です。"}
        </p>
      )}
      <form method="get" action="/admin/messages" className={styles.search}>
        <label htmlFor="message-number">メッセージ番号で探す</label>
        <input
          id="message-number"
          type="text"
          name="number"
          inputMode="numeric"
          autoComplete="off"
          placeholder="6桁の番号"
          defaultValue={query}
        />
        <button type="submit">探す</button>
      </form>
      <nav className={styles.filters} aria-label="状態で絞り込む">
        {messageStatuses.map((value) => (
          <Link
            key={value}
            href={`/admin/messages?status=${value}`}
            aria-current={status === value ? "page" : undefined}
          >
            {messageStatusLabels[value]}（{counts[value]}）
          </Link>
        ))}
      </nav>
      <p className={styles.hint}>
        判断の基準は送信ルールだけです。候補者に賛成か反対か、厳しい意見かどうかでは選びません。確認済みにしたものは、選挙が終わったあと（12月14日以降）の一括送信で届けます。
      </p>
      {messages.length === 0 ? (
        <p className={styles.empty}>
          「{messageStatusLabels[status]}」のメッセージはありません。
        </p>
      ) : (
        <ol className={styles.list}>
          {messages.map((message) => (
            <li key={message.id}>
              <Link
                href={`/admin/messages/${message.id}`}
                className={styles.item}
              >
                <span className={styles.meta}>
                  <strong>
                    {getCandidate2026(message.candidateId)?.name ??
                      message.candidateId}
                    さん宛て
                  </strong>
                  <span>番号 {message.number}</span>
                  <span>{jstDateTimeLabel(new Date(message.createdAt))}</span>
                  <span>{themeLabel(message.theme)}</span>
                  {message.personalInfoFlag && (
                    <span className={styles.flag}>個人情報かも</span>
                  )}
                  {message.preserved && (
                    <span className={styles.flag}>記録を保全</span>
                  )}
                </span>
                <p className={styles.excerpt}>{excerpt(message.body)}</p>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <div className={styles.pager}>
        {page > 1 && (
          <Link href={`/admin/messages?status=${status}&page=${page - 1}`}>
            ← 前の{PAGE_SIZE}件
          </Link>
        )}
        {messages.length === PAGE_SIZE && (
          <Link href={`/admin/messages?status=${status}&page=${page + 1}`}>
            次の{PAGE_SIZE}件 →
          </Link>
        )}
      </div>
    </main>
  );
}
