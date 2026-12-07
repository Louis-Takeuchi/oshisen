import { candidatesInDistrict } from "@/lib/candidates2026";
import { districtLabels, districts } from "@/lib/election2026";
import { UNCONSENTED_RETENTION_DAYS, jstParts } from "@/lib/messages/config";
import {
  DEFAULT_RECIPIENT_STATUS,
  recipientStatusLabels,
  recipientStatuses,
} from "@/lib/messages/fields";
import { AdminHeader, adminMetadata, requireAdmin } from "@/app/admin/messages/access";
import styles from "@/app/admin/messages/admin.module.css";

export const metadata = adminMetadata;

const results: Record<string, { text: string; alert?: boolean }> = {
  saved: { text: "保存しました。" },
  "consent-required": {
    text: "「受付中」にするには、届け先のメールアドレス・同意した日時・回答者名の3つが要ります（沈黙は同意ではありません）。",
    alert: true,
  },
  "invalid-email": { text: "届け先のメールアドレスの形を確かめてください。", alert: true },
  "invalid-status": { text: "状態を選び直してください。", alert: true },
  "unknown-candidate": { text: "候補者が見つかりません。", alert: true },
  failed: { text: "保存できませんでした。時間をおいてやり直してください。", alert: true },
};

/** 日本時間の datetime-local 用の値。 */
function localValue(iso: string | null): string {
  if (!iso) return "";
  const parts = jstParts(new Date(iso));
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${parts.date}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

/**
 * 候補者ごとの受信設定（届出順）。届け先と同意の記録は、この非公開の保存先にだけ置く。
 * サイトに出るのは状態ラベルだけ。
 */
export default async function AdminRecipientsPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[]; result?: string | string[] }>;
}) {
  const access = await requireAdmin();
  const { c, result } = await searchParams;
  const recipients = new Map(
    (await access.store.listRecipients()).map((entry) => [entry.candidateId, entry]),
  );
  const resultKey = typeof result === "string" ? result : "";
  const held = /^saved-held-(\d+)$/.exec(resultKey);
  const message = held
    ? {
        text: `保存しました。まだ届けていなかった${held[1]}通は、配信しない扱いにしました。`,
      }
    : results[resultKey];
  return (
    <main id="main" className={`container ${styles.page}`}>
      <AdminHeader access={access} current="recipients" />
      <p className={styles.hint}>
        受け取りは候補者ごとの任意です。利用者からのメッセージは、受付停止中・不参加の候補者宛てを除いて受け付け、事務局が預かります。届けるのは、本人の明示的な同意があって「受付中」にした候補者だけです。依頼したら「依頼中」にし、返事がない場合もそのままにします（預かったメッセージは届けません）。受付から{UNCONSENTED_RETENTION_DAYS}日たっても「受付中」になっていない候補者宛てのメッセージは、毎日の定期実行で届けずに消えます。「受付停止中」か「本人から不参加の連絡」にすると、まだ届けていないメッセージは配信しない扱いになり、それ以降は受け付けません。
      </p>
      {districts.map((district) => (
        <section key={district}>
          <h2 style={{ marginTop: 28, fontSize: 20 }}>
            {districtLabels[district]}（届出順）
          </h2>
          {candidatesInDistrict(district).map((candidate) => {
            const recipient = recipients.get(candidate.id);
            const status = recipient?.status ?? DEFAULT_RECIPIENT_STATUS;
            return (
              <section
                key={candidate.id}
                id={candidate.id}
                className={styles.card}
              >
                <h3>
                  {candidate.filingOrder}. {candidate.name}
                  <span className={styles.status}>
                    {recipientStatusLabels[status]}
                  </span>
                </h3>
                {c === candidate.id && message && (
                  <p
                    className={message.alert ? styles.alert : styles.notice}
                    role={message.alert ? "alert" : "status"}
                  >
                    {message.text}
                  </p>
                )}
                <form
                  method="post"
                  action="/api/admin/messages/recipient"
                  className={styles.fields}
                >
                  <input type="hidden" name="candidateId" value={candidate.id} />
                  <div className={styles.columns}>
                    <label>
                      状態（サイトに出るラベル）
                      <select name="status" defaultValue={status}>
                        {recipientStatuses.map((value) => (
                          <option key={value} value={value}>
                            {recipientStatusLabels[value]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      届け先のメールアドレス（本人または陣営）
                      <input
                        type="email"
                        name="deliveryEmail"
                        defaultValue={recipient?.deliveryEmail ?? ""}
                        autoComplete="off"
                      />
                    </label>
                    <label>
                      同意した日時（日本時間）
                      <input
                        type="datetime-local"
                        name="consentAt"
                        defaultValue={localValue(recipient?.consentAt ?? null)}
                      />
                    </label>
                    <label>
                      同意の回答者名
                      <input
                        type="text"
                        name="consentBy"
                        defaultValue={recipient?.consentBy ?? ""}
                        autoComplete="off"
                      />
                    </label>
                    <label>
                      選挙後も受け取りを続けるか
                      <select
                        name="continueAfterElection"
                        defaultValue={
                          recipient?.continueAfterElection === true
                            ? "yes"
                            : recipient?.continueAfterElection === false
                              ? "no"
                              : ""
                        }
                      >
                        <option value="">未確認</option>
                        <option value="yes">続ける</option>
                        <option value="no">続けない</option>
                      </select>
                    </label>
                    <label>
                      メモ（非公開）
                      <input
                        type="text"
                        name="note"
                        defaultValue={recipient?.note ?? ""}
                        autoComplete="off"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className={`${styles.submit} ${styles.submitQuiet}`}
                  >
                    {candidate.name}さんの設定を保存
                  </button>
                </form>
              </section>
            );
          })}
        </section>
      ))}
    </main>
  );
}
