import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BODY_MAX_CHARS,
  BODY_MIN_CHARS,
  MASK_MARK,
  REPLY_FORWARD_DAYS,
  UNCONSENTED_RETENTION_DAYS,
  UNDELIVERED_RETENTION_DAYS,
  isMessageReceptionOpen,
} from "@/lib/messages/config";
import { rejectReasons } from "@/lib/messages/fields";
import { pageMetadata } from "@/lib/seo";
import { contactEmail, contactMailto } from "@/lib/site-contact";

export const metadata = pageMetadata("/message-rules", {
  title: "メッセージ送信ルール",
  description:
    "オシセンから候補者へメッセージを送るときのルールです。送れない内容、事務局による確認、届け方、候補者からの返信の扱いを説明します。",
  index: false,
});

/** 利用者向け「メッセージ送信ルール」（仕様 4-3・7-4）。受付を始めるまでは出さない。 */
export default function MessageRulesPage() {
  if (!isMessageReceptionOpen) notFound();
  return (
    <main id="main" className="container document-page">
      <p className="eyebrow">候補者へのメッセージ</p>
      <h1>メッセージ送信ルール</h1>
      <p className="lead">
        オシセンでは、候補者のページや回答の見直し画面から、その候補者宛てのメッセージを送れます。送る前に、このルールを読んでください。
      </p>

      <section className="document-section">
        <h2>1. 届くまでの流れ</h2>
        <ol>
          <li>
            送られたメッセージは、まずオシセンが受け取ります。そのまま候補者に届くわけではありません。
          </li>
          <li>
            オシセンの事務局（運営の成人の責任者）が本文を読み、このルールに反していないかを確認します。
          </li>
          <li>
            まだ受け取りに同意していない候補者には、メッセージを受け取るかどうかを事務局から尋ねます。
          </li>
          <li>
            確認を通ったメッセージだけを、選挙期間が終わったあと（2026年12月14日以降）に、受け取りに同意した候補者ごとに1通のメールにまとめて、候補者本人が登録した連絡先へ一括で届けます。
          </li>
        </ol>
        <p>
          送る日は事務局が決め、前もって候補者に知らせます。それより前には、候補者に何も送りません。
        </p>
        <p>
          メッセージを受け取るかどうかは、候補者ごとに本人が決めます。まだ同意していない候補者宛てのメッセージも受け付けて事務局が預かります。受付から{UNCONSENTED_RETENTION_DAYS}
          日のうちに候補者が同意しなかった場合は、届けずに消します。受け取りを止めた候補者、不参加の連絡があった候補者宛てには送れません。
        </p>
        <p>
          送信フォームには、宛先の候補者の受け取りの状態（「受付中」「依頼中」「受付準備中」など）を表示します。どの候補者にも同じ形で表示します。
        </p>
      </section>

      <section className="document-section">
        <h2>2. 送れないメッセージ</h2>
        <p>次の内容を含むメッセージは、候補者に届けません。</p>
        <ul>
          {rejectReasons.map((reason) => (
            <li key={reason.id}>{reason.label}</li>
          ))}
        </ul>
        <p>
          本文は{BODY_MIN_CHARS}字以上{BODY_MAX_CHARS}
          字以内です。URL（ホームページのアドレス）を含む本文は送信できません。同じ端末から同じ候補者へ送れるのは10分に1通、全体で1日10通までです。
        </p>
      </section>

      <section className="document-section">
        <h2>3. 事務局による確認</h2>
        <p>
          届けるかどうかは、このルールだけで判断します。候補者に賛成か反対か、厳しい意見かどうかでは選びません。批判的な意見も、ルールに反しなければ届けます。
        </p>
        <p>
          本文は書き換えません。電話番号など個人情報と思われる部分を伏せる場合は、その箇所に「
          {MASK_MARK}」と書き、伏せたことが分かるようにします。
        </p>
        <p>
          届けないと決めたメッセージは、{UNDELIVERED_RETENTION_DAYS}
          日で消します。メールアドレスを書いていた場合は、届けなかった理由の区分だけをお知らせします。
        </p>
        <p>
          殺害の予告や脅迫など、身の安全にかかわる内容は届けず、記録を保全します。必要な場合は、候補者の陣営や警察に相談します。
        </p>
      </section>

      <section className="document-section">
        <h2>4. 候補者に届く内容・届かない内容</h2>
        <p>
          候補者に届くのは、メッセージ番号（事務局が付ける番号）、受付日時、テーマ、呼び名（空欄なら「匿名」）、年代、選挙区（住まいがこの選挙区内かどうかの区分）、本文です。
        </p>
        <p>
          メールアドレスと、政策の質問へのあなたの回答は、候補者に渡しません。送ったあとの取り消しはできません。
        </p>
        <Link href="/privacy#messages" className="text-link">
          メッセージのデータの扱い（プライバシー） →
        </Link>
      </section>

      <section className="document-section">
        <h2>5. 候補者からの返信</h2>
        <p>
          候補者から返信があった場合は、一括送信から{REPLY_FORWARD_DAYS}
          日以内に事務局へ届いたものだけ、メールアドレスを書いた人に転送します。
        </p>
        <ul>
          <li>
            候補者（当選した場合は議員）からの返信は、事務局が受け取ります。成人の責任者がメッセージ番号で宛先を確かめ、あなたがフォームに書いたメールアドレスへ転送します。返信の本文は書き換えません。
          </li>
          <li>メールアドレスを書いていない人には、転送できません。</li>
          <li>あなたのメールアドレスは、候補者に渡しません。</li>
          <li>返信するかどうかは候補者が決めます。返信がないこともあります。</li>
        </ul>
      </section>

      <section className="document-section">
        <h2>6. 公平な扱い</h2>
        <p>
          メッセージを送るボタンは、全候補者に同じ文言・同じ見た目で表示します。メッセージは、全候補者に同じ日にまとめて送ります。候補者ごとの受信件数は公開せず、候補者の表示順にも使いません。
        </p>
        <Link href="/neutrality#messages" className="text-link">
          中立性ポリシー →
        </Link>
      </section>

      <section className="document-section">
        <h2>7. 問い合わせ</h2>
        <p>
          このルールやメッセージの扱いについては、次のメールアドレスへお問い合わせください。
        </p>
        <p>
          <a href={contactMailto} className="text-link">
            {contactEmail}
          </a>
        </p>
      </section>
    </main>
  );
}
