import Link from "next/link";
import { notFound } from "next/navigation";
import { getCandidate2026 } from "../../../../lib/candidates2026";
import { districtLabels } from "../../../../lib/election2026";
import {
  MASK_MARK,
  REPLY_FORWARD_DAYS,
  jstDateTimeLabel,
  jstParts,
  replyDeadlineOf,
} from "../../../../lib/messages/config";
import { decryptText } from "../../../../lib/messages/crypto";
import {
  ageBandLabel,
  areaLabel,
  messageStatusLabels,
  rejectReasonLabel,
  rejectReasons,
  themeLabel,
} from "../../../../lib/messages/fields";
import { displayNickname } from "../../../../lib/messages/validate";
import { AdminHeader, adminMetadata, requireAdmin } from "../access";
import styles from "../admin.module.css";

export const metadata = adminMetadata;

const errors: Record<string, string> = {
  "invalid-mask": `配信用の本文は、伏せる箇所を「${MASK_MARK}」に置き換える以外の変更はできません。元の本文に戻してやり直してください。`,
  "invalid-reason": "届けない理由の区分を選んでください。",
  "not-pending": "このメッセージは、すでに確認が終わっています。",
  "not-found": "メッセージが見つかりません。",
  failed: "処理できませんでした。時間をおいてやり直してください。",
  "mail-not-configured":
    "メール送信が未設定のため、転送できません（RESEND_API_KEY・MESSAGE_MAIL_FROM）。",
  "reply-not-checked":
    "メッセージ番号で宛先を確かめたことに印を付けてください。",
  "reply-not-found": "メッセージが見つかりません。",
  "reply-not-delivered": "候補者にまだ届けていないメッセージには転送できません。",
  "reply-no-email":
    "送信者がメールアドレスを書いていないため、転送できません。",
  "reply-empty": "返信の本文を貼り付けてください。",
  "reply-too-long": "返信の本文が長すぎます（2万字まで）。",
  "reply-invalid-received-at":
    "返信が届いた日時を確かめてください（一括送信より後で、いまより前の日時）。",
  "reply-too-late": `この返信は、一括送信から${REPLY_FORWARD_DAYS}日を過ぎて届いたため、転送できません。`,
  "reply-send-failed":
    "メールを送れませんでした。時間をおいてやり直してください。",
};

const notices: Record<string, string> = {
  "reply-forwarded": "返信を、送信者のメールアドレスへ転送しました。",
};

/** datetime-local の値（日本時間）。 */
function localValue(at: Date): string {
  const parts = jstParts(at);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${parts.date}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

/** 本文の表示と、確認（確認済みにする／届けない）。本文は書き換えない。 */
export default async function AdminMessagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    error?: string | string[];
    done?: string | string[];
  }>;
}) {
  const access = await requireAdmin();
  const { id } = await params;
  const message = await access.store.getMessage(id);
  if (!message) notFound();
  const { error, done } = await searchParams;
  const alert = typeof error === "string" ? errors[error] : undefined;
  const notice = typeof done === "string" ? notices[done] : undefined;
  const now = new Date();
  const replyDeadline = message.deliveredAt
    ? replyDeadlineOf(message.deliveredAt)
    : null;
  const candidate = getCandidate2026(message.candidateId);
  const senderEmail = message.senderEmailEnc
    ? decryptText(access.secret, message.senderEmailEnc)
    : null;
  return (
    <main id="main" className={`container ${styles.page}`}>
      <AdminHeader access={access} current="messages" />
      <p className={styles.pager}>
        <Link href={`/admin/messages?status=${message.status}`}>
          ← 「{messageStatusLabels[message.status]}」の一覧へ
        </Link>
      </p>
      {alert && (
        <p className={styles.alert} role="alert">
          {alert}
        </p>
      )}
      {notice && (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      )}
      <section className={styles.card}>
        <h2>
          {candidate?.name ?? message.candidateId}さん宛て
          <span className={styles.status}>
            {messageStatusLabels[message.status]}
          </span>
        </h2>
        <dl>
          <div>
            <dt>メッセージ番号</dt>
            <dd>{message.number}</dd>
          </div>
          <div>
            <dt>候補者の選挙区</dt>
            <dd>{candidate ? districtLabels[candidate.district] : "—"}</dd>
          </div>
          <div>
            <dt>受付日時</dt>
            <dd>{jstDateTimeLabel(new Date(message.createdAt))}</dd>
          </div>
          <div>
            <dt>テーマ</dt>
            <dd>{themeLabel(message.theme)}</dd>
          </div>
          <div>
            <dt>呼び名</dt>
            <dd>{displayNickname(message.nickname)}</dd>
          </div>
          <div>
            <dt>年代</dt>
            <dd>{ageBandLabel(message.ageBand)}</dd>
          </div>
          <div>
            <dt>選挙区（送信者の住まい）</dt>
            <dd>{areaLabel(message.area)}</dd>
          </div>
          <div>
            <dt>送信者のメール</dt>
            <dd>
              {senderEmail ?? "入力なし"}
              （候補者には渡しません）
            </dd>
          </div>
          <div>
            <dt>送った画面</dt>
            <dd>{message.source === "results" ? "結果画面" : "候補者ページ"}</dd>
          </div>
          {message.reviewedAt && (
            <div>
              <dt>確認</dt>
              <dd>
                {message.reviewedBy}／
                {jstDateTimeLabel(new Date(message.reviewedAt))}
              </dd>
            </div>
          )}
          {message.rejectReason && (
            <div>
              <dt>届けない理由</dt>
              <dd>
                {rejectReasonLabel(message.rejectReason)}
                {message.preserved ? "（記録を保全）" : ""}
              </dd>
            </div>
          )}
          {message.deliveredAt && (
            <div>
              <dt>配信（一括送信）</dt>
              <dd>{jstDateTimeLabel(new Date(message.deliveredAt))}</dd>
            </div>
          )}
          {message.replyForwardedAt && (
            <div>
              <dt>返信の転送</dt>
              <dd>
                {jstDateTimeLabel(new Date(message.replyForwardedAt))}
                に転送済み
              </dd>
            </div>
          )}
        </dl>
        <h3 style={{ marginTop: 16 }}>本文（送信者が書いたまま）</h3>
        {message.personalInfoFlag && (
          <p className={styles.hint}>
            <span className={styles.flag}>個人情報かも</span>{" "}
            電話番号かメールアドレスのような文字列があります。
          </p>
        )}
        <p className={styles.body}>{message.body}</p>
        {message.deliveryBody !== null && (
          <>
            <h3 style={{ marginTop: 16 }}>配信用の本文（個人情報を伏せたもの）</h3>
            <p className={styles.body}>{message.deliveryBody}</p>
          </>
        )}
      </section>

      {message.status === "pending" && (
        <>
          <section className={styles.card}>
            <h2>届ける（確認済みにする）</h2>
            <form
              method="post"
              action="/api/admin/messages/review"
              className={styles.fields}
            >
              <input type="hidden" name="id" value={message.id} />
              <input type="hidden" name="action" value="approve" />
              <label>
                配信用の本文
                <textarea name="deliveryBody" defaultValue={message.body} />
              </label>
              <p className={styles.hint}>
                そのまま届けるときは変更しません。電話番号などを伏せるときだけ、その部分を「
                {MASK_MARK}
                」に置き換えてください。それ以外の書き換えはできません（保存時に確かめます）。
              </p>
              <button type="submit" className={styles.submit}>
                確認済みにする（選挙後の一括送信へ）
              </button>
            </form>
          </section>
          <section className={styles.card}>
            <h2>届けない（送信ルール違反）</h2>
            <form
              method="post"
              action="/api/admin/messages/review"
              className={styles.fields}
            >
              <input type="hidden" name="id" value={message.id} />
              <input type="hidden" name="action" value="reject" />
              <label>
                理由の区分
                <select name="reason" defaultValue="" required>
                  <option value="" disabled>
                    選んでください
                  </option>
                  {rejectReasons.map((reason) => (
                    <option key={reason.id} value={reason.id}>
                      {reason.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  name="notify"
                  defaultChecked={senderEmail !== null}
                  disabled={senderEmail === null}
                />
                送信者に理由の区分だけをメールで知らせる
                {senderEmail === null ? "（メールアドレスの入力なし）" : ""}
              </label>
              <label className={styles.check}>
                <input type="checkbox" name="preserve" />
                身の安全にかかわる内容のため、記録を保全する（30日で消さない）
              </label>
              <p className={styles.hint}>
                殺害予告・脅迫などは、配信せずに記録を保全し、その日のうちに成人掲載責任者が判断します（必要なら候補者陣営と警察に相談）。その場合、送信者への通知は外してください。
              </p>
              <button
                type="submit"
                className={`${styles.submit} ${styles.submitQuiet}`}
              >
                届けない
              </button>
            </form>
          </section>
        </>
      )}

      {message.status === "delivered" && replyDeadline && (
        <section className={styles.card} id="reply">
          <h2>候補者からの返信を転送する</h2>
          <p className={styles.hint}>
            転送するのは、一括送信から{REPLY_FORWARD_DAYS}
            日以内（{jstDateTimeLabel(replyDeadline)}
            まで）に事務局へ届いた返信だけです。返信に書かれたメッセージ番号が、このメッセージの番号（
            {message.number}
            ）と同じことを確かめてください。本文は書き換えずに、届いたまま貼り付けます。送信者のメールアドレスは候補者に渡しません。
          </p>
          {senderEmail === null ? (
            <p className={styles.empty}>
              送信者がメールアドレスを書いていないため、このメッセージへの返信は転送できません。
            </p>
          ) : (
            <form
              method="post"
              action="/api/admin/messages/reply"
              className={styles.fields}
            >
              <input type="hidden" name="id" value={message.id} />
              <label>
                返信が事務局に届いた日時（日本時間）
                <input
                  type="datetime-local"
                  name="receivedAt"
                  min={localValue(new Date(message.deliveredAt ?? now))}
                  max={localValue(now)}
                  required
                />
              </label>
              <label>
                返信の本文（候補者が書いたまま）
                <textarea name="replyBody" required />
              </label>
              <label className={styles.check}>
                <input type="checkbox" name="checked" required />
                返信に書かれたメッセージ番号が {message.number}{" "}
                であることを確かめました
              </label>
              {message.replyForwardedAt && (
                <p className={styles.hint}>
                  このメッセージへの返信は、すでに1回転送しています。同じ返信を二重に送らないよう確かめてください。
                </p>
              )}
              <button type="submit" className={styles.submit}>
                送信者へ転送する
              </button>
            </form>
          )}
        </section>
      )}
    </main>
  );
}
