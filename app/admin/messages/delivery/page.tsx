import { candidates2026, getCandidate2026 } from "@/lib/candidates2026";
import {
  BATCH_DELIVERY_FROM,
  REPLY_FORWARD_DAYS,
  canDeliverAt,
  jstDateLabel,
  jstDateTimeLabel,
  replyDeadlineOf,
} from "@/lib/messages/config";
import {
  DEFAULT_RECIPIENT_STATUS,
  isClosedRecipientStatus,
} from "@/lib/messages/fields";
import { getMailer } from "@/lib/messages/runtime";
import { AdminHeader, adminMetadata, requireAdmin } from "@/app/admin/messages/access";
import styles from "@/app/admin/messages/admin.module.css";

export const metadata = adminMetadata;

const alerts: Record<string, string> = {
  "not-announced":
    "送る日を前もって候補者に知らせたことに、印を付けてください。",
  "mail-not-configured":
    "メール送信が未設定のため、送れません（RESEND_API_KEY・MESSAGE_MAIL_FROM）。",
  "too-early": "選挙期間が終わるまでは、候補者に何も送りません。",
  failed: "処理できませんでした。時間をおいてやり直してください。",
};

/**
 * 一括送信。選挙期間が終わったあと（12/14以降）、事務局が決めた日に、
 * 確認済みのメッセージを候補者ごとに1通のメールにまとめて送る。
 */
export default async function AdminDeliveryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireAdmin();
  const params = await searchParams;
  const value = (name: string) =>
    typeof params[name] === "string" ? (params[name] as string) : "";
  const now = new Date();
  const [counts, approved, recipients] = await Promise.all([
    access.store.countByStatus(),
    access.store.listApproved(),
    access.store.listRecipients(),
  ]);
  const accepting = new Set(
    recipients
      .filter(
        (recipient) =>
          recipient.status === "accepting" && recipient.deliveryEmail !== "",
      )
      .map((recipient) => recipient.candidateId),
  );
  const perCandidate = new Map<string, number>();
  for (const message of approved)
    perCandidate.set(
      message.candidateId,
      (perCandidate.get(message.candidateId) ?? 0) + 1,
    );
  // 届出順。掲載から外れた候補者宛てが残っていれば最後に出す。
  const rows = [
    ...candidates2026.map((candidate) => candidate.id),
    ...[...perCandidate.keys()].filter((id) => !getCandidate2026(id)),
  ].filter((id) => perCandidate.has(id));
  const recipientStatus = new Map(
    recipients.map((recipient) => [recipient.candidateId, recipient.status]),
  );
  const open = canDeliverAt(now);
  const mailReady = getMailer() !== null;
  const result = value("result");
  const failed = value("failed").split(",").filter(Boolean);
  return (
    <main id="main" className={`container ${styles.page}`}>
      <AdminHeader access={access} current="delivery" />
      {result === "done" ? (
        <p
          className={failed.length > 0 ? styles.alert : styles.notice}
          role={failed.length > 0 ? "alert" : "status"}
        >
          一括送信をしました。メール{value("mails")}通（メッセージ
          {value("messages")}通）を送りました。
          {Number(value("held")) > 0
            ? `受付停止中・不参加の候補者宛ての${value("held")}通は、配信しない扱いにしました。`
            : ""}
          {Number(value("waiting")) > 0
            ? `まだ受け取りに同意していない候補者宛ての${value("waiting")}通は、送らずに預かっています。同意を得て「受付中」にしたあと、もう一度「一括送信する」を押すと届きます。`
            : ""}
          {failed.length > 0
            ? `次の候補者には送れませんでした：${failed
                .map((id) => getCandidate2026(id)?.name ?? id)
                .join("、")}。メッセージは配信待ちのまま残っています。もう一度「一括送信する」を押すと、残りだけを送ります。`
            : ""}
        </p>
      ) : (
        alerts[result] && (
          <p className={styles.alert} role="alert">
            {alerts[result]}
          </p>
        )
      )}

      <section className={styles.card}>
        <h2>一括送信のきまり</h2>
        <ul>
          <li>
            候補者に送れるのは、選挙期間が終わったあと（
            {jstDateTimeLabel(new Date(BATCH_DELIVERY_FROM))}
            以降）です。それより前は、このボタンを押しても何も送りません。
          </li>
          <li>
            送る日は事務局が決め、前もって候補者に知らせます。知らせる文面と日時は、全候補者で同じにします。
          </li>
          <li>
            確認済みのメッセージを、候補者ごとに1通のメールにまとめ、届出順に送ります。0通の候補者には送りません。
          </li>
          <li>
            候補者からの返信は事務局が受け取ります。転送するのは、送信から
            {REPLY_FORWARD_DAYS}日以内（いま送った場合は
            {jstDateLabel(replyDeadlineOf(now))}
            まで）に届いたものだけです。期限は配信メールにも書きます。
          </li>
        </ul>
      </section>

      <section className={styles.card}>
        <h2>いまの状態</h2>
        <table className={styles.table}>
          <tbody>
            <tr>
              <th scope="row">確認待ち</th>
              <td>
                {counts.pending}通
                {counts.pending > 0
                  ? "（確認が終わっていないものは送りません。先に確認を済ませてください）"
                  : ""}
              </td>
            </tr>
            <tr>
              <th scope="row">確認済み・配信待ち</th>
              <td>{counts.approved}通（今回送る対象）</td>
            </tr>
            <tr>
              <th scope="row">配信済み</th>
              <td>{counts.delivered}通</td>
            </tr>
            <tr>
              <th scope="row">メール送信</th>
              <td>{mailReady ? "送れます" : "未設定"}</td>
            </tr>
          </tbody>
        </table>
        {rows.length > 0 && (
          <>
            <h3 style={{ marginTop: 16 }}>今回送る内訳（非公開）</h3>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">候補者</th>
                  <th scope="col">通数</th>
                  <th scope="col">届け先</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((id) => (
                  <tr key={id}>
                    <th scope="row">{getCandidate2026(id)?.name ?? id}</th>
                    <td>{perCandidate.get(id)}</td>
                    <td>
                      {accepting.has(id)
                        ? "登録済み"
                        : isClosedRecipientStatus(
                              recipientStatus.get(id) ??
                                DEFAULT_RECIPIENT_STATUS,
                            )
                          ? "受付停止中・不参加のため送りません（配信しない扱いになります）"
                          : "同意待ちのため送りません（預かったまま、同意を得たら届けます）"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <section className={styles.card}>
        <h2>一括送信する</h2>
        {!open ? (
          <p className={styles.empty}>
            選挙期間が終わるまでは送れません（
            {jstDateTimeLabel(new Date(BATCH_DELIVERY_FROM))}から）。
          </p>
        ) : counts.approved === 0 ? (
          <p className={styles.empty}>送る対象（確認済み・配信待ち）はありません。</p>
        ) : (
          <form
            method="post"
            action="/api/admin/messages/deliver"
            className={styles.fields}
          >
            <label className={styles.check}>
              <input type="checkbox" name="announced" required />
              送る日を、前もって全候補者に知らせました
            </label>
            <p className={styles.hint}>
              押すと、すぐに候補者へメールを送ります。取り消せません。送信に失敗した候補者の分は配信待ちのまま残り、もう一度押すと残りだけを送ります。
            </p>
            <button
              type="submit"
              className={styles.submit}
              disabled={!mailReady}
            >
              一括送信する（{counts.approved}通）
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
