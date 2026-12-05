import { getCandidate2026 } from "../../../../lib/candidates2026";
import {
  BATCH_DELIVERY_FROM,
  isMessageReceptionOpen,
  jstDateTimeLabel,
  jstParts,
} from "../../../../lib/messages/config";
import { getMailer } from "../../../../lib/messages/runtime";
import type { CounterKind } from "../../../../lib/messages/store";
import { AdminHeader, adminMetadata, requireAdmin } from "../access";
import styles from "../admin.module.css";

export const metadata = adminMetadata;

const actionLabels: Record<string, string> = {
  approve: "確認済みにした",
  reject: "届けない扱いにした",
  recipient: "候補者の受信設定",
  deliver: "一括送信",
  "forward-reply": "返信を送信者へ転送",
  purge: "保存期間による削除",
  login: "ログイン",
};

/** 内部だけで見る件数と操作の記録。候補者ごとの件数は公開しない。 */
export default async function AdminLogPage() {
  const access = await requireAdmin();
  const now = new Date();
  const since = jstParts(new Date(now.getTime() - 30 * 86_400_000)).date;
  const [counts, delivered, audit] = await Promise.all([
    access.store.listCounts(since),
    access.store.listDeliveredCounts(),
    access.store.listAudit(100),
  ]);
  const days = [...new Set(counts.map((row) => row.day))];
  const cell = (day: string, kind: CounterKind, source: string) =>
    counts.find(
      (row) => row.day === day && row.kind === kind && row.source === source,
    )?.count ?? 0;
  const settings: [string, boolean, string][] = [
    [
      "受付の公開",
      isMessageReceptionOpen,
      isMessageReceptionOpen
        ? "ボタンとフォームを出しています"
        : "出していません（lib/messages/config.ts）",
    ],
    [
      "メール送信",
      Boolean(process.env.RESEND_API_KEY && process.env.MESSAGE_MAIL_FROM),
      getMailer()
        ? process.env.MESSAGE_MAIL_FROM
          ? `送り元：${process.env.MESSAGE_MAIL_FROM}`
          : "未設定（この環境ではサーバーのログに出すだけ）"
        : "未設定（RESEND_API_KEY・MESSAGE_MAIL_FROM）",
    ],
    [
      "保存期間の削除（1日1回）の鍵",
      (process.env.CRON_SECRET ?? "").length >= 16,
      "CRON_SECRET",
    ],
    [
      "ボット対策（Turnstile）",
      Boolean(
        process.env.TURNSTILE_SECRET_KEY &&
          process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      ),
      "未設定のときは隠し入力欄の検査だけ",
    ],
  ];
  return (
    <main id="main" className={`container ${styles.page}`}>
      <AdminHeader access={access} current="log" />
      <section className={styles.card}>
        <h2>設定の状態</h2>
        <table className={styles.table}>
          <tbody>
            {settings.map(([label, ok, note]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{ok ? "設定済み" : "未設定"}</td>
                <td>{note}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">候補者への送信</th>
              <td colSpan={2}>
                {jstDateTimeLabel(new Date(BATCH_DELIVERY_FROM))}
                より前には、候補者に何も届けません。それ以降に、事務局が決めた日に「一括送信」から送ります。
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className={styles.card}>
        <h2>件数（直近30日・内部用）</h2>
        <p className={styles.hint}>
          ボタンが押された数・送信数・確認済みの数を、出どころ別に数えています。利用者の回答とは結びつけていません。公開しないでください。
        </p>
        {days.length === 0 ? (
          <p className={styles.empty}>まだ記録がありません。</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">日付</th>
                <th scope="col">クリック（結果画面）</th>
                <th scope="col">クリック（候補者ページ）</th>
                <th scope="col">送信</th>
                <th scope="col">確認済み</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day}>
                  <th scope="row">{day}</th>
                  <td>{cell(day, "click", "results")}</td>
                  <td>{cell(day, "click", "profile")}</td>
                  <td>
                    {cell(day, "submitted", "results") +
                      cell(day, "submitted", "profile")}
                  </td>
                  <td>
                    {cell(day, "approved", "results") +
                      cell(day, "approved", "profile")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className={styles.card}>
        <h2>配信した件数（候補者ごと・日ごと／非公開）</h2>
        {delivered.length === 0 ? (
          <p className={styles.empty}>まだ配信していません。</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">日付</th>
                <th scope="col">候補者</th>
                <th scope="col">件数</th>
              </tr>
            </thead>
            <tbody>
              {delivered.map((row) => (
                <tr key={`${row.day}-${row.candidateId}`}>
                  <th scope="row">{row.day}</th>
                  <td>
                    {getCandidate2026(row.candidateId)?.name ?? row.candidateId}
                  </td>
                  <td>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className={styles.card}>
        <h2>操作の記録（新しい順・100件）</h2>
        {audit.length === 0 ? (
          <p className={styles.empty}>まだ記録がありません。</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">日時</th>
                <th scope="col">だれが</th>
                <th scope="col">何を</th>
                <th scope="col">内容</th>
              </tr>
            </thead>
            <tbody>
              {audit.map((entry, index) => (
                <tr key={`${entry.at}-${index}`}>
                  <td>{jstDateTimeLabel(new Date(entry.at))}</td>
                  <td>{entry.actor}</td>
                  <td>{actionLabels[entry.action] ?? entry.action}</td>
                  <td>
                    {entry.action === "recipient"
                      ? `${getCandidate2026(entry.target)?.name ?? entry.target}：`
                      : entry.action === "forward-reply"
                        ? `番号 ${entry.target}：`
                        : ""}
                    {entry.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
