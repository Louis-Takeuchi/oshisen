import { jstDateTimeLabel, MASK_MARK, REPLY_FORWARD_DAYS } from "./config.ts";
import { ageBandLabel, areaLabel, rejectReasonLabel, themeLabel } from "./fields.ts";
import type { StoredMessage } from "./store.ts";
import { displayNickname } from "./validate.ts";

export interface OutgoingMail {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  /** 同じ内容を二重に送らないための鍵（送信サービスが対応していれば使う）。 */
  readonly idempotencyKey?: string;
}

export type Mailer = (mail: OutgoingMail) => Promise<void>;

const RULE = "────────────────────";

/**
 * 選挙期間が終わったあと、候補者ごとに1通にまとめて一括で送るメール。
 * 1件ごとに載せるのは、メッセージ番号・受付日時・テーマ・呼び名・年代・選挙区・本文だけ。
 * 送信者のメールアドレス、診断の回答、どのボタンから来たかは載せない。
 */
export function composeDigest(input: {
  readonly candidateName: string;
  readonly messages: readonly StoredMessage[];
  /** 返信を転送できる期限。「2027年1月13日」 */
  readonly replyUntilLabel: string;
  readonly stopUrl: string;
  readonly contactEmail: string;
}): { readonly subject: string; readonly text: string } {
  const count = input.messages.length;
  const subject = `【オシセン】有権者からのメッセージ（${count}通）`;
  const masked = input.messages.some((message) => message.deliveryBody !== null);
  const blocks = input.messages.map((message, index) =>
    [
      RULE,
      `${index + 1}通目`,
      `メッセージ番号：${message.number}`,
      `受付日時：${jstDateTimeLabel(new Date(message.createdAt))}`,
      `テーマ：${themeLabel(message.theme)}`,
      `呼び名：${displayNickname(message.nickname)}`,
      `年代：${ageBandLabel(message.ageBand)}`,
      `選挙区：${areaLabel(message.area)}`,
      "",
      message.deliveryBody ?? message.body,
    ].join("\n"),
  );
  const text = [
    `${input.candidateName} 様`,
    "",
    `オシセンです。サイトの利用者から届いたメッセージを、まとめてお届けします（${count}通）。`,
    "オシセンの事務局（成人の責任者）が送信ルールに沿って確認したものです。賛成・反対などの意見の中身では選んでいません。本文は書き換えていません。",
    ...(masked
      ? [
          `「${MASK_MARK}」とある部分は、電話番号などの個人情報を事務局が伏せた箇所です。`,
        ]
      : []),
    "",
    ...blocks,
    RULE,
    "",
    "・お返事をいただく必要はありません。",
    "・お返事を書かれる場合は、このメールに返信し、どのメッセージへのお返事かが分かるように、メッセージ番号を書いてください。返信は事務局が受け取ります。",
    `・${input.replyUntilLabel}まで（このメールの送信から${REPLY_FORWARD_DAYS}日以内）に事務局へ届いた返信だけ、成人の責任者がメッセージ番号で宛先を確かめ、本文を書き換えずに送り主へ転送します。`,
    "・転送できるのは、フォームにメールアドレスを書いた送り主だけです。送り主のメールアドレスはお渡ししません。",
    `・今後の受け取りを止めるには、次のページを開いてください：${input.stopUrl}`,
    `  または ${input.contactEmail} までご連絡ください。24時間以内に停止します。`,
    "",
    "オシセン運営",
    input.contactEmail,
  ].join("\n");
  return { subject, text };
}

/**
 * 候補者からの返信を、送信者がフォームに書いたメールアドレスへ転送するメール。
 * 返信の本文は書き換えない。送信者のメールアドレスは候補者に渡さない。
 */
export function composeReplyForward(input: {
  readonly candidateName: string;
  readonly message: Pick<StoredMessage, "createdAt" | "theme">;
  /** 候補者が書いたままの返信。 */
  readonly replyBody: string;
  readonly contactEmail: string;
}): { readonly subject: string; readonly text: string } {
  return {
    subject: `【オシセン】${input.candidateName}さんからの返信をお届けします`,
    text: [
      "オシセンです。",
      "",
      `${jstDateTimeLabel(new Date(input.message.createdAt))}に受け付けた、${input.candidateName}さん宛てのあなたのメッセージ（テーマ：${themeLabel(input.message.theme)}）に、${input.candidateName}さんから返信が届きました。本文を書き換えずにお届けします。`,
      "",
      RULE,
      input.replyBody,
      RULE,
      "",
      `・この返信は、${input.candidateName}さんがオシセンの事務局に送ったものを、成人の責任者が転送しています。`,
      `・あなたのメールアドレスは、${input.candidateName}さんに渡していません。`,
      `・このメールに返信しても、${input.candidateName}さんには届きません。`,
      "",
      "オシセン運営",
      input.contactEmail,
    ].join("\n"),
  };
}

/** 5-1 届けないと決めたとき、送信者に知らせるのは理由の区分だけ。 */
export function composeRejectionNotice(input: {
  readonly candidateName: string;
  readonly message: Pick<StoredMessage, "createdAt" | "rejectReason">;
  readonly rulesUrl: string;
  readonly contactEmail: string;
}): { readonly subject: string; readonly text: string } {
  return {
    subject: "【オシセン】メッセージをお届けできませんでした",
    text: [
      "オシセンです。",
      "",
      `${jstDateTimeLabel(new Date(input.message.createdAt))}に受け付けた、${input.candidateName}さん宛てのメッセージは、送信ルールに沿って確認した結果、お届けしないことにしました。`,
      "",
      `理由の区分：${rejectReasonLabel(input.message.rejectReason)}`,
      "",
      `送信ルール：${input.rulesUrl}`,
      "このメールアドレスは、このお知らせのためだけに使いました。候補者には渡していません。",
      "",
      "オシセン運営",
      input.contactEmail,
    ].join("\n"),
  };
}

/** Resend（https://resend.com）のAPIで送る。送り元は環境変数 MESSAGE_MAIL_FROM。 */
export function resendMailer(apiKey: string, from: string, replyTo: string): Mailer {
  return async (mail) => {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(mail.idempotencyKey
          ? { "Idempotency-Key": mail.idempotencyKey }
          : {}),
      },
      body: JSON.stringify({
        from,
        to: [mail.to],
        reply_to: replyTo,
        subject: mail.subject,
        text: mail.text,
      }),
    });
    if (!response.ok)
      throw new Error(`mail send failed: ${response.status} ${await response.text()}`);
  };
}
