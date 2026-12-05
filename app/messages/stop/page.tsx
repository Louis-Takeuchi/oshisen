import { notFound } from "next/navigation";
import { getCandidate2026 } from "../../../lib/candidates2026";
import { isMessageReceptionOpen } from "../../../lib/messages/config";
import { verifyStopToken } from "../../../lib/messages/crypto";
import { getMessageRuntime } from "../../../lib/messages/runtime";
import { pageMetadata } from "../../../lib/seo";
import { contactEmail, contactMailto } from "../../../lib/site-contact";

export const metadata = pageMetadata("/messages/stop", {
  title: "メッセージの受け取りを止める",
  description: "オシセンからのメッセージ配信を止めるための、候補者・陣営向けのページです。",
  index: false,
});

type Props = {
  searchParams: Promise<{
    c?: string | string[];
    t?: string | string[];
    result?: string | string[];
  }>;
};

/** 6-4 配信メール末尾のリンクの行き先（候補者・陣営向け）。 */
export default async function StopPage({ searchParams }: Props) {
  if (!isMessageReceptionOpen) notFound();
  const { c, t, result } = await searchParams;
  const candidateId = typeof c === "string" ? c : "";
  const token = typeof t === "string" ? t : "";
  const candidate = getCandidate2026(candidateId);
  const runtime = await getMessageRuntime();
  const valid =
    Boolean(candidate) &&
    runtime !== null &&
    verifyStopToken(runtime.secret, candidateId, token);
  return (
    <main id="main" className="container document-page">
      <p className="eyebrow">候補者・陣営の方へ</p>
      <h1>メッセージの受け取りを止める</h1>
      {!valid || !candidate ? (
        <section className="document-section">
          <p>
            このリンクは使えません。お手数ですが、配信メールに書かれたリンクをもう一度開くか、下記までご連絡ください。24時間以内に停止します。
          </p>
          <p>
            <a href={contactMailto} className="text-link">
              {contactEmail}
            </a>
          </p>
        </section>
      ) : result === "stopped" ? (
        <section className="document-section" role="status">
          <h2>受け取りを止めました</h2>
          <p>
            {candidate.name}
            さん宛てのメッセージの配信を止めました。サイトでは「受付停止中」と表示し、新しいメッセージは受け付けません。まだ届けていないメッセージは配信せず、保存期間が過ぎたら削除します。
          </p>
          <p>
            再開を希望する場合は、
            <a href={contactMailto}>{contactEmail}</a> までご連絡ください。
          </p>
        </section>
      ) : (
        <section className="document-section">
          {result === "error" && (
            <p role="alert">
              停止の処理ができませんでした。時間をおいてもう一度お試しいただくか、
              {contactEmail} までご連絡ください。
            </p>
          )}
          <p>
            {candidate.name}
            さん宛てに、オシセンからまとめて届けているメッセージの配信を止めます。止めたあとは、サイトで「受付停止中」と表示します。
          </p>
          <form method="post" action="/api/messages/stop">
            <input type="hidden" name="c" value={candidateId} />
            <input type="hidden" name="t" value={token} />
            <button
              type="submit"
              className="button primary"
              style={{ marginTop: 24 }}
            >
              受け取りを止める
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
